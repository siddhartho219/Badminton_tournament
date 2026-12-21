import type { Metadata, Viewport } from "next";
import "@fontsource-variable/anek-bangla";
import "@fontsource/barlow-condensed/700.css";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { CourtBackdrop } from "@/components/CourtBackdrop";
import { TournamentProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "রামকানাই টুর্নামেন্ট ২০২৬",
  description: "ব্যাডমিন্টন টুর্নামেন্টের সূচি, লাইভ স্কোর, গ্রুপ টেবিল ও ইতিহাস।",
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
        <TournamentProvider>
          <AppShell>{children}</AppShell>
        </TournamentProvider>
      </body>
    </html>
  );
}
