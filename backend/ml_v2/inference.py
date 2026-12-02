"""Standalone future integration contract; no change to the existing API."""
from pathlib import Path
from numbers import Real
import json
import joblib
import numpy as np
import pandas as pd
from .config import ARTIFACTS, BOUNDS, CATEGORIES, RAW


def validate_patient(patient):
    if not isinstance(patient, dict) or set(patient) != set(RAW):
        raise ValueError(f"Exactly these raw fields are required: {RAW}; age is in days")
    for col, value in patient.items():
        if isinstance(value, (bool, np.bool_)) or not isinstance(value, Real) or not np.isfinite(value):
            raise ValueError(f"{col} must be a finite number, with no strings or booleans")
    if not isinstance(patient, dict) or set(patient) != set(RAW):
        raise ValueError(f"Exactly these raw fields are required: {RAW}; age is in days")
    for name, value in patient.items():
        if isinstance(value, (bool, str)) or not isinstance(value, (int, float, np.number)) or not np.isfinite(value):
            raise ValueError(f"{name} must be a finite number")
        if name in CATEGORIES and value not in CATEGORIES[name]:
            raise ValueError(f"{name} must be one of {CATEGORIES[name]}")
        if name in BOUNDS and not BOUNDS[name][0] <= value <= BOUNDS[name][1]:
            raise ValueError(f"{name} outside supported screening bounds {BOUNDS[name]}")
    if patient["ap_hi"] <= patient["ap_lo"]:
        raise ValueError("ap_hi must exceed ap_lo; verify the measurements")
    return pd.DataFrame([patient], columns=RAW, dtype=float)


def load_model(path=ARTIFACTS / "cvd_model.joblib"):
    # Only load trusted project joblib artifacts: pickle can execute code.
    artifact = joblib.load(Path(path))
    if artifact.metadata["feature_order"] != RAW or artifact.metadata["target"] != "cardio":
        raise ValueError("Incompatible model schema")
    return artifact


def predict_patient(patient, model=None):
    frame = validate_patient(patient)
    artifact = model if model is not None else load_model()
    p = float(artifact.predict_proba(frame)[0, 1])
    ranges = artifact.metadata.get("development_ranges", {})
    warnings = [f"{c} is outside the observed development range" for c, limits in ranges.items() if patient[c] < limits[0] or patient[c] > limits[1]]
    return {"model_version": artifact.metadata["model_version"], "target": "recorded_cardiovascular_disease", "cvd_probability": p, "cvd_present": int(p >= artifact.threshold), "classification_threshold": float(artifact.threshold), "warnings": warnings}


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Predict recorded CVD from raw inputs (age in days)")
    parser.add_argument("patient_json", type=Path)
    args = parser.parse_args()
    print(json.dumps(predict_patient(json.loads(args.patient_json.read_text())), indent=2))
