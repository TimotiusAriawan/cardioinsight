from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HOME = ROOT / "ml_v2"
DATA = ROOT / "data/cardiovascular/cardio_train.csv"
REPORTS = HOME / "reports"
PLOTS = REPORTS / "plots"
ARTIFACTS = HOME / "artifacts"
SEED = 20261130
THREADS = 2
TRIALS = 6
BOOTSTRAPS = 1000
FEATURE_GAIN = 0.001
MODEL_VERSION = "2.0.0-research.1"
RAW = ["age", "gender", "height", "weight", "ap_hi", "ap_lo", "cholesterol", "gluc", "smoke", "alco", "active"]
CATEGORIES = {"gender": [1, 2], "cholesterol": [1, 2, 3], "gluc": [1, 2, 3], "smoke": [0, 1], "alco": [0, 1], "active": [0, 1]}
# These broad plausibility bounds are fixed before any model experiments.
# They are data-quality screening rules, not medical normal ranges.
BOUNDS = {"age": [18 * 365.25, 100 * 365.25], "height": [100, 250], "weight": [30, 300], "ap_hi": [50, 300], "ap_lo": [30, 200]}
MAPPINGS = {
    "gender": {"1": "source code 1; sex meaning unverified", "2": "source code 2; sex meaning unverified"},
    "cholesterol": {"1": "normal", "2": "above normal", "3": "well above normal"},
    "gluc": {"1": "normal", "2": "above normal", "3": "well above normal"},
    "smoke": {"0": "binary source code 0", "1": "binary source code 1"},
    "alco": {"0": "binary source code 0", "1": "binary source code 1"},
    "active": {"0": "binary source code 0", "1": "binary source code 1"},
    "cardio": {"0": "recorded absence of CVD", "1": "recorded presence of CVD"},
}
