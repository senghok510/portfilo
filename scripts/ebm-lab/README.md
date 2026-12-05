# ebm-lab

The energy-based model behind the blog post
[*Energy-Based Models and Langevin Dynamics*](../../app/blog/energy-based-models/page.tsx).

It trains a small convolutional energy network on MNIST with persistent
contrastive divergence, samples from it with Langevin dynamics, and writes
every number and picture the post's section 5 displays.

## Files

| file | what it does |
| --- | --- |
| `data.py` | MNIST / Fashion-MNIST from Hugging Face Datasets into `(N, 1, 28, 28)` float tensors in `[-1, 1]` |
| `model.py` | the energy network, the Langevin sampler, the replay buffer and the contrastive-divergence loss |
| `run.py` | trains, evaluates, and writes `lib/ebm-lab/results.json` and `public/ebm/*.png` |

## Running it

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install "torch>=2.2" "datasets>=2.18" "numpy>=1.26" "pillow>=10"
python3 scripts/ebm-lab/run.py
```

Roughly 75 minutes on four CPU cores; a few minutes on a GPU with
`--device cuda`. The first run downloads MNIST (about 11 MB) from Hugging
Face and caches it under `~/.cache/huggingface`.

To check the pipeline works before committing to a full run:

```bash
python3 scripts/ebm-lab/run.py --epochs 2 --n-train 1024 --steps 20
```

## Flags

| flag | default | notes |
| --- | --- | --- |
| `--dataset` | `mnist` | or `fashion` for Fashion-MNIST |
| `--epochs` | `70` | |
| `--batch` | `128` | |
| `--n-train` | `20000` | a subset, for CPU training; validation is carved out on top of this |
| `--steps` | `60` | Langevin steps *K* per update |
| `--step-size` | `10.0` | η in the update rule |
| `--noise` | `0.005` | noise standard deviation. The theoretically correct value is √η ≈ 3.16; see the post |
| `--lr` | `1e-4` | Adam, betas (0.0, 0.999) |
| `--alpha` | `0.1` | weight on the energy-magnitude regulariser |
| `--buffer` | `8192` | replay buffer size |
| `--reinit` | `0.05` | fraction of chains restarted from noise each update |
| `--device` | `cpu` | or `cuda` |
| `--threads` | `0` | 0 leaves PyTorch's default |

## Outputs

- `lib/ebm-lab/results.json` — config, per-epoch history, energy histograms for
  four populations of images, nearest-neighbour distances, the sampler sweep,
  and the chain energy traces. `lib/ebm-lab/data.ts` types it.
- `public/ebm/samples-epoch-NN.png` — sample grids at six points in training,
  all from the same 32 fixed noise images.
- `public/ebm/sampler-*.png` — one grid per row of the sampler sweep.
- `public/ebm/chains.png` — a gutter-free sprite sheet, rows = chains,
  columns = snapshots, which the interactive chain figure indexes into with
  CSS background positions.
- `public/ebm/real.png`, `init-noise.png`, `shuffled.png`, `samples-final.png`
  — the comparison grids.

## Reproducibility

Everything is seeded (`SEED = 0` in `run.py`, plus fixed generators for the
sample grids, the sweep and the chains), so re-running on the same machine
reproduces the committed numbers. Across machines the last digit or two can
move: float addition is not associative, BLAS kernels reorder sums by thread
count, and a 60-step Langevin chain amplifies any difference. The committed
run used PyTorch 2.15 on CPU with 4 threads.

## A note on the hyperparameters

The Langevin settings (`η = 10`, noise `0.005`, gradient clipping at `0.03`,
Swish activations, `α = 0.1`) follow Du and Mordatch's
[*Implicit Generation and Generalization in Energy-Based Models*](https://arxiv.org/abs/1903.08689)
by way of [Lippe's UvA tutorial 8](https://uvadlc-notebooks.readthedocs.io/en/latest/tutorial_notebooks/tutorial8/Deep_Energy_Models.html).
The noise level is deliberately far below √η, which means the sampler is not
the Langevin dynamics whose stationary distribution is `p_θ`. The blog post
measures what that costs rather than glossing over it.
