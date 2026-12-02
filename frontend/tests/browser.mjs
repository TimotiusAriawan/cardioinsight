import { chromium, expect } from "@playwright/test";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";

const baseURL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const reference = JSON.parse(await readFile(new URL("../../docs/synthetic-reference.json", import.meta.url), "utf8"));
let executablePath;
for (const candidate of [process.env.BROWSER_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].filter(Boolean)) {
  try { await access(candidate); executablePath = candidate; break; } catch {}
}
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const checks = [];
await mkdir("outputs", { recursive: true });
function pass(name, detail) { checks.push({ name, passed: true, ...(detail ? { detail } : {}) }); console.log(`PASS: ${name}`); }

try {
  // Fresh context has no Vercel cookies and no protection bypass headers.
  const response = await page.goto(baseURL);
  expect(response.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Research Model.");
  pass("Unauthenticated website access");
  await page.getByRole("button", { name: "Try the learning demo", exact: true }).click();
  await expect(page.locator("#predict-heading")).toBeFocused();
  await expect(page.locator("[data-field]")).toHaveCount(11);
  await page.getByRole("button", { name: "Generate CVD prediction", exact: true }).click();
  await expect(page.locator("#ageYears-error")).toBeVisible();
  pass("Required fields and same-page navigation");
  await page.getByRole("button", { name: "Load synthetic example", exact: true }).click();
  await expect(page.locator(".completion-count")).toContainText("11 / 11");
  await page.locator("#ap_hi").fill("80");
  await page.getByRole("button", { name: "Generate CVD prediction", exact: true }).click();
  await expect(page.locator("#ap_hi-error")).toContainText("exceed");
  await page.locator("#ap_hi").fill("130");
  pass("Pressure-order validation");
  const submitted = page.waitForRequest((request) => request.url().endsWith("/api/predict") && request.method() === "POST");
  const firstStart = performance.now();
  await page.getByRole("button", { name: "Generate CVD prediction", exact: true }).click();
  const request = await submitted;
  expect(request.postDataJSON()).toEqual(reference.cases[0].input);
  await expect(page.locator("#results")).toBeVisible({ timeout: 70000 });
  const firstPredictionMs = performance.now() - firstStart;
  await expect(page.getByTestId("probability")).toHaveText(`${(reference.cases[0].expected.cvd_probability * 100).toFixed(2)}%`);
  await expect(page.getByTestId("class")).toHaveText(`Class ${reference.cases[0].expected.cvd_present}`);
  await expect(page.locator("#results-heading")).toBeFocused();
  pass("Actual CatBoost result and years-to-days request conversion", { firstBrowserPredictionMs: firstPredictionMs });

  const ready = await context.request.get(`${baseURL}/api/ready`);
  expect(ready.status()).toBe(200);
  const identity = await ready.json();
  expect(identity.classifier).toBe("CatBoostClassifier");
  expect(identity.model_sha256).toBe(reference.artifact_sha256);
  pass("Python readiness and frozen model identity");
  for (const testCase of reference.cases) {
    const started = performance.now();
    const result = await context.request.post(`${baseURL}/api/predict`, { data: testCase.input });
    expect(result.status()).toBe(200);
    const prediction = await result.json();
    expect(Math.abs(prediction.cvd_probability - testCase.expected.cvd_probability)).toBeLessThanOrEqual(1e-12);
    expect(prediction.cvd_present).toBe(testCase.expected.cvd_present);
    pass(`Synthetic API parity: ${testCase.name}`, { milliseconds: performance.now() - started });
  }
  const invalid = await context.request.post(`${baseURL}/api/predict`, { data: { ...reference.cases[0].input, age: 50 } });
  expect(invalid.status()).toBe(422);
  expect((await invalid.json()).issues).toBeDefined();
  pass("API rejects age submitted in years");

  await page.screenshot({ path: "outputs/desktop-results.png", fullPage: true });
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    pass(`No horizontal overflow at ${width}px`);
  }
  await page.screenshot({ path: "outputs/mobile-results.png", fullPage: true });
  await page.getByRole("button", { name: "Open navigation", exact: true }).click();
  await expect(page.getByRole("navigation")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#menu-toggle")).toBeFocused();
  pass("Mobile menu and keyboard dismissal");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Edit synthetic inputs", exact: true }).click();
  // Inject only transport errors. Successful predictions above always hit the real API.
  await page.route("**/api/predict", (route) => route.fulfill({ status: 503, contentType: "application/json", body: '{"detail":"unavailable"}' }));
  await page.getByRole("button", { name: "Generate CVD prediction", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Prediction unavailable" })).toBeVisible();
  expect(await page.locator("#results").count()).toBe(0);
  pass("503 error UI clears stale results");
  await page.unroute("**/api/predict");
  await page.getByRole("button", { name: "Generate CVD prediction", exact: true }).click();
  await expect(page.locator("#results")).toBeVisible({ timeout: 70000 });
  pass("Recovery after transient API error uses real inference");
  await page.getByRole("button", { name: "Clear demonstration", exact: true }).click();
  await expect(page.locator("#ageYears")).toHaveValue("");
  await expect(page.locator("#gender")).toHaveValue("");
  await expect(page.locator("#results")).toHaveCount(0);
  pass("Clear resets all demonstration state");
  expect(errors).toEqual([]);
  pass("No browser runtime errors");
  await writeFile("outputs/browser-results.json", JSON.stringify({ baseURL, testedAt: new Date().toISOString(), checks, identity, errors }, null, 2));
} finally { await browser.close(); }
