import type { Metadata } from "next";
import { TITLE } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = { title: TITLE, description: "Melde dich zum Wichteln an!" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <main className="card">{children}</main>
      </body>
    </html>
  );
}
