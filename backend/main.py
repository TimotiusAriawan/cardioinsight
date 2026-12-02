"""Research-only HTTP adapter for the unchanged CardioInsight V2 artifact.

No training, raw dataset access, request persistence, or patient-value logging.
"""
import hashlib
import logging
from pathlib import Path
from threading import Lock

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field, model_validator

MODEL_PATH = Path(__file__).parent / "ml_v2/artifacts/cvd_model.joblib"
MODEL_SHA256 = "00a0daf62b93c8d8c62fbe078750aa0d2f4f16af3bea54f2317739599eea04db"
MODEL_VERSION = "2.0.0-research.1"
_model = None
_model_lock = Lock()


class Patient(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, allow_inf_nan=False)
    age: float = Field(ge=6574.5, le=36525, description="Age in days, not years")
    gender: int = Field(ge=1, le=2, description="Original source code; sex names unverified")
    height: float = Field(ge=100, le=250, description="cm")
    weight: float = Field(ge=30, le=300, description="kg")
    ap_hi: float = Field(ge=50, le=300, description="Systolic pressure, mmHg")
    ap_lo: float = Field(ge=30, le=200, description="Diastolic pressure, mmHg")
    cholesterol: int = Field(ge=1, le=3)
    gluc: int = Field(ge=1, le=3)
    smoke: int = Field(ge=0, le=1)
    alco: int = Field(ge=0, le=1)
    active: int = Field(ge=0, le=1)

    @model_validator(mode="after")
    def validate_pressure(self):
        if self.ap_hi <= self.ap_lo:
            raise ValueError("Systolic pressure must exceed diastolic pressure; verify the measurements")
        return self


class Prediction(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    model_version: str
    target: str
    cvd_probability: float = Field(ge=0, le=1)
    cvd_present: int = Field(ge=0, le=1)
    classification_threshold: float = Field(ge=0, le=1)
    warnings: list[str]


def get_model():
    global _model
    if _model is None:
        with _model_lock:
            if _model is None:
                if hashlib.sha256(MODEL_PATH.read_bytes()).hexdigest() != MODEL_SHA256:
                    raise RuntimeError("Frozen model identity mismatch")
                # Import heavy scientific modules only for readiness/inference.
                from ml_v2.inference import load_model
                candidate = load_model(MODEL_PATH)
                classifier = candidate.pipeline.named_steps["classifier"]
                if (type(classifier).__name__ != "CatBoostClassifier"
                        or classifier.tree_count_ != 146
                        or candidate.threshold != 0.525
                        or candidate.metadata["model_version"] != MODEL_VERSION):
                    raise RuntimeError("Unexpected model contract")
                _model = candidate
    return _model


app = FastAPI(
    title="CardioInsight V2 research demo API", version="2.0.0",
    description="Synthetic demonstration inputs only. Predicts the source's recorded CVD label; not future heart attack risk or a diagnosis.",
    docs_url="/api/docs", openapi_url="/api/openapi.json", redoc_url=None,
)


@app.middleware("http")
async def response_policy(request: Request, call_next):
    content_length = request.headers.get("content-length", "0")
    if not content_length.isdigit() or int(content_length) > 8192:
        return JSONResponse(status_code=413, content={"detail": "Request exceeds the demo's 8 KB limit."}, headers={"Cache-Control": "no-store"})
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response


@app.exception_handler(RequestValidationError)
async def invalid_request(request: Request, exc: RequestValidationError):
    # FastAPI's default validation response echoes submitted input values.
    # Return field names/messages only, never the input or exception context.
    issues = [{"field": ".".join(str(x)[:64] for x in err["loc"] if x != "body"),
               "message": err["msg"]} for err in exc.errors()]
    return JSONResponse(status_code=422, content={"detail": "Invalid demonstration input.", "issues": issues})


@app.get("/api/health")
def health():
    return {"status": "alive", "model_loaded": _model is not None, "model_version": MODEL_VERSION}


@app.get("/api/ready")
def ready():
    try:
        model = get_model()
        return {"status": "ready", "classifier": "CatBoostClassifier", "trees": 146,
                "model_version": MODEL_VERSION, "model_sha256": MODEL_SHA256,
                "classification_threshold": model.threshold}
    except Exception:
        logging.getLogger(__name__).error("Model readiness failed; no request values logged.")
        raise HTTPException(status_code=503, detail="The research model is temporarily unavailable.") from None


@app.post("/api/predict", response_model=Prediction)
def predict(patient: Patient):
    try:
        from ml_v2.inference import predict_patient
        return predict_patient(patient.model_dump(), model=get_model())
    except Exception:
        logging.getLogger(__name__).error("Model inference failed; no request values logged.")
        raise HTTPException(status_code=503, detail="The research model is temporarily unavailable. Please retry shortly.") from None

