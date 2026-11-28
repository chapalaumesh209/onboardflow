import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "OnboardFlow · One prompt. Complete onboarding.",
  description:
    "Deterministic employee and vendor onboarding. Policy-enforced execution, real records and secure self-service.",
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
