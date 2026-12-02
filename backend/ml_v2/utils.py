from pathlib import Path
import hashlib
import importlib.metadata
import json
import platform
from datetime import datetime, timezone
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "ml_v2"
REPORTS = BASE / "reports"
PLOTS = REPORTS / "plots"
ARTIFACTS = BASE / "artifacts"
DATA = ROOT / "data/cardiovascular/cardio_train.csv"


def sha256(path):
    h = hashlib.sha256()
    with Path(path).open("rb") as f:
        for b in iter(lambda: f.read(1024 * 1024), b""):
            h.update(b)
    return h.hexdigest()


def write_json(path, value):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    def default(x):
        if isinstance(x, np.generic): return x.item()
        if isinstance(x, np.ndarray): return x.tolist()
        if isinstance(x, Path): return str(x)
        raise TypeError(type(x).__name__)
    path.write_text(json.dumps(value, indent=2, default=default, allow_nan=False), encoding="utf-8")


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def now():
    return datetime.now(timezone.utc).isoformat()


def versions():
    names = ["numpy", "pandas", "scikit-learn", "scipy", "matplotlib", "seaborn", "joblib", "xgboost", "catboost", "lightgbm", "optuna", "shap", "threadpoolctl", "nbformat", "nbclient", "ipykernel", "pytest"]
    return {"python": platform.python_version(), **{n: importlib.metadata.version(n) for n in names}}


def legacy_manifest():
    files = []
    for name in ["AOL_AI.ipynb", "heart_attack_prediction.ipynb", "heart_attack_models.joblib", "ML_ROOT_CAUSE_ANALYSIS.md", "ML_ROOT_CAUSE_ANALYSIS.zip", "heart-attack-risk-analysis.zip"]:
        files.append(ROOT / name)
    for name in ["audit_results", "root_cause_analysis"]:
        files.extend(p for p in (ROOT / name).rglob("*") if p.is_file() and "__pycache__" not in p.parts)
    files.extend((ROOT / "data").glob("*.csv"))
    for p in (ROOT / "cardioinsight").rglob("*"):
        if p.is_file() and not any(s in p.parts for s in ["node_modules", ".next", ".git", "__pycache__", ".venv", "dist"]):
            files.append(p)
    return {str(p.relative_to(ROOT)).replace("\\", "/"): sha256(p) for p in sorted(set(files))}
