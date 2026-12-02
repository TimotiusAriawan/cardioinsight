# Deployment status

Prepared on 2026-12-02, Asia/Jakarta.

**Local integration verified; model upload and public deployment blocked by automatic approval review.** The original preferred hostname `cardioinsight.vercel.app` was already serving another site and has not been changed. The owner requested `cardioinsights.vercel.app` as the alternative. That alternative returned Vercel `DEPLOYMENT_NOT_FOUND` during preflight; it has not been assigned or reserved.

Authenticated GitHub account: `TimotiusAriawan` (personal User). Authenticated Vercel user: `timotiusariawan`; workspace `timotius3`, **Hobby**.

Private source repository: <https://github.com/TimotiusAriawan/cardioinsight>. Initial integration commit: `94db32d`. The repository was created and `main` pushed successfully; GitHub confirmed `isPrivate=true`. Model weights are not tracked or pushed.

Local API tests: **17 passed**, one pre-existing FastAPI/Starlette test-client deprecation warning. Production Next.js build and TypeScript checks passed using the supported webpack build. **17 browser checks passed**, including actual model inference/parity, input validation, clear/reset, error recovery and layouts at 320/390/768/1440 px. The initial browser run caught a clear-form issue; it was fixed and the complete suite passed. The app uses the unchanged CatBoost artifact, not the legacy models.

The initial Vercel source dry run validated approximately 246 KB of source plus the local frozen artifact; it performed no upload. The subsequent approval rejection required excluding all `.joblib` weights from Git and Vercel uploads. Secrets, datasets, patient records and generated caches/test outputs are excluded. Runtime dependency bundle size and Linux CatBoost compatibility have not been verified in a hosted build.

Source licensing remains unverified. Official publisher metadata checked on 2026-12-02 lists `Unknown`. The owner requested proceeding as a personal learning demo after disclosure. Automatic approval review rejected committing/pushing the model because the original authorization required verified redistribution/hosting rights first. That rejection was respected: no model upload or public deployment was performed. The private source repository excludes model weights. The ignored local copy and original frozen artifact are preserved.

New Vercel project: `timotius3/cardioinsight`, created on Hobby. No deployment, production hostname assignment or GitHub automatic deployment connection has been made. No paid features, domain purchases, or upgrades were requested.

Vercel project ID: `prj_QycTsIJwbLDDKn5lPmTNZVGvIZNU`. API inspection confirmed no Git connection and no production target. Dashboard: <https://vercel.com/timotius3/cardioinsight>.

The first local browser inference after restarting Python took approximately **2.95 seconds**, including the browser request/response and loading the actual model. This is a local observation, not a production cold-start guarantee. Both synthetic profiles matched the original artifact within `1e-12`; probabilities were `0.4983559660961463` (class 0) and `0.870626885573151` (class 1). Detailed checks are in [local-browser-verification.json](local-browser-verification.json).

Online verification: **not performed**, because no public deployment exists. Actual model inference, API parity, responsiveness and error behavior were verified locally. Hobby/Linux bundle compatibility and hosted cold starts remain unverified. Resolve publisher permission/licensing evidence before resuming model upload and production deployment.

