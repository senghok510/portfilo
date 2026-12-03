"""The energy network, the Langevin sampler and the contrastive-divergence loss.

Notation follows the blog post: E_theta(x) is a scalar per image, low where the
model thinks images are plausible, and the implied density is
p_theta(x) = exp(-E_theta(x)) / Z_theta.
"""

from __future__ import annotations

from dataclasses import dataclass

import torch
import torch.nn as nn
import torch.nn.functional as F


class Swish(nn.Module):
    """x * sigmoid(x).

    Why not ReLU: Langevin dynamics moves along grad E, so the *gradient* of the
    network is the object being sampled with. ReLU has a piecewise-constant
    gradient and a kink at zero; Swish is smooth, which makes the gradient field
    smooth too. This is the single most load-bearing architectural choice here —
    the same network with ReLU trains to a similar loss and samples visibly
    worse.
    """

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return x * torch.sigmoid(x)


class EnergyNet(nn.Module):
    """A small conv net mapping a 1x28x28 image to one scalar energy.

    No batch norm anywhere. Batch norm would make E(x) depend on the other
    images in the batch, and an energy that depends on its batch mates is not a
    function of x alone, so grad_x E would no longer be the gradient of
    anything well defined.
    """

    def __init__(self, width: int = 16):
        super().__init__()
        c1, c2, c3 = width, width * 2, width * 4
        self.features = nn.Sequential(
            nn.Conv2d(1, c1, 5, stride=2, padding=2),   # 28 -> 14
            Swish(),
            nn.Conv2d(c1, c2, 3, stride=2, padding=1),  # 14 -> 7
            Swish(),
            nn.Conv2d(c2, c3, 3, stride=2, padding=1),  # 7  -> 4
            Swish(),
        )
        self.head = nn.Sequential(
            nn.Flatten(),
            nn.Linear(c3 * 4 * 4, 64),
            Swish(),
            nn.Linear(64, 1),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        """Energy per image, shape (B,)."""
        return self.head(self.features(x)).squeeze(-1)

    def n_params(self) -> int:
        return sum(p.numel() for p in self.parameters())


@dataclass
class LangevinConfig:
    """Everything the sampler needs, in one place so runs are easy to compare.

    steps:      number of update steps K.
    step_size:  eta in the update below.
    noise:      standard deviation of the injected noise. The theoretically
                correct choice for the overdamped Langevin discretisation is
                sqrt(eta); `noise=None` means exactly that. Practical image
                EBMs almost always override it with a much smaller number, and
                the blog post measures what that costs.
    clamp:      keep samples inside the pixel range [-1, 1].
    grad_clip:  per-pixel clip on grad E, which stops one bad gradient from
                throwing a chain out of the valid range.
    """

    steps: int = 60
    step_size: float = 10.0
    noise: float | None = 0.005
    clamp: tuple[float, float] | None = (-1.0, 1.0)
    grad_clip: float | None = 0.03

    @property
    def noise_std(self) -> float:
        return self.step_size**0.5 if self.noise is None else self.noise


def langevin_sample(
    net: EnergyNet,
    x: torch.Tensor,
    cfg: LangevinConfig,
    *,
    record_every: int = 0,
    generator: torch.Generator | None = None,
) -> tuple[torch.Tensor, list[torch.Tensor]]:
    """Run K steps of

        x <- x - (eta / 2) * grad_x E(x) + noise_std * eps,   eps ~ N(0, I)

    and return the final state plus optional snapshots along the way.

    The network's parameters are frozen for the duration: the gradient we want
    is with respect to x, and letting autograd also accumulate into the weights
    would corrupt the next optimiser step. `net.eval()` is deliberately *not*
    set/unset here — this network has no dropout or batch norm, so there is no
    train/eval distinction to get wrong.
    """
    was_training = [p.requires_grad for p in net.parameters()]
    for p in net.parameters():
        p.requires_grad_(False)

    x = x.clone().detach().requires_grad_(True)
    snapshots: list[torch.Tensor] = []
    if record_every:
        snapshots.append(x.detach().clone())

    for k in range(cfg.steps):
        # One energy evaluation, one backward pass to get grad_x E.
        energy = net(x).sum()
        (grad,) = torch.autograd.grad(energy, x)
        if cfg.grad_clip is not None:
            grad = grad.clamp(-cfg.grad_clip, cfg.grad_clip)

        noise = torch.randn(x.shape, generator=generator, device=x.device)
        with torch.no_grad():
            # The 1/2 in front of the gradient is the convention that makes the
            # stationary distribution exp(-E)/Z rather than exp(-2E)/Z. See the
            # derivation in the post.
            x.add_(-0.5 * cfg.step_size * grad + cfg.noise_std * noise)
            if cfg.clamp is not None:
                x.clamp_(*cfg.clamp)

        if record_every and (k + 1) % record_every == 0:
            snapshots.append(x.detach().clone())

    for p, flag in zip(net.parameters(), was_training):
        p.requires_grad_(flag)

    return x.detach(), snapshots


class ReplayBuffer:
    """Persistent contrastive divergence: chains carry over between batches.

    Running a chain to equilibrium from noise every step would cost thousands of
    Langevin steps. Instead the buffer holds the last state of many chains, and
    each batch continues a random subset of them for K more steps. A small
    fraction is restarted from uniform noise so the buffer cannot collapse onto
    a handful of modes and stay there.
    """

    def __init__(self, size: int, shape: tuple[int, ...], reinit_prob: float, seed: int):
        self.g = torch.Generator().manual_seed(seed)
        self.reinit_prob = reinit_prob
        self.shape = shape
        # Uniform over the valid pixel range [-1, 1].
        self.data = torch.rand((size,) + shape, generator=self.g) * 2 - 1

    def draw(self, n: int) -> tuple[torch.Tensor, torch.Tensor]:
        idx = torch.randint(0, self.data.shape[0], (n,), generator=self.g)
        batch = self.data[idx].clone()
        # Restart a few chains from noise.
        fresh = torch.rand(n, generator=self.g) < self.reinit_prob
        if fresh.any():
            batch[fresh] = torch.rand(
                (int(fresh.sum()),) + self.shape, generator=self.g
            ) * 2 - 1
        return batch, idx

    def put(self, idx: torch.Tensor, batch: torch.Tensor) -> None:
        self.data[idx] = batch.detach()


def cd_loss(
    e_pos: torch.Tensor, e_neg: torch.Tensor, alpha: float
) -> tuple[torch.Tensor, torch.Tensor]:
    """Contrastive divergence loss, plus the regulariser that keeps it finite.

    The gradient of the negative log-likelihood is
        grad_theta  =  E_data[grad E] - E_model[grad E],
    so minimising mean(E(x+)) - mean(E(x-)) descends it, with x- standing in for
    a sample from the model.

    Nothing in that objective pins down the overall scale of E: pushing every
    real energy to -1e6 and every fake one to -1e6 - 1 lowers the loss forever.
    The alpha * (E^2) term is the standard remedy (Du and Mordatch, 2019); it
    costs nothing in principle, because adding a constant to all energies leaves
    p_theta untouched, but it does bias E towards zero.
    """
    contrastive = e_pos.mean() - e_neg.mean()
    reg = (e_pos.pow(2).mean() + e_neg.pow(2).mean()) / 2.0
    return contrastive + alpha * reg, contrastive
