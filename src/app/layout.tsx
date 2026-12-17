import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Bricolage_Grotesque, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { PwaSetup } from "@/components/PwaSetup";
import { PageLoader } from "@/components/PageLoader";
import { getCurrentUser } from "@/lib/auth";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Okike Academy — Video Courses",
  description:
    "Short, focused video lessons arranged into classes. Learn practical skills like cybersecurity at your own pace with Okike Academy.",
  applicationName: "Okike Academy",
  appleWebApp: {
    capable: true,
    title: "Okike Academy",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0e0e0e",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#ffffff] text-[#0e0e0e]">
        <Suspense fallback={<div className="h-[var(--nav-h)] border-b border-[#ecece6]" />}>
          <Navbar
            user={
              user
                ? {
                    name: user.name,
                    email: user.email,
                    isStaff: user.isStaff,
                    isAdmin: user.isAdmin,
                  }
                : null
            }
          />
        </Suspense>
        <div className="flex-1 flex flex-col">{children}</div>
        <PwaSetup />
        <Suspense fallback={null}>
          <PageLoader />
        </Suspense>
      </body>
    </html>
  );
}
