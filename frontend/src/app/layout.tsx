import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { fetchBackendSession } from "@/lib/backend-session";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OmniMart. — Groceries, Fashion, Footwear & Everyday Essentials",
  description:
    "Multi-category ecommerce storefront with connected Admin Panel and Worker Operations.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
  const { user, hasActiveAdminSession } = await fetchBackendSession(cookieHeader);

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body
        className="min-h-full flex flex-col bg-[#f7f3eb] text-[#1a1713]"
        suppressHydrationWarning
      >
        <StoreProvider
          initialAuthUser={user}
          initialHasActiveAdminSession={hasActiveAdminSession}
        >
          <Navbar />
          <main className="flex-1" suppressHydrationWarning>{children}</main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
