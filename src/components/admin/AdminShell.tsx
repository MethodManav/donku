"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Layers,
  Boxes,
  ShoppingCart,
  Users,
  RotateCcw,
  Megaphone,
  Globe,
  BarChart3,
  Shield,
  ScrollText,
  Menu,
  X,
  Sun,
  Moon,
  LogOut,
  ExternalLink,
} from "lucide-react";
import type { AdminUserSession } from "@/lib/auth/session";
import {
  hasPermission,
  ROLE_LABELS,
  type AdminModule,
} from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  module: AdminModule;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Operations",
    items: [
      { label: "Overview", href: "/admin", module: "overview", icon: LayoutDashboard },
      { label: "Orders", href: "/admin/orders", module: "orders", icon: ShoppingCart },
      { label: "Returns", href: "/admin/returns", module: "returns", icon: RotateCcw },
      { label: "Customers", href: "/admin/customers", module: "customers", icon: Users },
    ],
  },
  {
    title: "Catalog & Stock",
    items: [
      { label: "Products", href: "/admin/products", module: "products", icon: Package },
      { label: "Collections", href: "/admin/collections", module: "collections", icon: Layers },
      { label: "Inventory", href: "/admin/inventory", module: "inventory", icon: Boxes },
    ],
  },
  {
    title: "Growth & CMS",
    items: [
      { label: "Marketing", href: "/admin/marketing", module: "marketing", icon: Megaphone },
      { label: "Storefront CMS", href: "/admin/storefront", module: "storefront", icon: Globe },
      { label: "Analytics BI", href: "/admin/analytics", module: "analytics", icon: BarChart3 },
    ],
  },
  {
    title: "Governance",
    items: [
      { label: "Staff & Roles", href: "/admin/staff", module: "staff", icon: Shield },
      { label: "Audit Logs", href: "/admin/logs", module: "audit", icon: ScrollText },
    ],
  },
];

const THEME_KEY = "donku_admin_theme";
const themeListeners = new Set<() => void>();

function subscribeTheme(cb: () => void) {
  themeListeners.add(cb);
  return () => themeListeners.delete(cb);
}
function getThemeSnapshot(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
}

export function AdminShell({
  session,
  children,
}: {
  session: AdminUserSession;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    () => "light"
  );

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem(THEME_KEY, next);
    themeListeners.forEach((fn) => fn());
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const isDark = theme === "dark";

  const sidebarContent = (
    <div
      className={cn(
        "flex h-full flex-col justify-between border-r",
        isDark
          ? "border-neutral-800 bg-[#0D0D0F] text-neutral-100"
          : "border-neutral-200 bg-white text-neutral-900"
      )}
    >
      <div>
        {/* Brand Header */}
        <div
          className={cn(
            "flex h-14 items-center justify-between border-b px-4",
            isDark ? "border-neutral-800" : "border-neutral-200"
          )}
        >
          <Link href="/admin" className="flex items-center gap-2.5">
            <span
              className={cn(
                "flex h-7 w-7 items-center justify-center text-xs font-bold tracking-tighter",
                isDark
                  ? "bg-white text-neutral-950"
                  : "bg-neutral-950 text-white"
              )}
            >
              DK
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em]">
                DONKU
              </p>
              <p className="text-[10px] text-neutral-500">Control Center</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1 text-neutral-500 hover:text-neutral-900 cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="space-y-5 px-3 py-4 overflow-y-auto max-h-[calc(100vh-140px)]">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) =>
              hasPermission(session.permissions, item.module, "read")
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title}>
                <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                  {group.title}
                </p>
                <ul className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active =
                      item.href === "/admin"
                        ? pathname === "/admin"
                        : pathname.startsWith(item.href);

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setMobileNavOpen(false)}
                          className={cn(
                            "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                            active
                              ? isDark
                                ? "bg-neutral-800 text-white"
                                : "bg-neutral-950 text-white"
                              : isDark
                                ? "text-neutral-400 hover:bg-neutral-900 hover:text-neutral-100"
                                : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Staff Profile Footer */}
      <div
        className={cn(
          "border-t p-3",
          isDark ? "border-neutral-800" : "border-neutral-200"
        )}
      >
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold">{session.name}</p>
            <p className="truncate text-[10px] uppercase tracking-wider text-neutral-500">
              {ROLE_LABELS[session.role]}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer",
              isDark
                ? "border-neutral-800 text-neutral-400 hover:border-neutral-700 hover:text-white"
                : "border-neutral-200 text-neutral-500 hover:border-neutral-400 hover:text-neutral-950"
            )}
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      data-admin-theme={theme}
      className={cn(
        "min-h-screen flex",
        isDark
          ? "dark bg-[#09090B] text-neutral-100"
          : "bg-[#FAFAFA] text-neutral-950"
      )}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black/50"
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className={cn(
            "sticky top-0 z-20 flex h-14 items-center justify-between border-b px-4 sm:px-6 backdrop-blur-md",
            isDark
              ? "border-neutral-800 bg-[#09090B]/90"
              : "border-neutral-200 bg-white/90"
          )}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 text-neutral-500 hover:text-neutral-950 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-medium text-neutral-500 hidden sm:inline">
              Single Source of Truth · INR (₹)
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                isDark
                  ? "border-neutral-800 bg-neutral-900 text-neutral-200 hover:border-neutral-700"
                  : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 hover:text-neutral-950"
              )}
            >
              <span>View Storefront</span>
              <ExternalLink className="h-3 w-3" />
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light/dark theme"
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-md border transition-colors cursor-pointer",
                isDark
                  ? "border-neutral-800 bg-neutral-900 text-neutral-200 hover:border-neutral-700"
                  : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400"
              )}
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
