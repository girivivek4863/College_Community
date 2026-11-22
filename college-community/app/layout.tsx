import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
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
  title: "GEHU Community — Notes, PYQs, Timetable & Campus Hub",
  description:
    "Unofficial student community platform for GEHU Bhimtal. Access subject-wise PYQs, notes, daily class timetable, clubs, and campus updates.",
  keywords: [
    "GEHU",
    "GEHU Bhimtal",
    "GEHU PYQs",
    "GEHU Notes",
    "Graphic Era Hill University Community",
    "gehu pyq",
    "gehu timetable",
  ],
  verification: {
    google: "br0dXP86tTPdu4X64CsLbbTA7bSDwxGRppcNaFwGUs",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      >
        <body className="min-h-full flex flex-col">{children}</body>
      </html>
    </ClerkProvider>
  );
}
