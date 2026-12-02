import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CardioInsight V2 — CVD Research Demo",
  description: "A personal machine learning learning project using a frozen CatBoost model. Synthetic demonstrations only; not a medical diagnosis.",
  icons: { icon: "/favicon.svg" },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

