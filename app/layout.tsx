import type { Metadata } from "next";
import "@fontsource-variable/anek-bangla";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "./globals.css";
import { CourtBackdrop } from "@/components/CourtBackdrop";
import { Nav } from "@/components/Nav";
import { TournamentProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "রামকানাই টুর্নামেন্ট ২০২৬",
  description: "ব্যাডমিন্টন টুর্নামেন্টের সূচি, লাইভ স্কোর, গ্রুপ টেবিল ও ইতিহাস।",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className="h-full">
      <body className="flex min-h-full flex-col">
        <CourtBackdrop />
        <TournamentProvider>
          <Nav />
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-8">{children}</main>
        </TournamentProvider>
        <footer className="border-t border-line py-6 text-center text-sm text-muted">
          রামকানাই টুর্নামেন্ট · প্রতি বছরের ইতিহাস এখানেই
        </footer>
      </body>
    </html>
  );
}
