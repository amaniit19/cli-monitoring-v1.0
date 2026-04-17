import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "next-themes";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CLI Work Monitoring System",
  description: "Chief Loco Inspector Monitoring System for Indian Railways. Track foot plate inspections, ambush reports, and CLI performance.",
  keywords: ["CLI", "Chief Loco Inspector", "Railways", "Monitoring", "Foot Plate", "Ambush", "Inspection"],
  authors: [{ name: "Indian Railways" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "CLI Work Monitoring System",
    description: "Chief Loco Inspector Monitoring System for Indian Railways",
    siteName: "CLI Work Monitor",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CLI Work Monitoring System",
    description: "Chief Loco Inspector Monitoring System for Indian Railways",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
