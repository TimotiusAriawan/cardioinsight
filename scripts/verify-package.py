"""Check exactly what Git would upload, never print file contents/secrets."""
import hashlib
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
MODEL = "backend/ml_v2/artifacts/cvd_model.joblib"
EXPECTED_MODEL = "00a0daf62b93c8d8c62fbe078750aa0d2f4f16af3bea54f2317739599eea04db"
paths = subprocess.check_output(["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"], cwd=ROOT).decode().split("\0")
paths = sorted(set(x for x in paths if x))
assert [name for name in paths if name.endswith(".joblib")] == [MODEL], "Only the exact frozen inference artifact may be uploaded"
assert hashlib.sha256((ROOT / MODEL).read_bytes()).hexdigest() == EXPECTED_MODEL
blocked_parts = {"node_modules", ".next", ".vercel", ".venv", "__pycache__", "data", "datasets", "research", "reports", "outputs", "test-results"}
blocked_suffixes = {".csv", ".npz", ".npy", ".ipynb", ".zip", ".pem", ".key", ".sqlite", ".sqlite3"}
secret_pattern = re.compile(rb"(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)")
total = 0
for name in paths:
    path = ROOT / name
    assert not (set(Path(name).parts) & blocked_parts), f"Excluded directory tracked: {name}"
    assert path.suffix.lower() not in blocked_suffixes, f"Excluded file tracked: {name}"
    assert not path.name.startswith(".env") or path.name == ".env.example", f"Environment secret file: {name}"
    assert path.stat().st_size < 1_000_000, f"Unexpected large file: {name}"
    if name != MODEL:
        assert not secret_pattern.search(path.read_bytes()), f"Potential credential in {name}"
    total += path.stat().st_size
frozen = json.loads((ROOT / "docs/inference-source-sha256.json").read_text())
for name, expected in frozen.items():
    assert hashlib.sha256((ROOT / name).read_bytes()).hexdigest() == expected, f"Frozen inference source changed: {name}"
print(json.dumps({"package_check": "passed", "upload_files": len(paths), "total_bytes": total,
                  "frozen_inference_modules": len(frozen), "local_model_sha256": EXPECTED_MODEL,
                  "model_upload": "unchanged inference artifact included under revised user authorization; source licence remains unverified",
                  "raw_data_patient_records_and_secrets": "excluded"}, indent=2))

