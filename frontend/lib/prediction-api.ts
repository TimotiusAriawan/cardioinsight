import { predictionSchema, type Prediction, type toPatientRequest } from "./patient-schema";

export async function generatePrediction(patient: ReturnType<typeof toPatientRequest>): Promise<Prediction> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 65000);
  try {
    const response = await fetch("/api/predict", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patient), signal: controller.signal, cache: "no-store",
    });
    if (response.status === 422) throw new Error("Periksa nilai profil dan urutan tekanan darah, lalu coba lagi.");
    if (response.status === 429) throw new Error("Demo sedang sibuk. Tunggu sebentar lalu coba lagi.");
    if (!response.ok) throw new Error("Model sementara tidak tersedia. Coba lagi sebentar lagi.");
    const result = predictionSchema.safeParse(await response.json());
    if (!result.success) throw new Error("Respons prediksi tidak dapat dibaca. Coba lagi.");
    return result.data;
  } catch (error) {
    if (controller.signal.aborted) throw new Error("Waktu tunggu prediksi habis. Coba lagi sebentar lagi.");
    if (error instanceof TypeError) throw new Error("API prediksi tidak dapat dijangkau. Periksa koneksi lalu coba lagi.");
    throw error;
  } finally { clearTimeout(timeout); }
}
