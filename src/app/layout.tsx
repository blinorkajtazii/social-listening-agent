import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Social listening outreach",
  description: "Find public posts about life events and review suggested replies before anything is sent.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-slate-50 font-sans text-slate-900">{children}</body>
    </html>
  );
}
