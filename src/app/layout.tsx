import type { Metadata } from "next";
import { Michroma, Manrope } from "next/font/google";
import "./globals.css";

// Wide geometric display face for titles, numbers and labels
const display = Michroma({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

const sans = Manrope({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Vellmor · Ossature skeleton chronograph",
  description: "A fictional luxury watch site built with Next.js and GSAP: scroll to take the watch apart.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
