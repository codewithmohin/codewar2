import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CollabSpace — Calm real-time project workspaces",
    template: "%s · CollabSpace",
  },
  description: "A calm real-time workspace for projects, tasks, files, comments, and conflict-safe collaboration.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
