import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kapagi — How well do you really know the world?",
  description:
    "Kapagi is a geography quiz game: match flags to countries, spot countries on the map, and place famous places. 197 countries, 25 chapters, solo or mock multiplayer.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
