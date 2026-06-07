import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Finance AI Systems Lab | Jakob Rich",
  description:
    "Portfolio demos for finance AI model-risk scoring, hallucination control, ML leakage review, hedging stress tests, and controlled-corpus RAG.",
  applicationName: "Finance AI Systems Lab",
  authors: [{ name: "Jakob Rich" }],
  creator: "Jakob Rich",
  keywords: [
    "finance AI",
    "model risk",
    "RAG",
    "hallucination detection",
    "ML validation",
    "hedging simulator",
    "TypeScript",
    "Next.js",
  ],
  openGraph: {
    title: "Finance AI Systems Lab",
    description:
      "Five interactive finance AI demos built with deterministic scoring, review gates, audit trails, and structured JSON outputs.",
    siteName: "Finance AI Systems Lab",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Finance AI Systems Lab",
    description:
      "Interactive finance AI portfolio demos for model risk, RAG, validation, hallucination control, and hedging.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
