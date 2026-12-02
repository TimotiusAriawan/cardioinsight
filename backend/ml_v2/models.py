"""CPU-bounded classifiers, fold-local preprocessing and probability mapping."""
import numpy as np
import hashlib
from scipy.special import logit
from sklearn.base import clone
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.impute import SimpleImputer
from sklearn.isotonic import IsotonicRegression
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from threadpoolctl import threadpool_limits
from .config import CATEGORIES, SEED, THREADS
from .data import RawFeatures
from .utils import REPORTS

FAMILIES = ["Dummy", "LogisticRegression", "RandomForest", "XGBoost", "CatBoost", "LightGBM", "HistGradientBoosting"]


def inner_stopping_split(X, y, groups):
    """Cache the exact deterministic inner split, keyed by labels and groups.

    Grouped stratification is costly for many singleton groups. Reusing indices
    never fits preprocessing or moves observations between evaluation folds.
    """
    signature = hashlib.sha256(np.column_stack([np.asarray(y, dtype=np.int64), np.asarray(groups, dtype=np.int64)]).tobytes() + f"sgkf5:{SEED + 11}:v1".encode()).hexdigest()
    folder = REPORTS / "inner_splits"
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / (signature + ".npz")
    if path.exists():
        with np.load(path) as stored:
            a, b = stored["training_indices"], stored["stopping_indices"]
    else:
        a, b = next(StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=SEED + 11).split(X, y, groups))
        np.savez_compressed(path, training_indices=a, stopping_indices=b)
    if len(a) + len(b) != len(y) or np.intersect1d(np.asarray(groups)[a], np.asarray(groups)[b]).size:
        raise RuntimeError("Invalid cached inner stopping split")
    return a, b


def make_pipeline(family, engineered=False, params=None):
    from xgboost import XGBClassifier
    from catboost import CatBoostClassifier
    from lightgbm import LGBMClassifier
    estimators = {
        "Dummy": DummyClassifier(strategy="prior"),
        "LogisticRegression": LogisticRegression(C=1.0, max_iter=1000, random_state=SEED),
        "RandomForest": RandomForestClassifier(n_estimators=150, random_state=SEED, n_jobs=1),
        "XGBoost": XGBClassifier(n_estimators=200, max_depth=6, learning_rate=.1, tree_method="hist", n_jobs=THREADS, random_state=SEED, eval_metric="logloss"),
        "CatBoost": CatBoostClassifier(iterations=300, depth=6, learning_rate=.08, thread_count=THREADS, random_seed=SEED, verbose=False, allow_writing_files=False),
        "LightGBM": LGBMClassifier(n_estimators=200, verbosity=-1, n_jobs=THREADS, random_state=SEED, deterministic=True, force_col_wise=True),
        "HistGradientBoosting": HistGradientBoostingClassifier(max_iter=200, early_stopping=False, random_state=SEED),
    }
    classifier = estimators[family]
    if params:
        classifier.set_params(**params)
    numeric = ["age_years", "height", "weight", "ap_hi", "ap_lo"]
    if engineered:
        numeric += ["bmi", "pulse_pressure", "mean_arterial_pressure"]
    preprocess = ColumnTransformer([
        ("numeric", Pipeline([("imputer", SimpleImputer(strategy="median", keep_empty_features=True)), ("scale", StandardScaler())]), numeric),
        ("categorical", OneHotEncoder(categories=list(CATEGORIES.values()), handle_unknown="error", sparse_output=False), list(CATEGORIES)),
    ], verbose_feature_names_out=False)
    return Pipeline([("features", RawFeatures(engineered)), ("preprocessing", preprocess), ("classifier", classifier)])


def fit_candidate(family, engineered, params, X, y, groups, early_stop=False):
    """Optional inner group-isolated stopping, then refit on all outer training.

    Outer validation and final test are never passed to early stopping.
    The final returned object is a normal fitted sklearn Pipeline.
    """
    pipeline = make_pipeline(family, engineered, params)
    count = None
    if early_stop and family in ["XGBoost", "CatBoost", "LightGBM"]:
        a, b = inner_stopping_split(X, y, groups)
        preprocessing = clone(pipeline[:-1])
        xt = preprocessing.fit_transform(X.iloc[a], y.iloc[a])
        xv = preprocessing.transform(X.iloc[b])
        model = clone(pipeline[-1])
        if family == "XGBoost":
            model.set_params(early_stopping_rounds=30)
            model.fit(xt, y.iloc[a], eval_set=[(xv, y.iloc[b])], verbose=False)
            count = int(model.best_iteration + 1)
            pipeline[-1].set_params(n_estimators=count)
        elif family == "CatBoost":
            model.fit(xt, y.iloc[a], eval_set=(xv, y.iloc[b]), early_stopping_rounds=30, verbose=False)
            count = int(model.get_best_iteration() + 1)
            pipeline[-1].set_params(iterations=max(1, count))
        else:
            from lightgbm import early_stopping, log_evaluation
            model.fit(xt, y.iloc[a], eval_set=[(xv, y.iloc[b])], callbacks=[early_stopping(30, verbose=False), log_evaluation(0)])
            count = int(model.best_iteration_)
            pipeline[-1].set_params(n_estimators=max(1, count))
    # sklearn 1.9 HGB binning creates a joblib threading pool. Windows sandbox
    # restrictions block its named-pipe synchronization, so use one thread.
    if family == "HistGradientBoosting":
        with threadpool_limits(limits=1):
            pipeline.fit(X, y)
    else:
        pipeline.fit(X, y)
    return pipeline, count


class ProbabilityCalibration:
    def __init__(self, method="none"):
        self.method = method

    def fit(self, p, y):
        if self.method == "sigmoid":
            self.model_ = LogisticRegression(C=1e6, max_iter=1000, random_state=SEED).fit(logit(np.clip(p, 1e-6, 1 - 1e-6)).reshape(-1, 1), y)
        elif self.method == "isotonic":
            self.model_ = IsotonicRegression(out_of_bounds="clip").fit(p, y)
        elif self.method != "none":
            raise ValueError(self.method)
        return self

    def transform(self, p):
        if self.method == "sigmoid":
            return self.model_.predict_proba(logit(np.clip(p, 1e-6, 1 - 1e-6)).reshape(-1, 1))[:, 1]
        if self.method == "isotonic":
            return self.model_.predict(p)
        return np.asarray(p)


class CVDArtifact:
    """Fitted inference object. No fit method: inference cannot trigger training."""
    def __init__(self, pipeline, calibration, threshold, metadata):
        self.pipeline = pipeline
        self.calibration = calibration
        self.threshold = threshold
        self.metadata = metadata

    def predict_proba(self, X):
        p = np.clip(self.calibration.transform(self.pipeline.predict_proba(X)[:, 1]), 0, 1)
        return np.column_stack([1 - p, p])

    def predict(self, X):
        return (self.predict_proba(X)[:, 1] >= self.threshold).astype(int)
