import { predictionSchema, type Prediction, type toPatientRequest } from "./patient-schema";

export async function generatePrediction(patient: ReturnType<typeof toPatientRequest>): Promise<Prediction> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 65000);
  try {
    const response = await fetch("/api/predict", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patient), signal: controller.signal, cache: "no-store",
    });
    if (response.status === 422) throw new Error("Check the input values and pressure ordering, then try again.");
    if (response.status === 429) throw new Error("The demo is busy. Please wait a moment and retry.");
    if (!response.ok) throw new Error("The research model is temporarily unavailable. Please retry shortly.");
    const result = predictionSchema.safeParse(await response.json());
    if (!result.success) throw new Error("The API returned an incompatible prediction response.");
    return result.data;
  } catch (error) {
    if (controller.signal.aborted) throw new Error("The model took too long to respond. A cold start can take longer; please retry shortly.");
    if (error instanceof TypeError) throw new Error("Could not reach the prediction API. Check your connection and try again.");
    throw error;
  } finally { clearTimeout(timeout); }
}
