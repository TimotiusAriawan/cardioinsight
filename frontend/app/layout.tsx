import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CardioInsight — Kenali jantung lebih dekat",
  description: "Jelajahi profil kardiovaskular sintetis bersama PIP dan model CatBoost di CardioInsight.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f8e6c8" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}

