import type { Metadata } from "next";
import { Geist_Mono, Nunito } from "next/font/google";
import { OfflineBanner } from "@/components/offline-banner";
import "./globals.css";

// Sitenin ana yazı tipi: yuvarlak hatlı, serifsiz (Nunito).
// "latin-ext" Türkçe karakterler (ç, ğ, ı, İ, ö, ş, ü) için gerekli
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Focus Planet",
  description: "Ders çalış, kubbe kazan, gezegenini büyüt!",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${nunito.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <OfflineBanner />
        {children}
      </body>
    </html>
  );
}
