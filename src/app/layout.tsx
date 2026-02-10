import type { Metadata } from "next";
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
      <body className="antialiased min-h-screen bg-dark-bg bg-grid bg-radial-glow">
        {children}
      </body>
    </html>
  );
}
