import type { Metadata, Viewport } from "next";
import { Inter, Sofia_Sans_Extra_Condensed } from "next/font/google";
import { DemoBar } from "@/components/layout/demo-bar";
import { MOTION_BOOT, RevealObserver } from "@/components/motion/reveal-observer";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { Providers } from "./providers";
import "./globals.css";

const sofia = Sofia_Sans_Extra_Condensed({
  variable: "--font-sofia",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Sahyog · Students’ Welfare Board",
    template: "%s · Sahyog",
  },
  description: "Sahyog is the welfare vertical of the General Championship at IIT Guwahati.",
  icons: { icon: "/images/swb-logo.png" },
};

export const viewport: Viewport = {
  themeColor: "#fdf3ec",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="clay"
      data-scroll-behavior="smooth"
      className={`${sofia.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Providers>
          {children}
          <DemoBar />
          <RevealObserver />
          <SmoothScroll />
        </Providers>
      </body>
    </html>
  );
}
