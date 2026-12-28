import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const barlow = localFont({
  src: [
    { path: "../node_modules/@fontsource/barlow/files/barlow-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../node_modules/@fontsource/barlow/files/barlow-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../node_modules/@fontsource/barlow/files/barlow-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--f-body",
  display: "swap",
});

const barlowDisplay = localFont({
  src: [
    {
      path: "../node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-800-normal.woff2",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--f-display",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL("https://www.sontdle.com"),
  title: "Son Le | Software engineer, ML and AI",
  description:
    "Son Le is a CS and Math student at Kalamazoo College looking for a Summer 2027 software engineering internship. Data pipelines, ML systems, and computer vision research.",
  openGraph: {
    type: "website",
    url: "https://www.sontdle.com",
    title: "Son Le | Software engineer, ML and AI",
    description:
      "Data pipelines, ML systems, and computer vision research. Looking for a Summer 2027 software engineering internship.",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Son Le, software engineer, ML and AI. Route map of four colored lines.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Son Le | Software engineer, ML and AI",
    description: "Data pipelines, ML systems, and computer vision research.",
    images: ["/og.png"],
  },
  icons: { icon: "/favicon.svg" },
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1217" },
  ],
};

// Runs before paint so the saved theme never flashes.
const themeInit = `try{var t=localStorage.getItem("theme");if(t!=="dark"&&t!=="light"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="light"}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${barlow.variable} ${barlowDisplay.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
