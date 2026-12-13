"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, ArrowRight, ChevronDown, ShieldCheck } from "lucide-react";
import { DonkuLogo } from "@/components/brand/DonkuLogo";

const DEMO_ACCOUNTS = [
  { role: "Super Admin", email: "admin@donku.in", pass: "DonkuAdmin#2026" },
  { role: "Product Manager", email: "product@donku.in", pass: "DonkuStaff#2026" },
  { role: "Order Manager", email: "orders@donku.in", pass: "DonkuStaff#2026" },
  { role: "Marketing Manager", email: "marketing@donku.in", pass: "DonkuStaff#2026" },
  { role: "Analyst (Read-Only)", email: "analyst@donku.in", pass: "DonkuStaff#2026" },
];

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showDemo, setShowDemo] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-neutral-950 flex flex-col justify-between p-4 sm:p-8">
      <div className="flex items-center justify-between max-w-6xl w-full mx-auto">
        <DonkuLogo variant="dark" size="sm" />
        <Link
          href="/"
          className="text-xs font-medium text-neutral-500 hover:text-neutral-950 transition-colors"
        >
          ← Back to Storefront
        </Link>
      </div>

      <div className="mx-auto w-full max-w-[400px] my-10">
        <div className="border border-neutral-200 bg-white p-7 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
            <Lock className="h-3.5 w-3.5" />
            <span>Admin Control Center</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950">
            Staff Sign In
          </h1>
          <p className="mt-1 text-xs text-neutral-500">
            Authenticate to manage catalog, inventory, orders, and storefront content.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-neutral-600"
              >
                Work Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@donku.in"
                className="h-10 w-full border border-neutral-300 bg-white px-3 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-neutral-600"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="h-10 w-full border border-neutral-300 bg-white px-3 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-10 w-full items-center justify-center gap-2 bg-neutral-950 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
            >
              <span>{loading ? "Authenticating..." : "Sign In"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>

          {/* Collapsible RBAC Role Quick-Fill for Verification */}
          <div className="mt-6 border-t border-neutral-200 pt-4">
            <button
              type="button"
              onClick={() => setShowDemo((v) => !v)}
              className="flex w-full items-center justify-between text-[11px] font-medium text-neutral-500 hover:text-neutral-950 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Seeded Staff Roles (Quick Fill)</span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${showDemo ? "rotate-180" : ""}`}
              />
            </button>
            {showDemo && (
              <div className="mt-3 space-y-1.5">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.pass);
                    }}
                    className="flex w-full items-center justify-between border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-left text-[11px] hover:border-neutral-950 cursor-pointer"
                  >
                    <span className="font-medium text-neutral-900">{acc.role}</span>
                    <span className="font-mono text-neutral-500">{acc.email}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-neutral-400">
        DONKU Operations Platform · Protected by Role-Based Access Control
      </p>
    </div>
  );
}
