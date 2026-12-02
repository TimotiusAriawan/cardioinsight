# CardioInsight V2

A personal, noncommercial machine learning learning demo: Next.js frontend and Python FastAPI backend, using the actual frozen CatBoost classifier. Synthetic demonstration inputs only. This is not a medical device, a diagnosis, or a prediction of future heart attacks.

**Release status: local integration verified; model upload and public deployment blocked.** This private source repository deliberately excludes all `.joblib` weights because redistribution/hosting rights remain unverified. Automatic approval review rejected the requested model upload. The original artifact and an ignored deployment copy remain available in the owner's local workspace. Do not deploy this source without first resolving model permissions and packaging the permitted artifact. There is no public production deployment to test yet.

## Model and measured performance

- `CatBoostClassifier` 1.2.10, 146 trees, depth 3.
- Model version `2.0.0-research.1`; classification threshold `0.525`; no extra probability calibration.
- Frozen held-out source test: **72.54% accuracy**, **0.7926 ROC-AUC**, **66.05% sensitivity**, 14,001 records. Accuracy 95% group-bootstrap interval: 71.87–73.27%.
- Target: the source dataset's recorded presence/absence of cardiovascular disease, not prospective event risk.
- Original 11 predictors become 19 columns inside the saved preprocessing pipeline. The UI converts years to days exactly once.
- No retraining, model conversion, parameter changes, dataset loading or fabricated predictions occurs in this app.

These are internal source-cohort results. No external/prospective clinical validation exists. Gender code sex names and lifestyle definitions are unverified; the UI preserves the source codes.

## Local development

Use Node.js 22 and Python 3.12. Run the backend and frontend in separate terminals:

The local deployment workspace already has its ignored model copy at `backend/ml_v2/artifacts/cvd_model.joblib`. A fresh clone intentionally lacks it and cannot perform inference. The original research artifact remains at `ml_v2/artifacts/cvd_model.joblib` in the owner's original project. Resolve redistribution/hosting permissions before adding weights to a remote repository or deployment.

```sh
cd backend
python -m venv .venv
# Activate the environment using your shell, then:
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --no-access-log
```

```sh
cd frontend
npm ci
npm run dev
```

Open `http://127.0.0.1:3000`. Next.js proxies `/api/*` to local Python; Vercel routes those paths directly to the backend service. No credentials or environment variables are required for inference.

## API

- `GET /api/health`: process health; explicitly reports whether the model is loaded.
- `GET /api/ready`: loads/verifies the model and reports its hash, classifier and threshold. Returns 503 if unavailable.
- `POST /api/predict`: exactly 11 numeric fields; age **in days**. See the hand-authored synthetic inputs and frozen-reference outputs in [docs/synthetic-reference.json](docs/synthetic-reference.json).
- `GET /api/docs`: OpenAPI documentation.

The six output fields are `model_version`, `target`, `cvd_probability`, `cvd_present`, `classification_threshold`, and `warnings`. Unknown/missing fields, strings, booleans, nonfinite values, unknown categories, implausible measurements and reversed blood pressure are rejected. Error responses omit submitted values. Outputs are `no-store`; application code does not save inputs or log request bodies. Hosting infrastructure may process HTTP metadata.

## Tests and build

```sh
# Install pytest and httpx in your development environment (not production).
cd backend
python -m pytest tests -q
```

```sh
cd frontend
npm run build
# With both local services running:
npm run test:browser
```

The API test suite compares results against outputs computed with the original frozen research implementation on two synthetic profiles, with tolerance `1e-12`. Browser tests verify real API inference, age conversion, responsive layouts at 320/390/768/1440 px, validation, mobile keyboard navigation and error recovery. Successful predictions always use the actual model. An injected 503 is used only to test the failure UI.

For online verification, set `TEST_BASE_URL` to the production URL before running the browser script. It opens a fresh browser context without Vercel cookies or bypass headers. Test timings do not guarantee a newly evicted production instance's cold-start latency.

## Deployment

[vercel.json](vercel.json) uses Vercel Services to deploy `frontend/` (Next.js) and `backend/` (FastAPI) in one project. Use the personal **Hobby** workspace only. Do not buy resources or enable paid add-ons. Services is a beta feature; upstream behavior can change.

The Python environment is fixed to 3.12 and the saved model's scientific dependency versions. The source package contains inference-related modules; the 25 KB model is currently local-only and excluded pending verified rights. CatBoost's transitive dependencies are substantial; the actual Vercel build and runtime must be checked before claiming compatibility. Do not replace inference with mocked output if a platform limit is encountered.

The new Vercel Hobby project exists but is deliberately not connected to GitHub yet, to prevent incomplete automatic releases. After model rights are resolved, package the permitted artifact, verify its hash, deploy and test it, and connect the repository using `vercel git connect https://github.com/TimotiusAriawan/cardioinsight --project cardioinsight --scope timotius3`. If Vercel requests GitHub application access, the account owner must approve it. Once connected, commits pushed to `main` create production deployments. For future changes:

1. Change application code, run API tests, production build and browser checks.
2. Commit and push to `main` in the private GitHub repository.
3. Inspect the Vercel build, then run online verification against the production URL.
4. Revert a failed application change with a new commit or use a prior verified Vercel deployment. Never silently replace the frozen model.

For a manual deployment from the repository root, use `vercel deploy --prod --scope timotius3`. Authentication and GitHub application permissions may require the account owner. The original requested domain was occupied; use only the alternative approved by the owner. The current URLs/status and actual checks are recorded in [docs/DEPLOYMENT_STATUS.md](docs/DEPLOYMENT_STATUS.md).

## Data, rights and responsible scope

Source: [Cardiovascular Disease dataset, Svetlana Ulianova](https://www.kaggle.com/datasets/sulianova/cardiovascular-disease-dataset), version 1. Official API metadata checked on 2026-12-02 still reports **Unknown** for the licence. Permission to redistribute/host derived weights could not be independently verified; a personal/educational purpose does not itself establish those rights. The owner requested proceeding as a personal learning demo after disclosure, but automatic approval review rejected model upload under the original requirement to verify rights first. Weights and public release remain blocked. This repository makes no open-data or clinical-use rights claim.

Raw datasets, source/test rows, real patient records, research caches, notebooks, credentials, virtual environments and legacy model bundles are excluded. The examples are explicitly synthetic, authored for testing; they were not copied from source records. No source data is downloaded at runtime or build time.

The original local app and research artifacts remain in their original directories. This deployment project is a separate copy. Original research metadata references local reports that are deliberately not included here.

## Frozen artifact identity

`backend/ml_v2/artifacts/cvd_model.joblib` SHA-256:

```text
00a0daf62b93c8d8c62fbe078750aa0d2f4f16af3bea54f2317739599eea04db
```

Load this trusted artifact only. Joblib/pickle files can execute code. The custom `ml_v2` class definitions and compatible dependency environment must travel with the model. [docs/model-metadata.json](docs/model-metadata.json) describes its units, categories, schema and recorded evaluation.

