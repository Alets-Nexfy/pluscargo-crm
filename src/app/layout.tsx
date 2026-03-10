import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const geistSans = Geist({
    subsets: ["latin"],
    variable: "--font-sans",
});

export const metadata: Metadata = {
    title: "PlusCargo CRM",
    description: "CRM Dashboard for PlusCargo USA - Freight Forwarding",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className={cn("dark", "font-sans", geistSans.variable)}>
            <body className={`${geistSans.variable} antialiased`}>
                {children}
            </body>
        </html>
    );
}
