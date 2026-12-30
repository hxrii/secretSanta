import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Figtree } from "next/font/google";
import { Room } from "@/components/Room";
import "@/styles/base.css";
import "@/styles/scene.css";
import "@/styles/app.css";
import "@/styles/widgets.css";
import "@/styles/games.css";

const display = Cormorant_Garamond({ weight: ["500", "600"], subsets: ["latin"], variable: "--font-display" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Secret Santa",
  description: "Draw names, drop hints and keep the secret.",
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body><Room>{children}</Room></body>
    </html>
  );
}
