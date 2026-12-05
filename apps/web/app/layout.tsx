import type { Metadata, Viewport } from "next"
import { Archivo, Geist, Geist_Mono, IBM_Plex_Mono, Newsreader } from "next/font/google"

import "@workspace/ui/globals.css"
import { TooltipProvider } from "@workspace/ui/components/tooltip"
import { Toaster } from "@workspace/ui/components/sonner"
import { cn } from "@workspace/ui/lib/utils"
import { PreflopProvider } from "@/components/preflop/store"

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
})

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  display: "swap",
})

const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
})

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
})

export const viewport: Viewport = {
  themeColor: "#f8f7f4",
  colorScheme: "light dark",
}

export const metadata: Metadata = {
  title: "Preflop | Trade on People — Human Capital Markets",
  description:
    "Prediction markets on people's milestones and liquid human capital rails. Follow a trajectory, take a view on concrete outcomes, and back conviction early.",
  openGraph: {
    title: "Preflop | Trade on People — Human Capital Markets",
    description:
      "Prediction markets on people's milestones and standardized Trajectory Units. Backed by Verdict Capital and Afore Capital.",
    type: "website",
    siteName: "Preflop",
  },
  twitter: {
    card: "summary_large_image",
    title: "Preflop | Trade on People — Human Capital Markets",
    description:
      "Prediction markets on people's milestones and standardized Trajectory Units. Backed by Verdict Capital and Afore Capital.",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={cn(
        "scroll-smooth antialiased",
        geistSans.variable,
        geistMono.variable,
        archivo.variable,
        newsreader.variable,
        plexMono.variable
      )}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-white text-black antialiased">
        <PreflopProvider>
          <TooltipProvider delayDuration={150}>
            {children}
            <Toaster theme="light" position="bottom-right" richColors />
          </TooltipProvider>
        </PreflopProvider>
      </body>
    </html>
  )
}
