import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fokusplus — Diqqət, impuls və zamanlama proqramı",
  description:
    "Fokusplus: 25 seanslıq diqqət, hiperaktivlik, impulsivlik, zamanlama, hafizə və qavrama inkişafı proqramı.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="az">
      <body className="min-h-screen text-ink antialiased">{children}</body>
    </html>
  );
}
