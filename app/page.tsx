import Link from "next/link"
import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"

import { buttonVariants } from "@/components/ui/button-variants"
import { cn } from "@/lib/utils"

export default async function HomePage() {
  const { userId } = await auth()
  if (userId) {
    redirect("/app/dashboard/home")
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-linear-to-br from-neutral via-white to-primary/5 px-4 py-16">
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary [font-family:var(--font-manrope)]">
          Luxe utility
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-dark [font-family:var(--font-manrope)] md:text-5xl">
          The Curator
        </h1>
        <p className="mt-4 max-w-lg text-muted-foreground">
          Multi-tenant Instagram automation — build flows, manage contacts, and
          grow with DM automations.
        </p>
      </div>
      <div className="flex flex-wrap gap-4">
        <Link href="/sign-up" className={cn(buttonVariants({ size: "lg" }))}>
          Get started
        </Link>
        <Link
          href="/sign-in"
          className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
        >
          Sign in
        </Link>
      </div>
    </main>
  )
}
