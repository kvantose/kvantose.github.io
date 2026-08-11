import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sudoku — тихая логика",
  description: "Удобное судоку, которое создаёт уникальные головоломки прямо в браузере.",
  applicationName: "Sudoku",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
