import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] leading-none",
  {
    variants: {
      variant: {
        default: "bg-neutral-950 text-white",
        light: "bg-white/95 text-neutral-950 border border-neutral-200/80",
        stone: "bg-[#F4F3F0] text-neutral-900 border border-neutral-200",
        sale: "bg-neutral-950 text-white",
        outline: "border border-neutral-300 text-neutral-700 bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
