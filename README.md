# CardioInsight V2

A personal machine learning demo with the Indonesian PIP interface, a three-step synthetic assessment, and a Python FastAPI backend running the frozen CatBoost classifier.

To try it, choose **Muat profil contoh**, advance through the three steps, check the synthetic-profile confirmation, and select **Lihat prediksi CatBoost**. The result gives the probability and classification for the dataset's recorded CVD label.

The public Next.js frontend and Python API run together on Vercel Hobby. This private repository includes the frozen model. Dataset licensing remains unverified, as recorded in the [initial deployment report](docs/DEPLOYMENT_STATUS.md). Open the [live CardioInsight demo](https://cardioinsights.vercel.app).

## Model and measured performance

- `CatBoostClassifier` 1.2.10, 146 trees, depth 3.
- Model version `2.0.0-research.1`; classification threshold `0.525`; no extra probability calibration.
- Frozen held-out source test: **72.54% accuracy**, **0.7926 ROC-AUC**, **66.05% sensitivity**, 14,001 records. Accuracy 95% group-bootstrap interval: 71.87–73.27%.
- Target: the source dataset's recorded presence/absence of cardiovascular disease, not prospective event risk.
- Original 11 predictors become 19 columns inside the saved preprocessing pipeline. The UI converts years to days exactly once.
- No retraining, model conversion, parameter changes, dataset loading or fabricated predictions occurs in this app.

These results come from the source cohort. The form maps Cewek to 1, Cowok to 2, Ya to 1 and Tidak to 0 for the three lifestyle fields, following Table I in the study cited below. The source values still go to the frozen model. The dataset does not specify the lifestyle questions' time windows or thresholds. [Setiawan et al., Table I](https://jurnal.polibatam.ac.id/index.php/JAIC/article/download/10826/3163#page=4)

## Local development

Use Node.js 22 and Python 3.12. Run the backend and frontend in separate terminals:

The deployment model is `backend/ml_v2/artifacts/cvd_model.joblib`. Its SHA-256 is checked before loading. The original research artifact remains unchanged at `ml_v2/artifacts/cvd_model.joblib` in the owner's original project. No raw dataset is required for inference.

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

The API test suite compares results against outputs computed with the original frozen research implementation on two synthetic profiles, with tolerance `1e-12`. Browser tests verify the three-step assessment, synthetic consent, real API inference, age conversion, responsive layouts at 320/390/768/1440 px, the PIP viewer, and error recovery. The failure check injects an HTTP 503 before retrying against the real API.

For online verification, set `TEST_BASE_URL` to the production URL before running the browser script. It opens a fresh browser context without Vercel cookies or bypass headers. Test timings do not guarantee a newly evicted production instance's cold-start latency.

## Deployment

[vercel.json](vercel.json) uses Vercel Services to deploy `frontend/` (Next.js) and `backend/` (FastAPI) in one project. Use the personal **Hobby** workspace only. Do not buy resources or enable paid add-ons. Services is a beta feature; upstream behavior can change.

The Python environment is fixed to 3.12 and the saved model's scientific dependency versions. The package contains inference-related modules and the unchanged 25 KB model. To stay below the standard 500 MB function limit, uv omits unused CatBoost plotting dependencies and `backend/build_runtime.py` removes scientific packages' test suites only from Vercel's generated environment. The hook refuses developer/original environments and checks real Linux model parity afterward. Runtime modules/native binaries, licences and fitted weights remain unchanged. Do not replace inference with mocked output if a platform limit is encountered.

The Vercel Hobby project is `timotius3/cardioinsight`. Its GitHub App connection to this private repository is configured, with `main` as the production branch. Pushes to `main` trigger automatic production deployments. The approved free hostname is `cardioinsights.vercel.app`; Vercel login protection is disabled for this demo. Verify actual deployment status in the status document. For future changes:

1. Change application code, run API tests, production build and browser checks.
2. Commit and push to `main` in the private GitHub repository.
3. Inspect the Vercel build, then run online verification against the production URL.
4. Revert a failed application change with a new commit or use a prior verified Vercel deployment. Never silently replace the frozen model.

For a manual deployment from the repository root, use `vercel deploy --prod --scope timotius3`. Authentication and GitHub application permissions may require the account owner. The original requested domain was occupied; use only the alternative approved by the owner. The current URLs/status and actual checks are recorded in [docs/DEPLOYMENT_STATUS.md](docs/DEPLOYMENT_STATUS.md).

## Data, rights and responsible scope

Source: [Cardiovascular Disease dataset, Svetlana Ulianova](https://www.kaggle.com/datasets/sulianova/cardiovascular-disease-dataset), version 1. Official API metadata checked on 2026-12-02 still reports **Unknown** for the licence. Derived-model redistribution/hosting rights have not been independently verified; this is not a finding that deployment is legally prohibited. The initial automatic approval rejection referenced the owner's original rights-verification prerequisite. The owner subsequently explicitly withdrew that prerequisite and instructed deployment as a personal learning demo; renewed action review approved the unchanged-model upload. No publisher permission, open-data licence or clinical-use rights are asserted.

Raw datasets, source/test rows, real patient records, research caches, notebooks, credentials, virtual environments and legacy model bundles are excluded. The examples are explicitly synthetic, authored for testing; they were not copied from source records. No source data is downloaded at runtime or build time.

The original local app and research artifacts remain in their original directories. This deployment project is a separate copy. Original research metadata references local reports that are deliberately not included here.

## Frozen artifact identity

`backend/ml_v2/artifacts/cvd_model.joblib` SHA-256:

```text
00a0daf62b93c8d8c62fbe078750aa0d2f4f16af3bea54f2317739599eea04db
```

Load this trusted artifact only. Joblib/pickle files can execute code. The custom `ml_v2` class definitions and compatible dependency environment must travel with the model. [docs/model-metadata.json](docs/model-metadata.json) describes its units, categories, schema and recorded evaluation.

