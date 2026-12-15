import { Inter, Space_Grotesk } from "next/font/google";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { cookies } from "next/headers";
import { CONFIRM_TOASTER_ID, Toaster } from "@/components/ui/sonner";
import { THEME_COOKIE, themeFromCookie } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { routing } from "@/i18n/routing";
import type { ReactNode } from "react";
import type { Viewport } from "next";
import "../globals.css";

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

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}): Promise<ReactNode> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const messages = await getMessages();
  const jar = await cookies();
  const theme = themeFromCookie(jar.get(THEME_COOKIE)?.value);

  return (
    <html
      lang={locale}
      className={cn(
        "font-sans",
        spaceGrotesk.variable,
        inter.variable,
        theme === "dark" && "dark",
      )}
      suppressHydrationWarning
    >
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
          <Toaster />
          <Toaster
            id={CONFIRM_TOASTER_ID}
            className="toaster group"
            position="top-center"
          />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
