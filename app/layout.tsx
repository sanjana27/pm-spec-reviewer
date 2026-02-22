import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PM Spec Reviewer — Microsoft AI-Era Spec Advisor",
  description:
    "Your AI-powered thought partner for reviewing product specifications in the AI era. Built for Microsoft PMs.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
