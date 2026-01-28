import type { Metadata } from "next";
import "./globals.css";
import { FinanceProvider } from "@/context/FinanceContext";

export const metadata: Metadata = {
  title: "AssetOS — Lifecycle Engine",
  description: "Simulate financial decisions and their impact on your retirement.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <FinanceProvider>{children}</FinanceProvider>
      </body>
    </html>
  );
}
