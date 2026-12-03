import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Sans, DM_Mono, Cairo } from "next/font/google";
import "./globals.css";
import { COLOR_MODE_SCRIPT } from "@/lib/color-mode";
import { I18nProvider } from "@/lib/i18n";
import { TooltipProvider } from "@/components/ui/tooltip";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  adjustFontFallback: false,
});
const instrument = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  adjustFontFallback: false,
});
const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
  adjustFontFallback: false,
});
const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
});

export const metadata: Metadata = {
  title: "Makina Video",
  description: "Générateur vidéo Seedance propulsé par OpenRouter et Makina UI",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      className={`${bricolage.variable} ${instrument.variable} ${dmMono.variable} ${cairo.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: COLOR_MODE_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <I18nProvider>
          <TooltipProvider>{children}</TooltipProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
