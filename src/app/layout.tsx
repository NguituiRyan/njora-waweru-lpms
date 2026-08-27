import type { Metadata } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "Njora Waweru & Associates — Advocates, Nairobi",
    template: "%s · Njora Waweru & Associates",
  },
  description:
    "A Nairobi law firm offering a full range of legal services to commercial and private clients — conveyancing, litigation, banking & finance, family law, procurement and tax.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
