import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "../components/ThemeProvider";
import KeyboardProvider from "../components/keyboard/KeyboardProvider";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "SmartERP - Modern cloud bookkeeping & inventory",
  description: "A premium, Tally-inspired web ERP for companies, ledgers, and transaction vouchers with automatic inventory updates.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full">
      <body className={`${inter.className} h-full bg-slate-50 dark:bg-slate-950`}>
        <ThemeProvider>
          <KeyboardProvider>
            {children}
          </KeyboardProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
