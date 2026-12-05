import localFont from "next/font/local";
import { cookies } from "next/headers";
import { CONFIRM_TOASTER_ID, Toaster } from "@/components/ui/sonner";
import { THEME_COOKIE, themeFromCookie } from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { Viewport } from "next";
import type { ReactNode } from "react";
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

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>): Promise<ReactNode> {
  const jar = await cookies();
  const theme = themeFromCookie(jar.get(THEME_COOKIE)?.value);

  return (
    <html
      lang="pl"
      className={cn(
        "font-sans",
        sora.variable,
        sourceSans.variable,
        theme === "dark" && "dark",
      )}
      suppressHydrationWarning
    >
      <body>
        {children}
        <Toaster />
        <Toaster
          id={CONFIRM_TOASTER_ID}
          className="toaster group toaster-confirm"
          position="top-center"
        />
      </body>
    </html>
  );
}
