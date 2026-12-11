import { demoValues, patientFormSchema, toPatientRequest } from "../lib/patient-schema";
import { generatePrediction } from "../lib/prediction-api";

const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const motionSwitch = document.querySelector("#motion-switch");
let manuallyPaused = false;

function updateMotion() {
  const off = manuallyPaused || motionPreference.matches;
  document.documentElement.classList.toggle("motion-off", off);
  motionSwitch.setAttribute("aria-pressed", String(off));
  motionSwitch.disabled = motionPreference.matches;
  motionSwitch.textContent = off ? "Aktifkan animasi" : "Jeda animasi";
}

motionSwitch.addEventListener("click", () => {
  manuallyPaused = !manuallyPaused;
  updateMotion();
});
motionPreference.addEventListener("change", updateMotion);
updateMotion();

const genderOptions = [["2", "Cowok"], ["1", "Cewek"]];
const labLevels = [["1", "Normal"], ["2", "Di atas normal"], ["3", "Jauh di atas normal"]];
const yesNo = [["1", "Ya"], ["0", "Tidak"]];
const steps = [
  { title: "Pengukuran profil", fields: [
    { name: "ageYears", label: "Usia", unit: "tahun", min: 18, max: 100 },
    { name: "gender", label: "Jenis kelamin profil", options: genderOptions },
    { name: "height", label: "Tinggi badan", unit: "cm", min: 100, max: 250 },
    { name: "weight", label: "Berat badan", unit: "kg", min: 30, max: 300 }
  ] },
  { title: "Tekanan darah dan kategori lab", fields: [
    { name: "ap_hi", label: "Tekanan sistolik", unit: "mmHg", min: 50, max: 300 },
    { name: "ap_lo", label: "Tekanan diastolik", unit: "mmHg", min: 30, max: 200 },
    { name: "cholesterol", label: "Bagaimana kadar kolesterol?", options: labLevels },
    { name: "gluc", label: "Bagaimana kadar gula darah?", options: labLevels }
  ] },
  { title: "Kebiasaan dalam contoh", fields: [
    { name: "smoke", label: "Apakah orang ini merokok?", options: yesNo },
    { name: "alco", label: "Apakah orang ini minum alkohol?", options: yesNo },
    { name: "active", label: "Apakah orang ini aktif secara fisik?", options: yesNo }
  ] }
];

const form = document.querySelector("#assessment-form");
const formBody = document.querySelector("#assessment-steps");
const formError = document.querySelector("#form-error");
const previous = document.querySelector("#back-step");
const next = document.querySelector("#next-step");
const exampleStatus = document.querySelector("#example-status");
const exampleButton = document.querySelector("#load-example");
const lab = document.querySelector("#lab");
const results = document.querySelector("#results");
const progress = document.querySelector("#form-progress");
const progressText = document.querySelector("#form-progress-text");
const numberFormat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });
const probabilityFormat = new Intl.NumberFormat("id-ID", {
  style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2,
});
let activeStep = 0;

function renderField(field) {
  const id = field.name;
  const label = field.label + (field.unit ? " (" + field.unit + ")" : "");
  const start = '<label class="field" for="' + id + '"><span>' + label + "</span>";
  if (field.options) {
    const options = field.options.map(([value, text]) => '<option value="' + value + '">' + text + "</option>").join("");
    return start + '<select name="' + id + '" id="' + id + '" required><option value="">Pilih jawaban</option>' + options + "</select></label>";
  }
  return start + '<input type="number" name="' + id + '" id="' + id + '" min="' + field.min + '" max="' + field.max +
    '" step="any" inputmode="decimal" required></label>';
}

formBody.innerHTML = steps.map((step, index) => {
  return '<section class="form-step" aria-labelledby="step-title-' + index + '" hidden><h3 tabindex="-1" id="step-title-' +
    index + '">' + step.title + '</h3><div class="field-grid">' + step.fields.map(renderField).join("") + "</div>" + "</section>";
}).join("");

const panels = [...formBody.querySelectorAll(".form-step")];
const allFields = steps.flatMap(step => step.fields);

function clearError() {
  formError.hidden = true;
  form.querySelectorAll("[aria-invalid]").forEach(control => control.removeAttribute("aria-invalid"));
}

function showStep(index, focus = true) {
  const destination = panels[index];
  destination.classList.toggle("step-back", index < activeStep);
  activeStep = index;
  panels.forEach(panel => { panel.hidden = panel !== destination; });
  progress.value = index + 1;
  progressText.textContent = "Tahap " + (index + 1) + " dari " + steps.length;
  previous.hidden = index === 0;
  next.textContent = index === steps.length - 1 ? "Lihat prediksi" : "Lanjut";
  clearError();
  if (focus) destination.querySelector("h3").focus();
}

function showAssessmentView(view) {
  [form, lab, results].forEach(item => { item.hidden = item !== view; });
  if (view !== form) view.querySelector("h3").focus();
}

function showValidation(control, message) {
  formError.textContent = message;
  formError.hidden = false;
  control.setAttribute("aria-invalid", "true");
  control.focus();
}

function validateStep(index) {
  const control = [...panels[index].querySelectorAll("input, select")].find(input => !input.validity.valid);
  if (control) {
    const message = control.validity.valueMissing ? "Lengkapi setiap kolom pada tahap ini."
      : "Gunakan angka antara " + control.min + " dan " + control.max + ".";
    return [control, message];
  }
  const systolic = form.elements.ap_hi;
  const diastolic = form.elements.ap_lo;
  if (index === 1 && systolic.valueAsNumber <= diastolic.valueAsNumber) {
    return [systolic, "Isikan tekanan sistolik lebih besar daripada tekanan diastolik."];
  }
  return null;
}

function renderResults(prediction, patient) {
  const { cvd_probability: score, classification_threshold: threshold } = prediction;
  const position = score >= threshold ? "mencapai atau melewati" : "di bawah";
  document.querySelector("#score-context").textContent = `Skor ini ${position} ambang model (${numberFormat.format(threshold * 100)}%).`;
  results.querySelector('[data-testid="probability"]').textContent = probabilityFormat.format(score);

  const tips = [];
  if (patient.smoke) tips.push("Kamu memilih merokok. Mulai rencanakan berhenti dan cari dukungan jika perlu.");
  if (patient.cholesterol > 1 || patient.gluc > 1) {
    tips.push("Kamu memilih hasil lab di atas normal. Bawa hasil pemeriksaan saat berkonsultasi dengan tenaga kesehatan.");
  }
  if (patient.alco) tips.push("Kamu memilih minum alkohol. Mengurangi konsumsi adalah salah satu langkah untuk menjaga kesehatan jantung.");
  if (!patient.active) tips.push("Kamu memilih kurang aktif. Coba mulai dengan aktivitas ringan seperti berjalan kaki sesuai kemampuan.");
  if (!tips.length) tips.push("Pertahankan kebiasaan aktif dan tidak merokok yang kamu pilih.");
  document.querySelector("#profile-tips").replaceChildren(...tips.slice(0, 2).map(tip => {
    const item = document.createElement("li");
    item.textContent = tip;
    return item;
  }));
  showAssessmentView(results);
}

async function runLab(patient) {
  exampleButton.disabled = true;
  showAssessmentView(lab);
  try {
    renderResults(await generatePrediction(patient), patient);
  } catch (error) {
    showAssessmentView(form);
    showStep(steps.length - 1);
    formError.textContent = error instanceof Error ? error.message : "Prediksi belum tersedia. Coba lagi.";
    formError.hidden = false;
  } finally {
    exampleButton.disabled = false;
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  if (form.hidden) return;
  const issue = validateStep(activeStep);
  if (issue) {
    showValidation(...issue);
    return;
  }
  if (activeStep < steps.length - 1) {
    showStep(activeStep + 1);
    return;
  }
  const invalid = steps.findIndex((_, index) => validateStep(index));
  if (invalid >= 0) {
    showStep(invalid, false);
    showValidation(...validateStep(invalid));
    return;
  }
  const values = Object.fromEntries(allFields.map(field => {
    const control = form.elements[field.name];
    return [field.name, field.options ? control.value : control.valueAsNumber];
  }));
  const validated = patientFormSchema.safeParse(values);
  if (!validated.success) {
    formError.textContent = "Periksa kembali nilai profil sebelum meminta prediksi.";
    formError.hidden = false;
    return;
  }
  void runLab(toPatientRequest(validated.data));
});

previous.addEventListener("click", () => showStep(activeStep - 1));
form.addEventListener("input", clearError);
exampleButton.addEventListener("click", () => {
  if (!lab.hidden) return;
  allFields.forEach(field => { form.elements[field.name].value = String(demoValues[field.name]); });
  showAssessmentView(form);
  showStep(0);
  exampleStatus.textContent = "Profil contoh dimuat.";
});
document.querySelector("#edit-profile").addEventListener("click", () => {
  showAssessmentView(form);
  showStep(0);
});
document.querySelector("#reset-profile").addEventListener("click", () => {
  form.reset();
  exampleStatus.textContent = "";
  showAssessmentView(form);
  showStep(0);
});
showStep(0, false);
next.disabled = false;
exampleButton.disabled = false;

function animateCounter(element) {
  if (document.documentElement.classList.contains("motion-off")) return;
  const target = Number(element.dataset.value);
  const precision = target % 1 === 0 ? 1 : 100;
  const start = performance.now();

  function update(now) {
    const off = document.documentElement.classList.contains("motion-off");
    const progress = off ? 1 : Math.min(1, (now - start) / 800);
    const value = target * (1 - (1 - progress) ** 3);
    element.textContent = numberFormat.format(Math.round(value * precision) / precision);
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

const slides = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add("is-visible");
    const metric = entry.target.querySelector(".metric-value");
    if (metric) animateCounter(metric);
    slides.unobserve(entry.target);
  }
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(element => slides.observe(element));

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener("click", () => {
    if (document.documentElement.classList.contains("motion-off")) return;
    const section = document.querySelector(link.hash);
    section.animate([{ opacity: 0.75 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
  });
});
