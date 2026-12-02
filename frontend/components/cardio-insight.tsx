"use client";

import { useEffect, useRef, useState } from "react";
import { FormProvider, useForm, useFormContext } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Activity, CheckCircle2, CircleAlert, Heart, HeartPulse, Info, Leaf, LoaderCircle, Menu, RotateCcw, ShieldCheck, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { demoValues, patientFormSchema, toPatientRequest, type PatientFormValues, type Prediction } from "@/lib/patient-schema";
import { generatePrediction } from "@/lib/prediction-api";

function scrollToSection(id: string) {
  const section = document.getElementById(id);
  section?.querySelector<HTMLElement>("[data-section-heading]")?.focus({ preventScroll: true });
  section?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
}

function Brand() {
  return <span className="brand"><span className="brand-mark"><HeartPulse size={22} /></span><span>Cardio<span className="brand-light">Insight</span><span className="brand-period">.</span></span></span>;
}

type FieldName = Exclude<keyof PatientFormValues, "demoConsent">;
type FieldProps = { name: FieldName; label: string; unit?: string; hint?: string; min?: number; max?: number; step?: string; options?: { value: string; label: string }[] };
const binary = [{ value: "0", label: "Source code 0" }, { value: "1", label: "Source code 1" }];
const levels = [{ value: "1", label: "1 — Normal" }, { value: "2", label: "2 — Above normal" }, { value: "3", label: "3 — Well above normal" }];
const emptyValues = { ageYears: undefined, height: undefined, weight: undefined, ap_hi: undefined, ap_lo: undefined, gender: "", cholesterol: "", gluc: "", smoke: "", alco: "", active: "", demoConsent: false };

function HealthField({ name, label, unit, hint, min, max, step = "any", options }: FieldProps) {
  const { register, formState: { errors } } = useFormContext<PatientFormValues>();
  const error = errors[name];
  const help = error ? `${name}-error` : hint ? `${name}-hint` : undefined;
  return <div className="health-field" data-field={name}>
    <label htmlFor={name}>{label}{unit && <span className="field-label-unit">{unit}</span>}</label>
    {options ? <NativeSelect id={name} aria-required="true" aria-invalid={!!error} aria-describedby={help} {...register(name)}>
      <NativeSelectOption value="">Choose a source code</NativeSelectOption>
      {options.map((option) => <NativeSelectOption key={option.value} value={option.value}>{option.label}</NativeSelectOption>)}
    </NativeSelect> : <Input id={name} type="number" inputMode="decimal" min={min} max={max} step={step} autoComplete="off" aria-required="true" aria-invalid={!!error} aria-describedby={help} {...register(name, { valueAsNumber: true })} />}
    {error ? <p className="field-error" id={`${name}-error`} role="alert">{error.message}</p> : hint ? <p className="field-hint" id={`${name}-hint`}>{hint}</p> : null}
  </div>;
}

function FormSection({ id, icon: Icon, title, description, children }: { id: string; icon: typeof Heart; title: string; description: string; children: React.ReactNode }) {
  return <section className="form-section" aria-labelledby={id}>
    <div className="form-section-heading"><span className="form-section-icon"><Icon size={22} /></span><div><h3 id={id}>{title}</h3><p>{description}</p></div></div>
    <div className="field-grid">{children}</div>
  </section>;
}

export function CardioInsight() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const methods = useForm<PatientFormValues>({ resolver: zodResolver(patientFormSchema), mode: "onTouched", defaultValues: emptyValues });
  const { handleSubmit, reset, watch, register, formState: { errors, isSubmitting } } = methods;
  const values = watch();
  const filled = Object.entries(values).filter(([key, value]) => key !== "demoConsent" && value !== "" && value !== undefined && !(typeof value === "number" && Number.isNaN(value))).length;

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 32);
    onScroll(); addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { if (prediction) requestAnimationFrame(() => scrollToSection("results")); }, [prediction]);
  useEffect(() => { if (requestError) errorRef.current?.focus(); }, [requestError]);
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setMobileOpen(false); document.getElementById("menu-toggle")?.focus(); } };
    addEventListener("keydown", onKey); return () => removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  async function onSubmit(value: PatientFormValues) {
    setRequestError(null); setPrediction(null);
    try { setPrediction(await generatePrediction(toPatientRequest(value))); }
    catch (error) { setRequestError(error instanceof Error ? error.message : "The prediction could not be completed."); }
  }
  function clearForm() { reset(emptyValues); formRef.current?.reset(); setPrediction(null); setRequestError(null); scrollToSection("predict"); }

  return <>
    <a href="#predict" className="skip-link">Skip to demonstration form</a>
    <header className={`site-header ${scrolled ? "header-scrolled" : ""}`}>
      <div className="nav-inner"><a href="#home" className="brand-link" aria-label="CardioInsight home"><Brand /></a>
        <nav aria-label="Main navigation" className={`navigation ${mobileOpen ? "navigation-open" : ""}`} id="main-navigation">
          {[{ id: "home", label: "Home" }, { id: "predict", label: "Try the model" }, { id: "about", label: "About" }].map(({ id, label }) => <a key={id} href={`#${id}`} onClick={() => setMobileOpen(false)}>{label}</a>)}
        </nav>
        <span className="nav-note">V2 · Personal learning project</span>
        <button id="menu-toggle" className="menu-toggle" aria-controls="main-navigation" aria-expanded={mobileOpen} aria-label={mobileOpen ? "Close navigation" : "Open navigation"} onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X /> : <Menu />}</button>
      </div>
    </header>
    <main>
      <section className="hero" id="home" aria-labelledby="hero-heading">
        <div className="hero-grain" aria-hidden="true" />
        <svg className="heart-contours contour-right" viewBox="0 0 500 500" fill="none" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <path key={i} d="M250 410C220 382 77 280 70 185C64 102 167 57 226 119L250 146L274 119C333 57 436 102 430 185C423 280 280 382 250 410Z" stroke="#c8b4ed" strokeWidth="1" transform={`translate(${250 * (1 - (1 + i * .09))} ${250 * (1 - (1 + i * .09))}) scale(${1 + i * .09})`} />)}</svg>
        <div className="hero-content">
          <div className="hero-eyebrow"><span><Heart size={15} /></span> MACHINE LEARNING, MADE TANGIBLE.</div>
          <h1 id="hero-heading">Explore a CVD<br /><span>Research Model.</span></h1>
          <p className="hero-description">See how a trained model responds to<br className="desktop-break" /> a synthetic cardiovascular profile.</p>
          <Button className="hero-cta" onClick={() => scrollToSection("predict")}>Try the learning demo</Button>
          <p className="hero-cta-note">Recorded CVD classification · Not a medical diagnosis</p>
        </div>
        <div className="hero-bottom"><div className="hero-indicators"><p>ONE MODEL.<br /><span>A CLEARER EXPERIMENT.</span></p><div><HeartPulse /><span>CatBoost classifier</span></div><div><Activity /><span>11 source inputs</span></div><div><ShieldCheck /><span>Synthetic demos only</span></div></div></div>
      </section>

      <section className="predict-section" id="predict" aria-labelledby="predict-heading"><div className="content-container">
        <div className="section-eyebrow">TRY A SYNTHETIC PROFILE</div>
        <div className="section-intro"><div><h2 id="predict-heading" data-section-heading tabIndex={-1}>Explore the<br />model response<span>.</span></h2><p>Use invented values to learn how the model works.<br />Please do not enter real patient information.</p></div><div className="profile-note"><span className="note-icon"><ShieldCheck /></span><h3>A learning tool.<br />A research result.</h3><p>72.54% accuracy on 14,001 held-out source records.<br />External clinical performance is unknown.</p></div></div>
        <FormProvider {...methods}>
          <form ref={formRef} className="patient-form" onSubmit={handleSubmit(onSubmit)} noValidate aria-busy={isSubmitting} onChange={() => { setPrediction(null); setRequestError(null); }}>
            <div className="form-topbar"><span>Synthetic demonstration <span className="form-required">All fields required</span></span><span className="completion-count">{filled} / 11 complete</span></div>
            <div className="form-progress" aria-hidden="true"><span style={{ width: `${filled / 11 * 100}%` }} /></div>
            <fieldset disabled={isSubmitting} className="form-fields"><legend className="sr-only">Synthetic model inputs</legend>
              <div className="demo-toolbar"><Button type="button" variant="outline" className="secondary-button" onClick={() => { reset(demoValues); setPrediction(null); setRequestError(null); }}>Load synthetic example</Button><span>Invented values, never a saved patient record.</span></div>
              <FormSection id="personal-fields" icon={UserRound} title="Profile measurements" description="Age is entered in years and converted to days for the model.">
                <HealthField name="ageYears" label="Age" unit="years" min={18} max={100} hint="Model screening bounds: 18–100 years. Source ages were approximately 29–65." />
                <HealthField name="gender" label="Gender source code" options={[{ value: "1", label: "Source code 1" }, { value: "2", label: "Source code 2" }]} hint="The source's sex names have not been verified. Use a code only for this synthetic demo." />
                <HealthField name="height" label="Height" unit="cm" min={100} max={250} />
                <HealthField name="weight" label="Weight" unit="kg" min={30} max={300} />
              </FormSection>
              <FormSection id="clinical-fields" icon={HeartPulse} title="Pressure and laboratory categories" description="These are model inputs, not values estimated by the model.">
                <HealthField name="ap_hi" label="Systolic pressure" unit="mmHg" min={50} max={300} hint="Must be greater than diastolic pressure." />
                <HealthField name="ap_lo" label="Diastolic pressure" unit="mmHg" min={30} max={200} />
                <HealthField name="cholesterol" label="Cholesterol category" options={levels} />
                <HealthField name="gluc" label="Glucose category" options={levels} />
              </FormSection>
              <FormSection id="lifestyle-fields" icon={Leaf} title="Lifestyle source codes" description="The original binary codes are preserved; dose and time windows are undocumented.">
                <HealthField name="smoke" label="Smoking source code" options={binary} />
                <HealthField name="alco" label="Alcohol source code" options={binary} />
                <HealthField name="active" label="Physical activity source code" options={binary} />
              </FormSection>
              <div className="consent-area"><label className="demo-consent"><input type="checkbox" {...register("demoConsent")} aria-invalid={!!errors.demoConsent} aria-describedby={errors.demoConsent ? "consent-error" : undefined} /><span>I am using synthetic values for learning. I understand this is not a diagnosis or future heart attack prediction.</span></label>{errors.demoConsent && <p id="consent-error" className="field-error" role="alert">{errors.demoConsent.message}</p>}</div>
            </fieldset>
            <div className="form-submit-area">
              {Object.keys(errors).length > 0 && <p className="validation-summary" role="status"><CircleAlert size={18} />Complete or correct the highlighted fields.</p>}
              {requestError && <div className="request-error" role="alert" ref={errorRef} tabIndex={-1}><CircleAlert /><div><strong>Prediction unavailable</strong><p>{requestError}</p></div></div>}
              <div className="submit-row"><p>Inputs are sent to the API for this request.<br />The app does not save them.</p><Button type="submit" className="generate-button" disabled={isSubmitting}>{isSubmitting ? <><LoaderCircle className="loading-spinner" size={18} />Running the model…</> : "Generate CVD prediction"}</Button></div>
              <p className="research-disclaimer">Research demo only. Not for diagnosis, treatment, screening decisions, or emergencies. The source label records CVD presence; it does not predict a future event.</p>
            </div>
          </form>
        </FormProvider>

        {prediction && <section id="results" className="results-section" aria-labelledby="results-heading" aria-live="polite">
          <div className="section-eyebrow">MODEL RESPONSE</div>
          <div className="results-heading-row"><div><h2 id="results-heading" data-section-heading tabIndex={-1}>A result to explore.</h2><p>For this synthetic profile and the source dataset's label.</p></div><span className="success-label"><CheckCircle2 size={18} /> Prediction complete</span></div>
          <div className="results-grid cvd-results">
            <article className="result-card"><div className="result-topline"><HeartPulse /></div><h3>Recorded CVD probability</h3><p className="result-value" data-testid="probability">{(prediction.cvd_probability * 100).toFixed(2)}<span>%</span></p><p className="result-unit">Source-label probability, not a validated medical risk</p><div className="result-foot">CatBoost · Frozen model V2</div></article>
            <article className="result-card risk-card"><div className="result-topline"><Activity /></div><h3>Model classification</h3><p className="result-value" data-testid="class">Class {prediction.cvd_present}</p><p className="result-unit">{prediction.cvd_present ? "Recorded CVD present" : "Recorded CVD absent"}</p><div className="result-foot">Decision threshold: {(prediction.classification_threshold * 100).toFixed(1)}%</div></article>
          </div>
          <div className="result-context"><Info size={22} /><div><p>This result describes a statistical model's output. Its test accuracy was 72.54%, sensitivity 66.05%, and ROC-AUC 0.7926 within the source dataset. These figures do not establish performance for a real person or another population.</p>{prediction.warnings.length > 0 && <ul>{prediction.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>}</div></div>
          <div className="results-actions"><Button variant="outline" className="secondary-button" onClick={() => scrollToSection("predict")}>Edit synthetic inputs</Button><Button className="primary-button" onClick={clearForm}><RotateCcw size={18} />Clear demonstration</Button></div>
        </section>}

        <section id="about" className="about-section" aria-labelledby="about-heading"><div><div className="section-eyebrow">ABOUT THIS EXPERIMENT</div><h2 id="about-heading" data-section-heading tabIndex={-1}>Understand the model.<br />Respect its limits.</h2></div><div className="about-copy"><p>CardioInsight V2 is a personal learning project. Its CatBoost classifier was trained on the Cardiovascular Disease dataset published by Svetlana Ulianova. It estimates that dataset's recorded CVD label using 11 inputs.</p><p>The model has 146 trees and was evaluated on a held-out set of 14,001 source records. It has no external or prospective clinical validation. Source category meanings and cohort details are incomplete.</p><p className="about-fineprint">Source licence: unverified (publisher metadata: “Unknown”). No raw dataset or patient records are included in this application. Submitted inputs are not stored by this app; hosting infrastructure may process request metadata.</p><a className="text-link" href="https://www.kaggle.com/datasets/sulianova/cardiovascular-disease-dataset" target="_blank" rel="noreferrer">View the original dataset description</a></div></section>
      </div></section>
    </main>
    <footer className="site-footer"><div className="footer-inner"><a href="#home" aria-label="CardioInsight home"><Brand /></a><p>Personal research and learning · Not a medical device</p><a href="#about">Model limitations</a></div></footer>
  </>;
}
