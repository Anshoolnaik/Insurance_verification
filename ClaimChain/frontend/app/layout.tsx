import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClaimChain - Automated Health Insurance Claims",
  description: "Blockchain-powered automated health insurance claim processing system",
  keywords: ["blockchain", "healthcare", "insurance", "claims", "ethereum", "polygon"],
  authors: [{ name: "ClaimChain" }],
  viewport: "width=device-width, initial-scale=1, maximum-scale=1",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
