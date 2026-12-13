import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.24em] text-neutral-400">
        404 · Page Not Found
      </p>
      <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold uppercase tracking-tight text-neutral-950 sm:text-4xl">
        Piece Not in Archive
      </h1>
      <p className="mt-3 text-sm text-neutral-600">
        The drop or page you are looking for has moved or is no longer
        available.
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/">
          <Button variant="primary" size="lg">
            Back to Home
          </Button>
        </Link>
        <Link href="/categories/all">
          <Button variant="outline" size="lg">
            Shop Catalog
          </Button>
        </Link>
      </div>
    </div>
  );
}
