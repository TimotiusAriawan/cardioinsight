import { z } from "zod";

const code = (allowed: string[]) => z.string().refine((value) => allowed.includes(value), "Choose a source code.");
export const patientFormSchema = z.object({
  ageYears: z.number().finite().min(18).max(100),
  gender: code(["1", "2"]),
  height: z.number().finite().min(100).max(250),
  weight: z.number().finite().min(30).max(300),
  ap_hi: z.number().finite().min(50).max(300),
  ap_lo: z.number().finite().min(30).max(200),
  cholesterol: code(["1", "2", "3"]),
  gluc: code(["1", "2", "3"]),
  smoke: code(["0", "1"]), alco: code(["0", "1"]), active: code(["0", "1"]),
  demoConsent: z.boolean().refine((value) => value, "Confirm that these are synthetic demonstration inputs."),
}).refine((value) => value.ap_hi > value.ap_lo, {
  message: "Systolic pressure must exceed diastolic pressure.", path: ["ap_hi"],
});

export type PatientFormValues = z.infer<typeof patientFormSchema>;
export function toPatientRequest(value: PatientFormValues) {
  return {
    age: value.ageYears * 365.25, gender: Number(value.gender),
    height: value.height, weight: value.weight, ap_hi: value.ap_hi, ap_lo: value.ap_lo,
    cholesterol: Number(value.cholesterol), gluc: Number(value.gluc),
    smoke: Number(value.smoke), alco: Number(value.alco), active: Number(value.active),
  };
}

export const predictionSchema = z.object({
  model_version: z.literal("2.0.0-research.1"),
  target: z.literal("recorded_cardiovascular_disease"),
  cvd_probability: z.number().finite().min(0).max(1),
  cvd_present: z.union([z.literal(0), z.literal(1)]),
  classification_threshold: z.literal(0.525), warnings: z.array(z.string()),
}).strict().refine((p) => p.cvd_present === Number(p.cvd_probability >= p.classification_threshold));
export type Prediction = z.infer<typeof predictionSchema>;

// Hand-authored synthetic values, not a row from the training or test dataset.
export const demoValues: PatientFormValues = {
  ageYears: 50, gender: "1", height: 170, weight: 75,
  ap_hi: 130, ap_lo: 85, cholesterol: "1", gluc: "1",
  smoke: "0", alco: "0", active: "1", demoConsent: true,
};

