import type { Metadata, Viewport } from "next";
import { MotionConfig } from "@/components/Motion";
import "./globals.css";

const description = "Practical, structured trading education from Pushpender, grounded in experience and discipline.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: "T | Trading education by Pushpender", template: "%s | T" },
  description,
  openGraph: { title: "T | Trading education by Pushpender", description, type: "website", siteName: "T" },
  twitter: { card: "summary", title: "T", description },
};

export const viewport: Viewport = { themeColor: "#12030a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MotionConfig>{children}</MotionConfig>
      </body>
    </html>
  );
}
