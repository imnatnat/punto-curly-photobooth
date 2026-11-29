import type { Metadata, Viewport } from "next";
import {
  Bebas_Neue,
  Pacifico,
  Playfair_Display,
  Space_Mono,
  Bungee,
  Bungee_Outline,
  Gochi_Hand,
  Montserrat,
} from "next/font/google";
import "./globals.css";

const bebasNeue = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bebas-neue",
});

const pacifico = Pacifico({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pacifico",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair-display",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-space-mono",
});

const bungee = Bungee({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bungee",
});

const bungeeOutline = Bungee_Outline({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bungee-outline",
});

const gochiHand = Gochi_Hand({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-gochi-hand",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: "500",
  variable: "--font-montserrat",
});

export const metadata: Metadata = {
  title: "Punto Curly Photobooth",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body
        className={`${bebasNeue.variable} ${pacifico.variable} ${playfairDisplay.variable} ${spaceMono.variable} ${bungee.variable} ${bungeeOutline.variable} ${gochiHand.variable} ${montserrat.variable}`}
      >
        {children}
      </body>
    </html>
  );
}
