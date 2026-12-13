"use client";

import React, { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "submitting" | "error" | "success"
  >("idle");
  const [welcomeCode, setWelcomeCode] = useState("DONKU10");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!valid) {
      setStatus("error");
      return;
    }

    setStatus("submitting");
    try {
      const res = await fetch("/api/store/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (res.ok) {
        const data = (await res.json()) as { code?: string };
        if (data.code) setWelcomeCode(data.code);
        setStatus("success");
        setEmail("");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  return (
    <section className="border-t border-neutral-200 bg-[#F4F3F0]">
      <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-neutral-500">
            Private Dispatch
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-tight text-neutral-950 sm:text-4xl">
            Early Access to Every Drop
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600">
            Receive private lookbook previews, restock alerts, and 10% off your
            first DONKU order. Zero spam—only what matters.
          </p>

          {status === "success" ? (
            <div className="mt-8 inline-flex flex-col items-center gap-2 border border-neutral-950 bg-white px-6 py-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-950">
                <Check className="h-4 w-4 text-emerald-600" />
                <span>You&apos;re on the Dispatch List</span>
              </div>
              <p className="text-xs text-neutral-600">
                Use code{" "}
                <span className="font-mono font-bold text-neutral-950">
                  {welcomeCode}
                </span>{" "}
                at checkout for 10% off your first bag.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="mx-auto mt-8 flex max-w-md flex-col gap-2.5 sm:flex-row"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status === "error") setStatus("idle");
                }}
                placeholder="Enter your email address"
                className="h-12 flex-1 border border-neutral-300 bg-white px-4 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={status === "submitting"}
                className="h-12"
              >
                <span>
                  {status === "submitting" ? "Joining..." : "Join Dispatch"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          )}

          {status === "error" && (
            <p className="mt-2.5 text-xs text-red-600">
              Please enter a valid email address.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
