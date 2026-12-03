"""Train the MNIST energy-based model, evaluate it, and export the blog figures.

    python3 scripts/ebm-lab/run.py                 # ~75 min on 4 CPU cores
    python3 scripts/ebm-lab/run.py --epochs 3      # a quick smoke test
    python3 scripts/ebm-lab/run.py --device cuda   # if a GPU is available

Writes:
    lib/ebm-lab/results.json   every number the blog post quotes
    public/ebm/*.png           the sample grids and the chain sprite sheet

Everything is seeded. Re-running on the same machine reproduces the committed
numbers; a different BLAS or thread count can move the last digit or two,
because float addition is not associative and the Langevin chains amplify any
difference.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time

import numpy as np
import torch

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from data import load_images  # noqa: E402
from model import (  # noqa: E402
    EnergyNet, LangevinConfig, ReplayBuffer, cd_loss, langevin_sample,
)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
JSON_OUT = os.path.join(ROOT, "lib", "ebm-lab", "results.json")
PNG_DIR = os.path.join(ROOT, "public", "ebm")

SEED = 0
# Checkpoints the post shows sample grids for: epoch 1 is "barely trained".
SNAPSHOT_EPOCHS = (1, 5, 15, 30, 50, 70)

# The sampler the post compares at the end. The first row is the one training
# used; the rest change exactly one thing each, so the effect is attributable.
SAMPLER_SWEEP = [
    {"id": "train", "label": "as trained", "steps": 60, "step_size": 10.0, "noise": 0.005},
    {"id": "long", "label": "4x the steps", "steps": 240, "step_size": 10.0, "noise": 0.005},
    {"id": "short", "label": "a tenth of the steps", "steps": 6, "step_size": 10.0, "noise": 0.005},
    {"id": "bigstep", "label": "10x the step size", "steps": 60, "step_size": 100.0, "noise": 0.005},
    {"id": "tinystep", "label": "a tenth of the step size", "steps": 60, "step_size": 1.0, "noise": 0.005},
    {"id": "noiseless", "label": "no noise at all", "steps": 60, "step_size": 10.0, "noise": 0.0},
    {"id": "loud", "label": "20x the noise", "steps": 60, "step_size": 10.0, "noise": 0.1},
    {"id": "theory", "label": "noise = sqrt(eta), eta = 10", "steps": 60, "step_size": 10.0, "noise": None},
    {"id": "theorysmall", "label": "noise = sqrt(eta), eta = 0.01", "steps": 600, "step_size": 0.01, "noise": None},
]


# --------------------------------------------------------------------- images

def to_display(images: torch.Tensor) -> torch.Tensor:
    """Map the model's [-1, 1] pixels to the [0, 1] a PNG expects."""
    return (images.detach().clamp(-1, 1) + 1) / 2


def save_grid(path: str, images: torch.Tensor, cols: int, scale: int = 2) -> None:
    """Write a (N, 1, 28, 28) tensor as one PNG grid with 1px gutters."""
    from PIL import Image

    x = to_display(images).cpu().numpy()[:, 0]
    n, h, w = x.shape
    rows = (n + cols - 1) // cols
    gap = 1
    canvas = np.full(
        (rows * (h + gap) - gap, cols * (w + gap) - gap), 0.55, dtype=np.float32
    )
    for i in range(n):
        r, c = divmod(i, cols)
        canvas[r * (h + gap) : r * (h + gap) + h, c * (w + gap) : c * (w + gap) + w] = x[i]

    img = Image.fromarray((canvas * 255).round().astype(np.uint8), mode="L")
    if scale > 1:
        img = img.resize((img.width * scale, img.height * scale), Image.NEAREST)
    img.save(path, optimize=True)


def save_sprite(path: str, images: torch.Tensor, cols: int, cell: int) -> None:
    """A gutter-free sprite sheet, so CSS can address one cell by position.

    `cell` is the on-disk size of one 28x28 image. No gutters and nearest
    neighbour scaling keep the arithmetic in the browser exact.
    """
    from PIL import Image

    x = to_display(images).cpu().numpy()[:, 0]
    n = x.shape[0]
    rows = (n + cols - 1) // cols
    canvas = np.zeros((rows * 28, cols * 28), dtype=np.float32)
    for i in range(n):
        r, c = divmod(i, cols)
        canvas[r * 28 : r * 28 + 28, c * 28 : c * 28 + 28] = x[i]
    img = Image.fromarray((canvas * 255).round().astype(np.uint8), mode="L")
    k = cell // 28
    if k > 1:
        img = img.resize((img.width * k, img.height * k), Image.NEAREST)
    img.save(path, optimize=True)


# ------------------------------------------------------------------ measuring

@torch.no_grad()
def mean_energy(net: EnergyNet, x: torch.Tensor, batch: int = 500) -> tuple[float, float]:
    """Mean and standard deviation of E over a dataset, in batches."""
    vals = [net(x[i : i + batch]) for i in range(0, len(x), batch)]
    v = torch.cat(vals)
    return float(v.mean()), float(v.std())


@torch.no_grad()
def energies(net: EnergyNet, x: torch.Tensor, batch: int = 500) -> np.ndarray:
    return torch.cat([net(x[i : i + batch]) for i in range(0, len(x), batch)]).numpy()


def histogram(values: np.ndarray, lo: float, hi: float, bins: int) -> list[float]:
    """Density-normalised counts on a fixed support, so series are comparable."""
    counts, _ = np.histogram(values, bins=bins, range=(lo, hi))
    return [round(float(c) / max(1, len(values)), 5) for c in counts]


@torch.no_grad()
def nearest_train_distance(samples: torch.Tensor, train: torch.Tensor) -> np.ndarray:
    """L2 distance from each sample to its closest training image.

    A generative model that has memorised its training set produces samples
    whose nearest neighbour is much closer than a held-out real image's is.
    Comparing the two distributions is a cheap, honest sanity check — it rules
    out blatant copying, and nothing more than that.
    """
    s = samples.reshape(len(samples), -1)
    t = train.reshape(len(train), -1)
    out = []
    for i in range(0, len(s), 64):
        d = torch.cdist(s[i : i + 64], t)
        out.append(d.min(dim=1).values)
    return torch.cat(out).numpy()


def sharpness(x: torch.Tensor) -> float:
    """Mean absolute difference between neighbouring pixels.

    Real MNIST digits are mostly flat black with sharp strokes. A sampler whose
    noise term dominates produces a high value here (speckle); one that has
    collapsed to a blurry mean produces a low one. It measures texture, not
    quality, and it is reported alongside the pictures, never instead of them.
    """
    dh = (x[:, :, 1:, :] - x[:, :, :-1, :]).abs().mean()
    dv = (x[:, :, :, 1:] - x[:, :, :, :-1]).abs().mean()
    return float((dh + dv) / 2)


# ------------------------------------------------------------------- training

def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dataset", default="mnist", choices=["mnist", "fashion"])
    ap.add_argument("--epochs", type=int, default=70)
    ap.add_argument("--batch", type=int, default=128)
    ap.add_argument("--n-train", type=int, default=20000)
    ap.add_argument("--steps", type=int, default=60, help="Langevin steps K per update")
    ap.add_argument("--step-size", type=float, default=10.0, help="eta")
    ap.add_argument("--noise", type=float, default=0.005)
    ap.add_argument("--lr", type=float, default=1e-4)
    ap.add_argument("--alpha", type=float, default=0.1, help="energy regulariser weight")
    ap.add_argument("--buffer", type=int, default=8192)
    ap.add_argument("--reinit", type=float, default=0.05)
    ap.add_argument("--device", default="cpu")
    ap.add_argument("--threads", type=int, default=0)
    args = ap.parse_args()

    if args.threads:
        torch.set_num_threads(args.threads)
    torch.manual_seed(SEED)
    np.random.seed(SEED)
    device = torch.device(args.device)
    os.makedirs(PNG_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(JSON_OUT), exist_ok=True)

    print(f"loading {args.dataset} from Hugging Face Datasets ...", flush=True)
    data = load_images(args.dataset, n_train=args.n_train, seed=SEED)
    train, val, test = (data[k].to(device) for k in ("train", "val", "test"))
    print(f"  train {tuple(train.shape)}  val {tuple(val.shape)}  test {tuple(test.shape)}")

    net = EnergyNet(16).to(device)
    opt = torch.optim.Adam(net.parameters(), lr=args.lr, betas=(0.0, 0.999))
    cfg = LangevinConfig(steps=args.steps, step_size=args.step_size, noise=args.noise)
    buf = ReplayBuffer(args.buffer, (1, 28, 28), args.reinit, seed=SEED + 7)
    print(f"  energy net: {net.n_params():,} parameters, K={cfg.steps}, "
          f"eta={cfg.step_size}, noise={cfg.noise_std}")

    # Fixed starting points, reused at every checkpoint, so the sample grids
    # across epochs differ because the model changed and nothing else.
    fixed_init = torch.rand(32, 1, 28, 28, generator=torch.Generator().manual_seed(11)) * 2 - 1
    save_grid(os.path.join(PNG_DIR, "init-noise.png"), fixed_init, cols=8)
    save_grid(os.path.join(PNG_DIR, "real.png"), train[:32], cols=8)

    history: list[dict] = []
    snapshots: list[dict] = []
    t_start = time.time()

    for epoch in range(1, args.epochs + 1):
        net.train()
        perm = torch.randperm(len(train), generator=torch.Generator().manual_seed(SEED + epoch))
        agg = {"loss": 0.0, "contrastive": 0.0, "e_pos": 0.0, "e_neg": 0.0, "n": 0}

        for i in range(0, len(train) - args.batch + 1, args.batch):
            x_pos = train[perm[i : i + args.batch]]
            # A little input noise on the real images. Without it the model can
            # learn a razor-thin energy well around the exact training pixels,
            # which the sampler can never find.
            x_pos = (x_pos + 0.005 * torch.randn_like(x_pos)).clamp(-1, 1)

            # "Negative" samples: continue chains from the replay buffer.
            x_init, idx = buf.draw(args.batch)
            x_neg, _ = langevin_sample(net, x_init.to(device), cfg)
            buf.put(idx, x_neg.cpu())

            e_pos, e_neg = net(x_pos), net(x_neg)
            loss, contrastive = cd_loss(e_pos, e_neg, args.alpha)

            opt.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0)
            opt.step()

            agg["loss"] += float(loss.detach())
            agg["contrastive"] += float(contrastive.detach())
            agg["e_pos"] += float(e_pos.mean().detach())
            agg["e_neg"] += float(e_neg.mean().detach())
            agg["n"] += 1

        n = max(1, agg["n"])
        e_train, _ = mean_energy(net, train[:2000])
        e_val, _ = mean_energy(net, val)
        # The validation statistic that matters for an EBM is not a likelihood
        # (we cannot compute one) but the contrastive gap on held-out data:
        # mean E(buffer) - mean E(validation), so bigger is better. It says
        # whether the model still scores real images it has never seen below
        # its own samples.
        e_buf, _ = mean_energy(net, buf.data[:2000].to(device))
        row = {
            "epoch": epoch,
            "loss": round(agg["loss"] / n, 4),
            "contrastive": round(agg["contrastive"] / n, 4),
            "ePosBatch": round(agg["e_pos"] / n, 4),
            "eNegBatch": round(agg["e_neg"] / n, 4),
            "eTrain": round(e_train, 4),
            "eVal": round(e_val, 4),
            "eBuffer": round(e_buf, 4),
            "valGap": round(e_buf - e_val, 4),
            "trainValGap": round(e_val - e_train, 4),
        }
        history.append(row)
        print(f"  epoch {epoch:>3}  loss {row['loss']:>9.3f}  "
              f"E(train) {row['eTrain']:>8.3f}  E(val) {row['eVal']:>8.3f}  "
              f"E(buffer) {row['eBuffer']:>8.3f}  val gap {row['valGap']:>8.3f}  "
              f"[{time.time() - t_start:.0f}s]", flush=True)

        if epoch in SNAPSHOT_EPOCHS or epoch == args.epochs:
            x, _ = langevin_sample(
                net, fixed_init.to(device), cfg,
                generator=torch.Generator().manual_seed(100 + epoch),
            )
            name = f"samples-epoch-{epoch:02d}.png"
            save_grid(os.path.join(PNG_DIR, name), x, cols=8)
            e_s, _ = mean_energy(net, x)
            snapshots.append({
                "epoch": epoch,
                "png": f"/ebm/{name}",
                "meanEnergy": round(e_s, 3),
                "sharpness": round(sharpness(x), 4),
            })

    train_seconds = time.time() - t_start
    print(f"trained in {train_seconds / 60:.1f} min", flush=True)

    # ------------------------------------------------------------- evaluation
    net.eval()
    gen_init = torch.rand(512, 1, 28, 28, generator=torch.Generator().manual_seed(21)) * 2 - 1
    generated, _ = langevin_sample(
        net, gen_init.to(device), cfg, generator=torch.Generator().manual_seed(22)
    )
    save_grid(os.path.join(PNG_DIR, "samples-final.png"), generated[:32], cols=8)

    uniform = torch.rand(512, 1, 28, 28, generator=torch.Generator().manual_seed(23)) * 2 - 1
    # A third control: real digits with their pixels shuffled. Same histogram of
    # pixel values as real data, none of the structure. If the energy only
    # measured brightness, this would score like a real digit.
    g = torch.Generator().manual_seed(24)
    shuffled = torch.stack([
        img.reshape(-1)[torch.randperm(784, generator=g)].reshape(1, 28, 28)
        for img in test[:512].cpu()
    ]).to(device)
    save_grid(os.path.join(PNG_DIR, "shuffled.png"), shuffled[:32], cols=8)

    e_test, e_gen = energies(net, test), energies(net, generated)
    e_uniform, e_shuffled = energies(net, uniform.to(device)), energies(net, shuffled)

    lo = float(min(e_test.min(), e_gen.min(), e_uniform.min(), e_shuffled.min()))
    hi = float(max(e_test.max(), e_gen.max(), e_uniform.max(), e_shuffled.max()))
    pad = 0.05 * (hi - lo + 1e-9)
    lo, hi, bins = lo - pad, hi + pad, 44

    d_gen = nearest_train_distance(generated.cpu(), train.cpu())
    d_test = nearest_train_distance(test[:512].cpu(), train.cpu())

    # ------------------------------------------------------- sampler sweep
    sweep = []
    for s in SAMPLER_SWEEP:
        c = LangevinConfig(steps=s["steps"], step_size=s["step_size"], noise=s["noise"])
        x0 = torch.rand(32, 1, 28, 28, generator=torch.Generator().manual_seed(21)) * 2 - 1
        x, _ = langevin_sample(
            net, x0.to(device), c, generator=torch.Generator().manual_seed(31)
        )
        name = f"sampler-{s['id']}.png"
        save_grid(os.path.join(PNG_DIR, name), x, cols=8)
        e, _ = mean_energy(net, x)
        sweep.append({
            "id": s["id"], "label": s["label"], "steps": c.steps,
            "stepSize": c.step_size, "noise": round(c.noise_std, 5),
            "png": f"/ebm/{name}",
            "meanEnergy": round(e, 3),
            "sharpness": round(sharpness(x), 4),
            "meanPixel": round(float(x.mean()), 4),
        })
        print(f"  sampler {s['id']:<10} E {e:>9.3f}  sharpness {sweep[-1]['sharpness']:.4f}",
              flush=True)

    # ---------------------------------------------------------- chain traces
    # Eight chains from noise, recorded every 5 steps, with their energies. The
    # sprite sheet is laid out chain-major: row c, column t is chain c at
    # snapshot t, which is what the interactive figure indexes into.
    n_chains, record_every, chain_steps = 8, 5, 120
    c_cfg = LangevinConfig(steps=chain_steps, step_size=cfg.step_size, noise=cfg.noise)
    chain_init = torch.rand(n_chains, 1, 28, 28, generator=torch.Generator().manual_seed(41)) * 2 - 1
    _, snaps = langevin_sample(
        net, chain_init.to(device), c_cfg,
        record_every=record_every, generator=torch.Generator().manual_seed(42),
    )
    chain_energy = [[round(float(v), 3) for v in energies(net, s)] for s in snaps]
    sprite = torch.cat([torch.stack([s[c] for s in snaps]) for c in range(n_chains)])
    save_sprite(os.path.join(PNG_DIR, "chains.png"), sprite, cols=len(snaps), cell=56)

    e_real_mean, e_real_std = mean_energy(net, test)
    e_gen_mean, e_gen_std = mean_energy(net, generated)

    out = {
        "config": {
            "dataset": args.dataset,
            "datasetId": {"mnist": "ylecun/mnist", "fashion": "zalando-datasets/fashion_mnist"}[args.dataset],
            "nTrain": int(len(train)), "nVal": int(len(val)), "nTest": int(len(test)),
            "params": net.n_params(), "epochs": args.epochs, "batch": args.batch,
            "lr": args.lr, "alpha": args.alpha, "buffer": args.buffer,
            "reinit": args.reinit, "seed": SEED,
            "langevin": {"steps": cfg.steps, "stepSize": cfg.step_size,
                         "noise": cfg.noise_std, "theoryNoise": round(cfg.step_size**0.5, 4)},
            "device": str(device), "threads": torch.get_num_threads(),
            "trainMinutes": round(train_seconds / 60, 1),
            "torch": torch.__version__,
        },
        "history": history,
        "snapshots": snapshots,
        "energy": {
            "lo": round(lo, 3), "hi": round(hi, 3), "bins": bins,
            "real": {"hist": histogram(e_test, lo, hi, bins),
                     "mean": round(e_real_mean, 3), "std": round(e_real_std, 3)},
            "generated": {"hist": histogram(e_gen, lo, hi, bins),
                          "mean": round(e_gen_mean, 3), "std": round(e_gen_std, 3)},
            "uniform": {"hist": histogram(e_uniform, lo, hi, bins),
                        "mean": round(float(e_uniform.mean()), 3),
                        "std": round(float(e_uniform.std()), 3)},
            "shuffled": {"hist": histogram(e_shuffled, lo, hi, bins),
                         "mean": round(float(e_shuffled.mean()), 3),
                         "std": round(float(e_shuffled.std()), 3)},
            "overlap": round(float((e_gen < np.median(e_test)).mean()), 3),
        },
        "nearest": {
            "generatedMean": round(float(d_gen.mean()), 3),
            "generatedMin": round(float(d_gen.min()), 3),
            "testMean": round(float(d_test.mean()), 3),
            "testMin": round(float(d_test.min()), 3),
        },
        "sweep": sweep,
        "chains": {
            "n": n_chains, "steps": chain_steps, "recordEvery": record_every,
            "cell": 56, "cols": len(snaps),
            "png": "/ebm/chains.png",
            "stepsAt": [i * record_every for i in range(len(snaps))],
            "energy": chain_energy,
        },
        "assets": {
            "real": "/ebm/real.png", "init": "/ebm/init-noise.png",
            "shuffled": "/ebm/shuffled.png", "final": "/ebm/samples-final.png",
        },
    }

    with open(JSON_OUT, "w") as f:
        json.dump(out, f, indent=1)
        f.write("\n")
    print(f"wrote {JSON_OUT}")
    print(f"wrote {len(os.listdir(PNG_DIR))} PNGs to {PNG_DIR}")


if __name__ == "__main__":
    main()
