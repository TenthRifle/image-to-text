import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Image Describer",
  description: "Upload an image and get a detailed description powered by Groq AI",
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
