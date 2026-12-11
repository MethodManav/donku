import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface DonkuLogoProps {
  variant?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  asLink?: boolean;
  className?: string;
}

const sizeMap = {
  sm: "h-9 w-auto",
  md: "h-10 sm:h-12 lg:h-[52px] w-auto",
  lg: "h-14 sm:h-16 w-auto",
};

export function DonkuLogo({
  variant = "dark",
  size = "md",
  asLink = true,
  className,
}: DonkuLogoProps) {
  const inner = (
    <span
      className={cn(
        "relative inline-flex items-center justify-center select-none",
        className
      )}
    >
      <Image
        src="/images/donku-logo.jpg"
        alt="DONKU — Built Different | Made To Last"
        width={598}
        height={217}
        priority
        className={cn(
          "object-contain transition-opacity duration-200",
          sizeMap[size],
          variant === "dark"
            ? "mix-blend-multiply"
            : "invert mix-blend-screen"
        )}
      />
    </span>
  );

  if (!asLink) return inner;

  return (
    <Link
      href="/"
      aria-label="DONKU Home"
      className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 rounded-sm"
    >
      {inner}
    </Link>
  );
}
