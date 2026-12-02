"""Stateless quality rules and duplicate-connected evaluation groups."""
import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
from .config import RAW, BOUNDS, CATEGORIES


def load_data(path):
    frame = pd.read_csv(path, sep=";")
    expected = {"id", "cardio", *RAW}
    if set(frame) != expected:
        raise ValueError(f"Unexpected schema: {list(frame)}")
    if frame[["id", "cardio"]].isna().any().any() or not frame.cardio.isin([0, 1]).all():
        raise ValueError("Missing ID or invalid target; labels must never be repaired silently")
    if not np.isfinite(frame.to_numpy(dtype=float)).all():
        raise ValueError("This dataset version requires complete finite source values; audit a changed version first")
    for col, values in CATEGORIES.items():
        if not frame[col].isin(values).all():
            raise ValueError(f"Unverified categories in {col}")
    return frame


def quality_flags(frame):
    flags = pd.DataFrame(index=frame.index)
    for col, (low, high) in BOUNDS.items():
        flags[col] = ~frame[col].between(low, high) | ~np.isfinite(frame[col])
    flags["bp_pair"] = frame.ap_hi <= frame.ap_lo
    return flags


def clean_measurements(frame):
    out = frame[RAW].astype(float).copy()
    flags = quality_flags(out)
    for col in ["age", "height", "weight"]:
        out.loc[flags[col], col] = np.nan
    bad_bp = flags[["ap_hi", "ap_lo", "bp_pair"]].any(axis=1)
    out.loc[bad_bp, ["ap_hi", "ap_lo"]] = np.nan
    return out


class RawFeatures(TransformerMixin, BaseEstimator):
    def __init__(self, engineered=False):
        self.engineered = engineered

    def fit(self, X, y=None):
        self.feature_names_in_ = np.asarray(RAW, dtype=object)
        self.n_features_in_ = len(RAW)
        return self

    def transform(self, X):
        if not isinstance(X, pd.DataFrame) or list(X.columns) != RAW:
            raise ValueError(f"Expected DataFrame with ordered columns {RAW}")
        out = clean_measurements(X)
        out["age"] = out["age"] / 365.25
        out = out.rename(columns={"age": "age_years"})
        if self.engineered:
            out["bmi"] = out.weight / (out.height / 100) ** 2
            out["pulse_pressure"] = out.ap_hi - out.ap_lo
            out["mean_arterial_pressure"] = (out.ap_hi + 2 * out.ap_lo) / 3
        return out

    def get_feature_names_out(self, input_features=None):
        names = ["age_years" if c == "age" else c for c in RAW]
        return np.asarray(names + (["bmi", "pulse_pressure", "mean_arterial_pressure"] if self.engineered else []), dtype=object)


def connected_groups(frame):
    """Union repeated IDs, raw profiles and profiles after stateless cleaning.

    Labels are deliberately absent from the grouping keys. Conflicting labels
    stay intact and in the same partition. This also isolates transitive matches.
    """
    n = len(frame)
    parent = np.arange(n)

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    keys = [frame[["id"]], frame[RAW], clean_measurements(frame)]
    for key in keys:
        first = {}
        # Factorization compares complete rows rather than trusting hash equality.
        codes, _ = pd.factorize(pd.MultiIndex.from_frame(key.fillna(-999999.0)))
        for i, code in enumerate(codes):
            if code in first:
                a, b = find(i), find(first[code])
                if a != b:
                    parent[max(a, b)] = min(a, b)
            else:
                first[code] = i
    return np.asarray([find(i) for i in range(n)])
