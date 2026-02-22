import type { Metadata } from "next";
import { Sidebar } from "@/components/sidebar";
import { SidebarMobile } from "@/components/sidebar-mobile";
import "./globals.css";

export const metadata: Metadata = {
  title: "VC Scout — VC Intelligence & Live Enrichment",
  description: "Discover companies, enrich with live web data, and save to lists.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased font-sans">
        <div className="flex min-h-screen flex-col md:flex-row">
          <div className="hidden md:block">
            <Sidebar />
          </div>
          <main className="flex-1 overflow-auto pb-20 md:pb-0 md:min-w-0">
            {children}
          </main>
          <SidebarMobile />
        </div>
      </body>
    </html>
  );
}
