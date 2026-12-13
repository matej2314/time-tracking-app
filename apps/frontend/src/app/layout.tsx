import { Inter, Space_Grotesk } from "next/font/google";
import { cookies } from "next/headers";
import { CONFIRM_TOASTER_ID, Toaster } from "@/components/ui/sonner";
import { THEME_COOKIE, themeFromCookie } from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-display",
});

const inter = Inter({
  subsets: ["latin", "latin-ext"],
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
        spaceGrotesk.variable,
        inter.variable,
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
