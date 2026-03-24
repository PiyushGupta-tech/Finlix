import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { ToastContainer } from "react-toastify";

import Footer from "@/components/Footer/Footer";
import { ErrorBoundary } from "@/components/ErrorBoundary/ErrorBoundary";

import "./globals.css";
import LoginDialog from "@/components/LoginDialog/LoginDialog";
import ReduxProvider from "./Provider";
import Header from "@/components/Header/Header";
import { AuthInitializer } from "./AuthInitializer";
import WhatsAppButton from "@/components/WhatsAppButton/WhatsAppButton";
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FinLix",
  description: "Stock Trading Application",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-slate-950`}
        suppressHydrationWarning
      >
        <ErrorBoundary>
          <ReduxProvider>
            <AuthInitializer>
                <div className="min-h-screen flex flex-col mb-5">
                  <ToastContainer />
                  <LoginDialog />
                  <Header />
                  <div className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-20">
                    <main className="flex-1">{children}</main>
                  </div>
              </div>
              <Footer />
              <WhatsAppButton />
            </AuthInitializer>
          </ReduxProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
