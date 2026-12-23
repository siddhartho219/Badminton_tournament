import type { Metadata, Viewport } from "next";
import "@fontsource-variable/anek-bangla";
import "@fontsource/barlow-condensed/700.css";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { CourtBackdrop } from "@/components/CourtBackdrop";
import { TOURNAMENT } from "@/lib/config";
import { I18nProvider } from "@/lib/i18n";
import { TournamentProvider } from "@/lib/store";

const SITE_TITLE = `${TOURNAMENT.bn} ২০২৬`;
const SITE_DESCRIPTION =
  "সিদ্ধিরগঞ্জ ব্যাডমিন্টন টুর্নামেন্টের সূচি, লাইভ স্কোর, গ্রুপ টেবিল ও ইতিহাস।";

export const metadata: Metadata = {
  metadataBase: new URL("https://badminton-tournament-siddhirganj.vercel.app"),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: `${TOURNAMENT.en} 2026`,
    type: "website",
    locale: "bn_BD",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  appleWebApp: {
    capable: true,
    title: "SBT 2026",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#070b09",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className="h-full">
      <body className="flex min-h-full flex-col">
        <CourtBackdrop />
        <I18nProvider>
          <TournamentProvider>
            <AppShell>{children}</AppShell>
          </TournamentProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
