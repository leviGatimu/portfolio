import type { Metadata } from "next";
import { Anton, Inter, Space_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/providers/Providers";
import GrainOverlay from "@/components/ui/GrainOverlay";
import CustomCursor from "@/components/ui/CustomCursor";
import PersistentPortrait from "@/components/ui/PersistentPortrait";
import Nav from "@/components/layout/Nav";
import Analytics from "@/components/analytics/Analytics";
import { site } from "@/data/site";
import { SITE_DESCRIPTION, SITE_TITLE } from "@/lib/seo";

const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: SITE_TITLE, template: `%s | ${site.name}` },
  description: SITE_DESCRIPTION,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "profile",
    url: "/",
    siteName: site.name,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en",
    firstName: "Levi",
    lastName: "Gatimu",
  },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${anton.variable} ${inter.variable} ${spaceMono.variable} antialiased`}
    >
      <body data-custom-cursor>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Providers>
          <Nav />
          {children}
          <CustomCursor />
          <GrainOverlay />
          <PersistentPortrait />
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}
