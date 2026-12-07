import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IPL Auction Arena | Multiplayer Live Cricket Auction",
  description:
    "Real-time multiplayer IPL Mega & Mini Auction game with 10 official franchises, spectator mode, dynamic team jerseys, and squad tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full bg-[#070B14] text-slate-100 font-sans selection:bg-amber-400/30 selection:text-amber-200">
        {children}
      </body>
    </html>
  );
}
