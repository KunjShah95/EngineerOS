import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { Toaster } from "@/components/ui/sonner";
import { Analytics } from "@vercel/analytics/react";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  preload: false,
});
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
  preload: false,
});
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  style: ["normal", "italic"],
  axes: ["SOFT", "WONK", "opsz"],
});

export const metadata: Metadata = {
  title: { default: "EngineerOS", template: "%s · EngineerOS" },
  description:
    "EngineerOS turns merged PRs, chats and notes into decision records, answers questions about your engineering work with citations, and connects to Claude. Notes, tasks and projects in one workspace.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "https://engineeros-delta.vercel.app"),
  applicationName: "EngineerOS",
  keywords: [
    "decision records",
    "architecture decision records",
    "engineering memory",
    "Claude connector",
    "MCP server",
    "notes",
    "tasks",
    "projects",
    "daily notes",
    "second brain",
    "productivity",
    "AI-native workspace",
    "semantic search",
    "knowledge graph",
    "AI assistant",
    "markdown notes",
    "kanban",
    "automation",
  ],
  openGraph: {
    title: "EngineerOS — remember why you built it that way",
    description:
      "Decision records from merged PRs and chats, cited answers about your engineering work, and a Claude connector.",
    type: "website",
    siteName: "EngineerOS",
    locale: "en_US",
    url: "https://engineeros-delta.vercel.app",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "EngineerOS — AI Workspace for Notes, Tasks & Projects",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EngineerOS — remember why you built it that way",
    description:
      "Decision records from merged PRs and chats, cited answers about your engineering work, and a Claude connector.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0f1e" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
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
      data-theme="dark"
      className={`${inter.variable} ${jetBrainsMono.variable} ${spaceGrotesk.variable} ${fraunces.variable} antialiased`}
    >
      <body className="min-h-full flex flex-col overflow-x-hidden">
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=window.localStorage.getItem('engineeros-theme');if(t==='light'){document.documentElement.dataset.theme='light';document.documentElement.classList.remove('dark')}else{document.documentElement.classList.add('dark')}}catch(e){}})();`,
          }}
        />
        {process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ? (
          <Script
            id="plausible-analytics"
            strategy="afterInteractive"
            defer
            data-domain={process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN}
            src="https://plausible.io/js/script.js"
          />
        ) : null}
        <ThemeProvider>
          <QueryProvider>{children}</QueryProvider>
          <Toaster />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
