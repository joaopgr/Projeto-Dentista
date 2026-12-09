import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import { BRAND } from "@/lib/branding";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });
const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
});

export const metadata: Metadata = {
  title: `${BRAND.name} — ${BRAND.dentist}`,
  description: BRAND.description,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.className} ${newsreader.variable}`}>{children}</body>
    </html>
  );
}
