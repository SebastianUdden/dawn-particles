import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dawn Particles",
  description: "An ambient ocean of glowing particles slowly waking with the dawn.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <Script
          defer
          src="https://inbound-production-4aac.up.railway.app/t.js"
          data-token="811dc665311dc424dbf6f062a8d419294ef49f0ea5a5d403"
          strategy="afterInteractive"
        />
      </head>
      <body className="antialiased min-h-screen bg-dark-bg bg-grid bg-radial-glow">
        {children}
      </body>
    </html>
  );
}
