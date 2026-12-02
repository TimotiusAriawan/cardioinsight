import hashlib
import json
from pathlib import Path
import subprocess
import sys

import pytest
from fastapi.testclient import TestClient

import main

ROOT = Path(__file__).resolve().parents[2]
CASES = json.loads((ROOT / "docs/synthetic-reference.json").read_text())["cases"]
client = TestClient(main.app)


def test_actual_frozen_model_readiness_and_identity():
    response = client.get("/api/ready")
    assert response.status_code == 200
    assert response.json()["classifier"] == "CatBoostClassifier"
    assert response.json()["trees"] == 146
    assert response.json()["model_sha256"] == main.MODEL_SHA256
    assert hashlib.sha256(main.MODEL_PATH.read_bytes()).hexdigest() == main.MODEL_SHA256


@pytest.mark.parametrize("case", CASES, ids=lambda case: case["name"])
def test_api_matches_original_frozen_inference(case, monkeypatch):
    model = main.get_model()
    def forbid_fit(*args, **kwargs):
        raise AssertionError("Inference must not fit")
    monkeypatch.setattr(model.pipeline, "fit", forbid_fit)
    monkeypatch.setattr(model.pipeline[-1], "fit", forbid_fit)
    response = client.post("/api/predict", json=case["input"])
    assert response.status_code == 200
    result = response.json()
    expected = case["expected"]
    assert set(result) == set(expected)
    assert abs(result["cvd_probability"] - expected["cvd_probability"]) <= 1e-12
    assert result["cvd_present"] == expected["cvd_present"]
    assert result["model_version"] == expected["model_version"]
    assert result["classification_threshold"] == 0.525
    assert response.headers["cache-control"] == "no-store"


@pytest.mark.parametrize("change", [
    {"age": 50}, {"gender": 3}, {"cholesterol": 4}, {"gluc": 0},
    {"smoke": 2}, {"height": 20}, {"weight": "75"}, {"active": True},
    {"ap_hi": 80, "ap_lo": 100}, {"private_record": "sensitive-example"},
])
def test_invalid_inputs_are_rejected_without_echoing_values(change, monkeypatch):
    def forbid_model():
        raise AssertionError("Invalid requests must not load the model")
    monkeypatch.setattr(main, "get_model", forbid_model)
    response = client.post("/api/predict", json={**CASES[0]["input"], **change})
    assert response.status_code == 422
    assert "input" not in response.json()
    assert "sensitive-example" not in response.text
    assert all("input" not in issue for issue in response.json()["issues"])


def test_missing_field_and_invalid_json():
    data = dict(CASES[0]["input"])
    del data["age"]
    assert client.post("/api/predict", json=data).status_code == 422
    result = client.post("/api/predict", content='{"private":"secret-demo",broken}', headers={"Content-Type": "application/json"})
    assert result.status_code == 422
    assert "secret-demo" not in result.text


def test_nonfinite_body_and_oversized_request():
    data = json.dumps(CASES[0]["input"]).replace('"weight": 75', '"weight": NaN')
    assert client.post("/api/predict", content=data, headers={"Content-Type": "application/json"}).status_code == 422
    assert client.post("/api/predict", content="x" * 8193).status_code == 413


def test_unavailable_model_does_not_expose_exception(monkeypatch):
    def fail():
        raise RuntimeError("internal-path-or-secret")
    monkeypatch.setattr(main, "get_model", fail)
    for method, path, kwargs in [("GET", "/api/ready", {}), ("POST", "/api/predict", {"json": CASES[0]["input"]})]:
        response = client.request(method, path, **kwargs)
        assert response.status_code == 503
        assert "internal-path-or-secret" not in response.text


def test_health_docs_methods_and_not_found():
    assert client.get("/api/health").status_code == 200
    assert client.get("/api/openapi.json").status_code == 200
    assert client.get("/api/predict").status_code == 405
    assert client.get("/api/missing").status_code == 404


def test_real_model_runs_without_plotting_libraries():
    code = '''
import importlib.abc, json, sys
from pathlib import Path
class NoPlotting(importlib.abc.MetaPathFinder):
    def find_spec(self, fullname, path=None, target=None):
        if fullname.split('.')[0] in {'plotly', 'matplotlib', 'graphviz'}:
            raise ModuleNotFoundError('Plotting libraries intentionally absent')
sys.meta_path.insert(0, NoPlotting())
from ml_v2.inference import load_model, predict_patient
model = load_model()
cases = json.loads(Path('../docs/synthetic-reference.json').read_text())['cases']
for case in cases:
    result = predict_patient(case['input'], model=model)
    assert abs(result['cvd_probability'] - case['expected']['cvd_probability']) <= 1e-12
    assert result['cvd_present'] == case['expected']['cvd_present']
print('Actual frozen CatBoost inference works without plotting libraries')
'''
    result = subprocess.run([sys.executable, "-c", code], cwd=ROOT / "backend", capture_output=True, text=True, timeout=45)
    assert result.returncode == 0, result.stderr

