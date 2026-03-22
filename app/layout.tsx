import type { Metadata } from "next"
import { Inter, Manrope } from "next/font/google"
import { ClerkProvider } from "@clerk/nextjs"

import { getClerkPublishableKeyFromEnv } from "@/lib/clerk/publishable-key"
import "./globals.css"

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
})

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "The Curator — Instagram Automation",
  description: "Multi-tenant Instagram automation SaaS",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const publishableKey = getClerkPublishableKeyFromEnv()

  return (
    <ClerkProvider publishableKey={publishableKey}>
      <html
        lang="en"
        className={`${inter.variable} ${manrope.variable} h-full antialiased`}
      >
        <head>
          {/* Material Symbols — matches dashboard mockup icon names */}
          {/* eslint-disable-next-line @next/next/no-page-custom-font */}
          <link
            href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&display=swap"
            rel="stylesheet"
          />
        </head>
        <body className="min-h-full flex flex-col bg-neutral text-foreground">
          {children}
        </body>
      </html>
    </ClerkProvider>
  )
}
