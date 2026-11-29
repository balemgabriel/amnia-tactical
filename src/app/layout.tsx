import type { Metadata } from "next";
import { Alegreya_Sans, Marcellus } from "next/font/google";
import "./globals.css";
import "./theme.css";

// Títulos e rótulos: capitais romanas gravadas, de leitura calma em tamanho pequeno.
const display = Marcellus({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
});
// Texto e números: humanista com cara de manuscrito, legível em 11–13px.
const text = Alegreya_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
  variable: "--font-text",
});

export const metadata: Metadata = {
  title: "Amnia Tactical — Playtest Isométrico",
  description:
    "RPG tático isométrico com PA, reações, runas, Limiar Arcano e Relógio de Catástrofe.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={`${display.variable} ${text.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
