import { NextResponse } from "next/server";
import { queryStorefrontProducts } from "@/lib/services/storefront";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const category = (searchParams.get("category") || "").trim();
  const collection = (searchParams.get("collection") || "").trim();

  let products = queryStorefrontProducts();

  if (category && category !== "all") {
    if (category === "new-arrivals") {
      products = products.filter((p) => p.isNewArrival);
    } else if (category === "bestsellers") {
      products = products.filter((p) => p.isBestseller);
    } else {
      products = products.filter((p) => p.category === category);
    }
  }

  if (collection) {
    products = products.filter((p) => p.collection === collection);
  }

  if (q) {
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.collection.toLowerCase().includes(q) ||
        (p.gsm && p.gsm.toLowerCase().includes(q))
    );
  }

  return NextResponse.json({ products });
}
