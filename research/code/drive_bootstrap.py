"""Compare crop and linked-drive resampling using released prediction counts.

Adapted aggregate counts from Taher, Kadhem & Naser v5,
https://doi.org/10.5281/zenodo.24526637, CC BY 4.0. No model fitting.
"""
import json
from statistics import mean
import numpy as np
from analyze import D, save

B = 5000
SEED = 20261216


def f(x):
    return round(float(x), 8)


def quantiles(x):
    return [f(v) for v in np.quantile(x, [.025, .5, .975], method="linear")]


def macro_f1(cm):
    diag = 2 * np.diagonal(cm, axis1=-2, axis2=-1)
    den = cm.sum(-1) + cm.sum(-2)
    return np.divide(diag, den, out=np.zeros(diag.shape, dtype=float), where=den > 0).mean(-1)


def accuracy(cm):
    return np.diagonal(cm, axis1=-2, axis2=-1).sum(-1) / cm.sum((-1, -2))


def metrics(cm):
    return dict(macro_f1=f(macro_f1(cm)), accuracy=f(accuracy(cm)))


def main():
    data = json.loads((D / "drive_blocks.json").read_bytes())
    z = np.array(data["final"], dtype=int)
    n = len(z)
    assert z.shape == (12, 4, 4)
    total = z.sum(axis=0)
    counts = z.sum(axis=(1, 2))
    weighted = (z / counts[:, None, None]).sum(axis=0)
    rng = np.random.Generator(np.random.PCG64(SEED))
    draws = rng.multinomial(n, [1/n] * n, size=B)

    def resample(mats):
        return (draws @ mats.reshape(n, 16)).reshape(B, 4, 4)

    def absent(cms):
        return int(np.sum(np.any(cms.sum(-1) == 0, axis=1)))

    block = resample(z)
    crop = rng.multinomial(total.sum(), total.ravel() / total.sum(), size=B).reshape(B, 4, 4)
    report = dict(pooled=metrics(total), equal_component=metrics(weighted),
                  component_boot_f1=quantiles(macro_f1(block)),
                  component_boot_accuracy=quantiles(accuracy(block)),
                  crop_boot_f1=quantiles(macro_f1(crop)), crop_boot_accuracy=quantiles(accuracy(crop)),
                  crop_draws_missing_class=absent(crop), component_draws_missing_class=absent(block),
                  confusion=total.tolist(), components=n, smallest=int(counts.min()), largest=int(counts.max()),
                  true_support=total.sum(-1).tolist(), pred_support=total.sum(-2).tolist())
    series, samples = {}, {}
    for name in ["irdd", "coco", "resnet50"]:
        scores, collection = [], []
        for seed in range(3):
            mats = np.array(data["series"][name + "_seed" + str(seed)])
            assert np.array_equal(mats.sum(axis=-1), z.sum(axis=-1))
            scores.append(f(macro_f1(mats.sum(axis=0))))
            collection.append(macro_f1(resample(mats)))
        samples[name] = np.mean(collection, axis=0)
        series[name] = dict(scores=scores, mean=f(mean(scores)), component_boot_f1=quantiles(samples[name]))
    pairs = [dict(first=a, second=b, difference=f(series[a]["mean"] - series[b]["mean"]),
                  paired_component_boot_f1=quantiles(samples[a] - samples[b]))
             for a, b in [("irdd", "coco"), ("irdd", "resnet50"), ("coco", "resnet50")]]
    save("drives", dict(classes=data["classes"], seed=SEED, replicates=B, model=report,
                        predictions=series, paired=pairs))


if __name__ == "__main__":
    main()
