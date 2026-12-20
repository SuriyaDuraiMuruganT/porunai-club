import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans, Noto_Sans_Tamil, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/ToastContext";

// Fonts are downloaded at build time and served from our own domain (no render-blocking request to Google).
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});
// Clear, neutral text face used by the login / sign-up form.
const formSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-dm-sans", display: "swap" });
const tamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-noto-tamil",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

const description =
  "FIFA-standard turf, saltwater pool, co-working space, mini banquet, and refuel cafe in Tirunelveli.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Porunai Sports & Recreation Club | Tirunelveli",
    template: "%s | Porunai Club",
  },
  description,
  applicationName: "Porunai Sports & Recreation Club",
  openGraph: {
    type: "website",
    siteName: "Porunai Sports & Recreation Club",
    locale: "en_IN",
    title: "Porunai Sports & Recreation Club | Tirunelveli",
    description,
  },
  twitter: { card: "summary_large_image", title: "Porunai Sports & Recreation Club", description },
};

export const viewport: Viewport = {
  themeColor: "#122B21",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${tamil.variable} ${formSans.variable}`}>
      <body className="bg-[#122B21] text-[#F4F6F5] antialiased">
        <ToastProvider>
          <div className="min-h-screen w-full overflow-x-clip">{children}</div>
        </ToastProvider>
      </body>
    </html>
  );
}
