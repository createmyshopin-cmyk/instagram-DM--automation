"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { OrganizationSwitcher, SignOutButton, UserButton, useAuth } from "@clerk/nextjs"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

const mainNav: { href: string; label: string; icon: string; badge?: string }[] = [
  { href: "/app/dashboard/home", label: "Home", icon: "home" },
  { href: "/app/dashboard/ai-studio", label: "AI Studio", icon: "psychology", badge: "NEW" },
  { href: "/app/dashboard/link-in-bio", label: "Link in Bio", icon: "link", badge: "SOON" },
  { href: "/app/dashboard/automations", label: "Automations", icon: "smart_toy" },
  { href: "/app/dashboard/forms", label: "Forms", icon: "description" },
  { href: "/app/dashboard/contacts", label: "Contacts", icon: "contacts" },
  { href: "/app/dashboard/analytics", label: "Analytics", icon: "bar_chart" },
  { href: "/app/dashboard/billing", label: "Billing", icon: "payments" },
  { href: "/app/dashboard/refer", label: "Refer & Earn", icon: "redeem" },
  { href: "/app/dashboard/settings", label: "Settings", icon: "tune" },
  { href: "/app/new-workspace", label: "Workspace", icon: "settings" },
]

function NavIcon({ name }: { name: string }) {
  return (
    <span className="material-symbols-outlined text-[20px] leading-none" aria-hidden>
      {name}
    </span>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { isLoaded, isSignedIn } = useAuth()

  return (
    <div className="flex min-h-screen flex-col bg-neutral md:flex-row">
      {/* Desktop sidebar */}
      <aside className="glass-sidebar hidden w-72 shrink-0 flex-col border-r border-black/5 md:flex">
        <div className="border-b border-black/5 p-6">
          <Link href="/app/dashboard/home" className="block" data-testid="sidebar-brand">
            <span className="bg-linear-to-r from-primary to-secondary bg-clip-text font-bold text-2xl text-transparent [font-family:var(--font-manrope)]">
              The Curator
            </span>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Luxe utility
            </p>
          </Link>
          <div className="mt-4">
            <OrganizationSwitcher
              appearance={{
                elements: {
                  organizationSwitcherTrigger:
                    "w-full justify-start rounded-xl border border-border px-3 py-2",
                },
              }}
            />
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3">
          {mainNav.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/app/dashboard/home" && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                data-testid={
                  item.href === "/app/dashboard/home"
                    ? "nav-home"
                    : item.href === "/app/dashboard/automations"
                      ? "nav-automations"
                    : item.href === "/app/dashboard/contacts"
                      ? "nav-contacts"
                      : item.href === "/app/dashboard/analytics"
                        ? "nav-analytics"
                      : item.href === "/app/new-workspace"
                        ? "nav-workspace"
                        : undefined
                }
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors [font-family:var(--font-manrope)]",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-black/5 hover:text-foreground"
                )}
              >
                <NavIcon name={item.icon} />
                <span className="flex-1">{item.label}</span>
                {item.badge ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
                      item.badge === "NEW"
                        ? "bg-tertiary/15 text-tertiary"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            )
          })}
        </nav>
        <div className="mt-auto space-y-3 p-4">
          <Button className="w-full rounded-xl bg-linear-to-r from-primary to-primary/80 text-primary-foreground shadow-lg">
            Upgrade Plan
          </Button>
          <SignOutButton>
            <button
              type="button"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60"
            >
              Sign out
            </button>
          </SignOutButton>
          <div className="flex gap-2 text-xs text-muted-foreground">
            <span>Help Center</span>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-black/5 bg-white/90 px-4 py-3 backdrop-blur md:px-6">
          <div className="hidden flex-1 items-center gap-2 md:flex md:max-w-md">
            <span className="material-symbols-outlined text-muted-foreground">search</span>
            <form action="/app/dashboard/automations" method="get" className="min-w-0 flex-1">
              <input
                type="search"
                name="q"
                data-testid="dashboard-search"
                placeholder="Search data or automations…"
                className="w-full rounded-xl border border-transparent bg-muted/60 px-3 py-2 text-sm outline-none focus:border-primary/30"
              />
            </form>
          </div>
          <div className="flex md:hidden">
            <Sheet>
              <SheetTrigger
                className={cn(
                  buttonVariants({ variant: "ghost", size: "icon-sm" }),
                  "rounded-full"
                )}
                aria-label="Open search"
                data-testid="dashboard-search-trigger"
              >
                <span className="material-symbols-outlined text-[20px]">search</span>
              </SheetTrigger>
              <SheetContent side="top" className="rounded-b-2xl" showCloseButton>
                <SheetHeader>
                  <SheetTitle>Search</SheetTitle>
                </SheetHeader>
                <form action="/app/dashboard/automations" method="get" className="space-y-3 p-1" data-testid="dashboard-search-sheet">
                  <Input
                    type="search"
                    name="q"
                    placeholder="Search automations…"
                    autoFocus
                    className="w-full"
                  />
                  <Button type="submit" className="w-full rounded-xl">
                    Search automations
                  </Button>
                </form>
              </SheetContent>
            </Sheet>
          </div>
          <div className="hidden items-center gap-2 md:flex">
            <Button variant="ghost" size="icon-sm" className="rounded-full" aria-label="Notifications">
              <NavIcon name="notifications" />
            </Button>
            <Button variant="ghost" size="icon-sm" className="rounded-full" aria-label="Help">
              <NavIcon name="help" />
            </Button>
            <Link
              href="/app/dashboard/automations/new"
              className={cn(
                buttonVariants({ size: "default" }),
                "rounded-xl bg-linear-to-r from-primary to-primary/85 text-primary-foreground"
              )}
            >
              <NavIcon name="add" />
              <span className="ml-1">Create New</span>
            </Link>
            {isLoaded && isSignedIn ? <UserButton /> : null}
          </div>
          <div className="flex items-center gap-2 md:hidden">
            {isLoaded && isSignedIn ? <UserButton /> : null}
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8">{children}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex border-t border-black/5 bg-white/95 px-2 py-2 backdrop-blur md:hidden">
        {[
          { href: "/app/dashboard/home", icon: "home", label: "Home" },
          { href: "/app/dashboard/automations", icon: "smart_toy", label: "Auto" },
          { href: "/app/dashboard/contacts", icon: "contacts", label: "People" },
          { href: "/app/new-workspace", icon: "settings", label: "More" },
        ].map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/")
          return (
            <Link
              key={item.href}
              href={item.href}
              data-testid={
                item.href === "/app/dashboard/home"
                  ? "mobile-nav-home"
                  : item.href === "/app/dashboard/automations"
                    ? "mobile-nav-automations"
                    : item.href === "/app/new-workspace"
                      ? "mobile-nav-workspace"
                      : undefined
              }
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 rounded-lg py-2 text-[10px] font-medium",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <NavIcon name={item.icon} />
              {item.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
