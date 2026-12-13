import { revalidatePath, revalidateTag } from "next/cache";

export function revalidateStorefront(): void {
  try {
    revalidateTag("storefront", { expire: 0 });
    revalidatePath("/", "layout");
  } catch {
    // Ignore when executed outside Next.js request context (e.g., standalone scripts)
  }
}
