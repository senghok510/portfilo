"""MNIST / Fashion-MNIST through Hugging Face Datasets, as flat float tensors.

The only thing this module does is turn a Hugging Face image dataset into a
single float32 tensor of shape (N, 1, 28, 28), because that is all the energy
network wants. Keeping it separate means the training script never touches the
datasets API.

Pixels land in [-1, 1], not [0, 1]. That is not cosmetic. The Langevin step
size and noise level used for training are absolute numbers, so they are
implicitly quoted in units of the pixel range; halving the range without
rescaling them doubles the effective step and the model never gets off the
ground. Centring the data at zero also puts the uniform initialisation of the
sampler in the middle of the valid range rather than on top of the mean image.
"""

from __future__ import annotations

import numpy as np
import torch
from datasets import load_dataset

# Both datasets are 28x28 greyscale with a "image" and a "label" column.
DATASETS = {
    "mnist": "ylecun/mnist",
    "fashion": "zalando-datasets/fashion_mnist",
}


def _to_tensor(split, limit: int, seed: int) -> tuple[torch.Tensor, torch.Tensor]:
    """Take `limit` examples of a split, as (images, labels).

    The subsample is drawn with a fixed permutation rather than by taking the
    first N rows: MNIST's training file is not sorted by class, but relying on
    that would be luck rather than design.
    """
    n = min(limit, len(split))
    rng = np.random.default_rng(seed)
    idx = rng.permutation(len(split))[:n]
    rows = split.select(idx)

    # datasets decodes the PNG bytes into PIL images lazily; np.asarray on each
    # one gives a (28, 28) uint8 array.
    x = np.stack([np.asarray(img, dtype=np.uint8) for img in rows["image"]])
    y = np.asarray(rows["label"], dtype=np.int64)

    # uint8 [0, 255] -> float [-1, 1]
    images = torch.from_numpy(x).float().div_(127.5).sub_(1.0).unsqueeze(1)
    return images, torch.from_numpy(y)


def load_images(
    name: str = "mnist",
    n_train: int = 12000,
    n_val: int = 2000,
    n_test: int = 2000,
    seed: int = 0,
) -> dict[str, torch.Tensor]:
    """Train / validation / test tensors in [-1, 1].

    Hugging Face ships MNIST as train (60k) and test (10k) only, so the
    validation set is carved out of the training split. Validation and training
    images therefore never overlap, which is the point: the validation energy
    in the blog post has to be measured on images the model has not fitted.
    """
    if name not in DATASETS:
        raise ValueError(f"unknown dataset {name!r}; pick one of {sorted(DATASETS)}")

    ds = load_dataset(DATASETS[name])
    train_pool, train_labels = _to_tensor(ds["train"], n_train + n_val, seed)
    test_x, test_y = _to_tensor(ds["test"], n_test, seed + 1)

    return {
        "train": train_pool[:n_train],
        "train_labels": train_labels[:n_train],
        "val": train_pool[n_train : n_train + n_val],
        "val_labels": train_labels[n_train : n_train + n_val],
        "test": test_x,
        "test_labels": test_y,
    }
