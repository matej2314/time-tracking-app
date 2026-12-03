import localFont from "next/font/local";
import type { Viewport } from "next";
import type { ReactNode } from "react";
import { ThemeScript } from "@/components/theme-script";
import { cn } from "@/lib/utils";
import "./globals.css";

const sora = localFont({
  src: "../../public/fonts/sora/Sora-VariableFont_wght.ttf",
  weight: "100 800",
  display: "swap",
  variable: "--font-display",
});

const sourceSans = localFont({
  src: [
    {
      path: "../../public/fonts/source-sans-3/SourceSans3-VariableFont_wght.ttf",
      weight: "200 900",
      style: "normal",
    },
    {
      path: "../../public/fonts/source-sans-3/SourceSans3-Italic-VariableFont_wght.ttf",
      weight: "200 900",
      style: "italic",
    },
  ],
  display: "swap",
  variable: "--font-sans",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>): ReactNode {
  return (
    <html
      lang="pl"
      className={cn("font-sans", sora.variable, sourceSans.variable)}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body>{children}</body>
    </html>
  );
}
