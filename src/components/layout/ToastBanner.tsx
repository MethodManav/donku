"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { useStore } from "@/context/store-context";

export function ToastBanner() {
  const { toast } = useStore();

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.22 }}
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-neutral-950 px-4 py-3 text-xs font-medium uppercase tracking-[0.12em] text-white shadow-xl border border-neutral-800"
          role="status"
          aria-live="polite"
        >
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>{toast}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
