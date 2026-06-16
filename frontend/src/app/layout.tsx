import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Create New Agent - Agent Studio",
  description: "Configure a specialized autonomous agent for your workflow.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="light">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet" />
      </head>
      <body className="bg-background text-on-background min-h-screen flex overflow-hidden">
        {children}
      </body>
    </html>
  );
}
