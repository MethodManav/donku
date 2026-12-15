import Link from "next/link";
import { MapPin } from "lucide-react";
import { DonkuLogo } from "@/components/brand/DonkuLogo";
import { CATEGORIES as DEFAULT_CATEGORIES } from "@/data/categories";
import type { CategoryInfo } from "@/types/store";
import type { NavigationConfig } from "@/lib/services/storefront";

const PAYMENT_METHODS = ["UPI", "VISA", "MASTERCARD", "RUPAY", "NETBANKING", "COD"];

interface FooterProps {
  categories?: CategoryInfo[];
  navigation?: NavigationConfig;
}

export function Footer({
  categories = DEFAULT_CATEGORIES,
  navigation,
}: FooterProps) {
  const socials = navigation?.socialLinks ?? {
    instagram: "https://instagram.com",
    youtube: "https://youtube.com",
    x: "https://x.com",
  };
  const locationText =
    navigation?.locationText || "Lower Parel, Mumbai · Shipping Pan-India";

  return (
    <footer className="border-t border-neutral-800 bg-[#0A0A0A] text-white">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <DonkuLogo variant="light" size="lg" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-neutral-400">
              Engineered in India for fashion-conscious individuals. Architectural
              cuts, 500 GSM French terry, and zero compromises on longevity.
            </p>
            <div className="mt-6 flex items-center gap-2 text-xs text-neutral-400">
              <MapPin className="h-3.5 w-3.5 text-neutral-500" />
              <span>{locationText}</span>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <a
                href={socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="DONKU on Instagram"
                className="flex h-9 w-9 items-center justify-center border border-neutral-800 text-neutral-300 transition-colors hover:border-white hover:text-white"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href={socials.youtube}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="DONKU on YouTube"
                className="flex h-9 w-9 items-center justify-center border border-neutral-800 text-neutral-300 transition-colors hover:border-white hover:text-white"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                  <path d="m10 15 5-3-5-3v6Z" />
                </svg>
              </a>
              <a
                href={socials.x}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="DONKU on X"
                className="flex h-9 w-9 items-center justify-center border border-neutral-800 text-neutral-300 transition-colors hover:border-white hover:text-white"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Shop Categories */}
          <div className="lg:col-span-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
              Shop
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-300">
              <li>
                <Link
                  href="/categories/new-arrivals"
                  className="transition-colors hover:text-white"
                >
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link
                  href="/categories/bestsellers"
                  className="transition-colors hover:text-white"
                >
                  Bestsellers
                </Link>
              </li>
              {categories.slice(0, 5).map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="transition-colors hover:text-white"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Brand & Concierge */}
          <div className="lg:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
              Brand & Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-300">
              <li>
                <Link
                  href="/info/about"
                  className="transition-colors hover:text-white"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/info/contact"
                  className="transition-colors hover:text-white"
                >
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  href="/info/shipping"
                  className="transition-colors hover:text-white"
                >
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/info/returns"
                  className="transition-colors hover:text-white"
                >
                  Return & Exchange Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/account"
                  className="transition-colors hover:text-white"
                >
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  prefetch={false}
                  className="text-neutral-500 transition-colors hover:text-neutral-300"
                >
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Payments */}
          <div className="lg:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
              Legal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-300">
              <li>
                <Link
                  href="/info/privacy"
                  className="transition-colors hover:text-white"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/info/terms"
                  className="transition-colors hover:text-white"
                >
                  Terms & Conditions
                </Link>
              </li>
            </ul>

            <h3 className="mt-8 text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
              Accepted Payments
            </h3>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {PAYMENT_METHODS.map((method) => (
                <span
                  key={method}
                  className="border border-neutral-800 bg-neutral-900/90 px-2.5 py-1 text-[10px] font-medium tracking-[0.12em] text-neutral-300"
                >
                  {method}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-neutral-800/80 pt-8 text-xs text-neutral-500 sm:flex-row sm:items-center">
          <p>© 2026 DONKU Atelier Pvt. Ltd. All rights reserved.</p>
          <p className="uppercase tracking-[0.2em] text-[10px] text-neutral-400">
            Built Different | Made To Last
          </p>
        </div>
      </div>
    </footer>
  );
}
