import type { Metadata, Viewport } from "next";
import { Geist_Mono, Instrument_Sans } from "next/font/google";
import { site } from "@/content";
import { ChatWidget } from "@/components/chat-widget";
import "./globals.css";

const instrument = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.seoTitle,
  description: site.seoDescription,
  applicationName: site.brand,
  authors: [{ name: site.fullName, url: site.url }],
  creator: site.fullName,
  keywords: [
    "Vishnu Vardhan",
    "Next.js developer Bengaluru",
    "Next.js developer Bangalore",
    "senior frontend developer Bengaluru",
    "WordPress developer Bangalore",
    "headless CMS developer India",
    "WordPress to Next.js migration",
    "AI-assisted web development",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: site.brand,
    locale: "en_IN",
    title: site.seoTitle,
    description: site.seoDescription,
  },
  twitter: { card: "summary_large_image", title: site.seoTitle, description: site.seoDescription },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

// Apply the saved theme before first paint so there is no flash.
// ("midnight" is the name the dark theme had before the redesign.)
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="dark"||t==="midnight")document.documentElement.dataset.theme="dark"}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning className={`${instrument.variable} ${geistMono.variable} h-full`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <ChatWidget />
      </body>
    </html>
  );
}
