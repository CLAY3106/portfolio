import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/700.css";
import "@fontsource/barlow-semi-condensed/700.css";
import "@fontsource/barlow-semi-condensed/800.css";
import "./globals.css";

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
  },
  twitter: { card: "summary" },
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
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
