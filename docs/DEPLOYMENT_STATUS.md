# Deployment status

Verified on 2026-12-02, Asia/Jakarta. This record captures the first Vercel production release and its test evidence. See the [current frontend and instructions](../README.md) for the active application.

| Item | Verified state |
| --- | --- |
| Public website | [cardioinsights.vercel.app](https://cardioinsights.vercel.app) |
| Python readiness | [api/ready](https://cardioinsights.vercel.app/api/ready), actual CatBoost loaded and verified |
| API documentation | [api/docs](https://cardioinsights.vercel.app/api/docs) |
| Private GitHub | [TimotiusAriawan/cardioinsight](https://github.com/TimotiusAriawan/cardioinsight), `main` |
| Vercel | [timotius3/cardioinsight](https://vercel.com/timotius3/cardioinsight), **Hobby** |
| Verified application commit | `47592e73c134890988fae437533de9bf87a0c9af` |
| Verified deployment | `dpl_6TkbwGKx7kE6Fk76NvipwXGF8vVN`, **READY**, production, triggered by Git |
| Deployment URL | [cardioinsight-o32hdwxnd-timotius3.vercel.app](https://cardioinsight-o32hdwxnd-timotius3.vercel.app) |
| Automatic updates | GitHub App connected; pushes to `main` trigger production deployment |
| Public access | Project Vercel login protection disabled; tests used no cookies, account session or bypass headers |
| Cost controls | No purchases, subscription upgrades, paid add-ons or paid resources activated |

The authenticated accounts were verified before changes: GitHub `TimotiusAriawan` (personal User), Vercel `timotiusariawan`, workspace `timotius3` on Hobby. The owner installed the Vercel GitHub App for this private repository. The original requested hostname `cardioinsight.vercel.app` was occupied and left untouched; the owner-approved alternative above is assigned to this project. Documentation-only commits after the verified application commit do not change the model or application code.

## Online verification

| Check | Result |
| --- | --- |
| Public API checks | **17 passed**, using synthetic inputs only |
| Production browser checks | **17 passed**, fresh Chromium context, no Vercel login |
| Actual Python/CatBoost runtime | Readiness reports `CatBoostClassifier`, 146 trees, model version `2.0.0-research.1`, threshold `0.525` and expected artifact SHA-256 |
| Frozen inference parity | Both synthetic profiles match original inference within `1e-12`: A `0.4983559660961463`, class 0; B `0.870626885573151`, class 1 |
| Mobile/responsive | No horizontal overflow at 320, 390, 768 and 1440 px; mobile menu and Escape/focus behavior passed |
| Validation | Wrong age units, reversed pressure, unknown category, strings, booleans and extra fields rejected with sanitized 422 responses |
| HTTP errors | Malformed JSON 422; oversized request 413; wrong method 405; unknown API route 404 |
| Failure/recovery UI | Injected 503 clears stale results; subsequent real inference succeeds after removing the injected failure |
| Browser runtime errors | **0** |
| First production model load | Health first reported `model_loaded=false`; first prediction succeeded in **5.015 seconds**, including network and lazy model load |
| Subsequent API requests | Synthetic B **0.813 seconds**, repeated A **0.687 seconds** in the same run |

The timings are observations from one sequence, not a guaranteed cold-start benchmark. Vercel may evict instances or route requests to different instances. Successful predictions always use the actual frozen model; only the browser's failure-UI check injects an error response. No final-test evaluation or retraining was performed for deployment.

Machine-readable evidence: [public API verification](online-api-verification.json), [production browser verification](online-browser-verification.json), and [synthetic reference inputs/outputs](synthetic-reference.json). Historical local browser results are retained separately in [local-browser-verification.json](local-browser-verification.json).

## Build and runtime compatibility

The final hosted Linux build passed with Node.js 22, Next.js **16.4.6**, Zod **4.6.7**, Python **3.12** and CatBoost **1.2.10**. Next.js build and TypeScript checks passed; the production npm audit reported **0 vulnerabilities** at verification time. Local API tests: **18 passed**, including real inference with optional plotting imports blocked; one FastAPI/Starlette test-client deprecation warning remains.

Two earlier Python bundles exceeded Vercel's standard 500 MB function limit: **623.66 MB**, then **511.68 MB**. The final bundle was **472.31 MB before Vercel optimization** and deployed successfully. The package omits unused plotting dependencies; a guarded build hook removes dependency test suites only inside Vercel's generated virtual environment (83 directories, 41,777,422 bytes). Runtime modules, native binaries, licences and fitted weights remain unchanged. The same hosted build ran actual frozen-model parity successfully before publishing. No paid larger function was enabled.

## Model identity, preservation and limitations

The repository and hosted runtime contain the unchanged **25,684-byte** artifact:

```text
00a0daf62b93c8d8c62fbe078750aa0d2f4f16af3bea54f2317739599eea04db
```

All six copied inference modules match frozen hashes. All 147 protected legacy workspace files, including the original application, plus 13 frozen research Python files and the original model were checked unchanged. Raw datasets, patient records, test-set rows, research caches, environments and secrets are excluded from the repository and deployment. Application code does not persist submitted profiles or log request bodies; hosting infrastructure may process HTTP metadata.

The saved held-out source-cohort accuracy remains **72.5448% on 14,001 records**, ROC-AUC **0.7926** and sensitivity **66.05%**. Online parity checks are functional tests, not new accuracy measurements. There is no external or prospective clinical validation; source gender/lifestyle meanings remain partly unverified. This is a synthetic-input personal learning demo, not a medical diagnosis or future-event prediction.

The publisher's official metadata checked on 2026-12-02 still lists the dataset licence as **Unknown**; derived-model redistribution/hosting rights remain unverified. Initial automatic approval review rejected model upload under the owner's original licence-verification prerequisite. The owner later explicitly withdrew that prerequisite and instructed deployment; renewed review approved the upload. The unchanged model was then committed, pushed and deployed. This records user authorization and does not assert publisher permission or a licence grant. The previous source-only/blocked status has been superseded.

## Future updates

Follow the [README](../README.md): run the relevant API tests, frontend build and browser checks; commit and push to `main`; inspect the automatic build in the Vercel dashboard; verify the public website, `/api/ready` and synthetic predictions. Run browser checks with `TEST_BASE_URL=https://cardioinsights.vercel.app`. Keep the frozen model and its dependencies intact. Revert a failed code change with a new commit or restore a prior verified deployment. CLI credentials and local Vercel session files stay outside Git.
