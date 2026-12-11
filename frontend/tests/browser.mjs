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
const nextStep = page.locator("#next-step");
const probabilityFormat = new Intl.NumberFormat("id-ID", {
  style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2,
});
await mkdir("outputs", { recursive: true });
function pass(name, detail) { checks.push({ name, passed: true, ...(detail ? { detail } : {}) }); console.log(`PASS: ${name}`); }

try {
  // Fresh context has no Vercel cookies and no protection bypass headers.
  const response = await page.goto(baseURL);
  expect(response.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Kenali jantung lebih dekat.");
  pass("Unauthenticated website access");
  await page.getByRole("link", { name: "Mulai assessment", exact: true }).click();
  await expect(page).toHaveURL(/#predict$/);
  await expect(page.locator(".field-grid :is(input, select)")).toHaveCount(11);
  await nextStep.click();
  await expect(page.locator("#form-error")).toBeVisible();
  await expect(page.locator("#ageYears")).toBeFocused();
  pass("Required fields and same-page navigation");
  await page.getByRole("button", { name: "Muat profil contoh", exact: true }).click();
  await expect(page.locator("#ageYears")).toHaveValue("50");
  const gender = page.getByLabel("Jenis kelamin profil");
  await gender.selectOption({ label: "Cowok" });
  await expect(gender).toHaveValue("2");
  await gender.selectOption({ label: "Cewek" });
  await nextStep.click();
  await expect(page.locator("#step-title-1")).toBeFocused();
  await page.locator("#ap_hi").fill("80");
  await nextStep.click();
  await expect(page.locator("#form-error")).toContainText("lebih besar");
  await page.locator("#ap_hi").fill("130");
  pass("Pressure-order validation");
  await nextStep.click();
  for (const question of ["Apakah orang ini merokok?", "Apakah orang ini minum alkohol?"]) {
    const field = page.getByLabel(question);
    await field.selectOption({ label: "Ya" });
    await expect(field).toHaveValue("1");
    await field.selectOption({ label: "Tidak" });
  }
  await page.getByLabel("Apakah orang ini aktif secara fisik?").selectOption({ label: "Ya" });
  const submitted = page.waitForRequest((request) => request.url().endsWith("/api/predict") && request.method() === "POST");
  const firstStart = performance.now();
  await nextStep.click();
  const request = await submitted;
  expect(request.postDataJSON()).toEqual(reference.cases[0].input);
  await expect(page.locator("#results")).toBeVisible({ timeout: 70000 });
  const firstPredictionMs = performance.now() - firstStart;
  await expect(page.getByTestId("probability")).toHaveText(probabilityFormat.format(reference.cases[0].expected.cvd_probability));
  await expect(page.locator("#results-title")).toBeFocused();
  await expect(page.locator("#profile-tips")).toContainText("Pertahankan");
  await page.getByRole("link", { name: "Pahami hasil dan langkah berikutnya" }).click();
  await expect(page).toHaveURL(/#panduan$/);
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
  await page.getByRole("link", { name: "Meet PIP", exact: true }).click();
  await expect(page).toHaveURL(/#meet$/);
  await expect(page.locator("#pip-vinyl")).toBeVisible();
  await expect.poll(() => page.locator("#pip-vinyl").evaluate(canvas =>
    canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data.some(value => value !== 0)
  )).toBe(true);
  await page.locator("#toy-angle").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#toy-angle")).toHaveValue("45");
  pass("Mobile navigation and PIP turntable");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Ubah profil", exact: true }).click();
  await nextStep.click();
  await nextStep.click();
  // Inject only transport errors. Successful predictions above always hit the real API.
  await page.route("**/api/predict", (route) => route.fulfill({ status: 503, contentType: "application/json", body: '{"detail":"unavailable"}' }));
  await nextStep.click();
  await expect(page.getByRole("alert").filter({ hasText: "Model sementara tidak tersedia" })).toBeVisible();
  await expect(page.locator("#results")).toBeHidden();
  pass("503 error UI clears stale results");
  await page.unroute("**/api/predict");
  await page.getByLabel("Apakah orang ini merokok?").selectOption({ label: "Ya" });
  await nextStep.click();
  await expect(page.locator("#results")).toBeVisible({ timeout: 70000 });
  await expect(page.locator("#profile-tips")).toContainText("rencanakan berhenti");
  pass("Recovery uses real inference and updates suggestions");
  await page.getByRole("button", { name: "Mulai ulang", exact: true }).click();
  await expect(page.locator("#ageYears")).toHaveValue("");
  await expect(page.locator("#gender")).toHaveValue("");
  await expect(page.locator("#results")).toBeHidden();
  pass("Clear resets all demonstration state");
  expect(errors).toEqual([]);
  pass("No browser runtime errors");
  await writeFile("outputs/browser-results.json", JSON.stringify({ baseURL, testedAt: new Date().toISOString(), checks, identity, errors }, null, 2));
} finally { await browser.close(); }
