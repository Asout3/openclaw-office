import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenClaw Office - AI Company Simulator",
  description: "Manage your AI agent workforce in a pixel-art isometric office",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-gray-900 text-white overflow-hidden">
        {children}
      </body>
    </html>
  );
}
