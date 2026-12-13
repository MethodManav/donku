"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { CartItem, Product, ProductColor, Size } from "@/types/store";

export interface PromoResult {
  valid: boolean;
  message: string;
}

interface StoreContextValue {
  cart: CartItem[];
  isHydrated: boolean;
  cartCount: number;
  subtotal: number;
  discountCode: string | null;
  discountAmount: number;
  shippingFee: number;
  freeShippingThreshold: number;
  total: number;
  isCartOpen: boolean;
  isSearchOpen: boolean;
  quickViewProduct: Product | null;
  toast: string | null;
  addToCart: (
    product: Product,
    size: Size,
    color?: ProductColor,
    quantity?: number,
    options?: { openDrawer?: boolean }
  ) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  applyDiscountCode: (code: string, email?: string) => Promise<PromoResult>;
  removeDiscountCode: () => void;
  openCart: () => void;
  closeCart: () => void;
  openSearch: () => void;
  closeSearch: () => void;
  openQuickView: (product: Product) => void;
  closeQuickView: () => void;
  showToast: (message: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = "donku_cart_v1";
const PROMO_STORAGE_KEY = "donku_promo_v1";
const FREE_SHIPPING_THRESHOLD = 2999;
const FLAT_SHIPPING_FEE = 199;

const listeners = new Set<() => void>();
const EMPTY_CART: CartItem[] = [];
let cachedCartRaw: string | null = null;
let cachedCartParsed: CartItem[] = EMPTY_CART;

function subscribeStorage(listener: () => void) {
  listeners.add(listener);
  const onStorage = () => listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function notifyStorage() {
  listeners.forEach((fn) => fn());
}

function getCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (raw !== cachedCartRaw) {
      cachedCartRaw = raw;
      const parsed = raw ? JSON.parse(raw) : EMPTY_CART;
      cachedCartParsed = Array.isArray(parsed) ? parsed : EMPTY_CART;
    }
    return cachedCartParsed;
  } catch {
    return EMPTY_CART;
  }
}

function getServerCartSnapshot(): CartItem[] {
  return EMPTY_CART;
}

function writeCartStorage(nextCart: CartItem[]) {
  try {
    const serialized = JSON.stringify(nextCart);
    cachedCartRaw = serialized;
    cachedCartParsed = nextCart;
    localStorage.setItem(CART_STORAGE_KEY, serialized);
  } catch {
    // ignore storage errors
  }
  notifyStorage();
}

interface StoredPromo {
  code: string;
  discountAmount: number;
}

let cachedPromoRaw: string | null = null;
let cachedPromoParsed: StoredPromo | null = null;

function getPromoSnapshot(): StoredPromo | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PROMO_STORAGE_KEY);
    if (raw !== cachedPromoRaw) {
      cachedPromoRaw = raw;
      if (!raw) {
        cachedPromoParsed = null;
      } else if (raw.startsWith("{")) {
        cachedPromoParsed = JSON.parse(raw) as StoredPromo;
      } else {
        cachedPromoParsed = { code: raw, discountAmount: 0 };
      }
    }
    return cachedPromoParsed;
  } catch {
    return null;
  }
}

function getServerPromoSnapshot(): StoredPromo | null {
  return null;
}

function writePromoStorage(promo: StoredPromo | null) {
  try {
    if (promo) {
      const serialized = JSON.stringify(promo);
      cachedPromoRaw = serialized;
      cachedPromoParsed = promo;
      localStorage.setItem(PROMO_STORAGE_KEY, serialized);
    } else {
      cachedPromoRaw = null;
      cachedPromoParsed = null;
      localStorage.removeItem(PROMO_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
  notifyStorage();
}

const emptySubscribe = () => () => {};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const cart = useSyncExternalStore(
    subscribeStorage,
    getCartSnapshot,
    getServerCartSnapshot
  );
  const storedPromo = useSyncExternalStore(
    subscribeStorage,
    getPromoSnapshot,
    getServerPromoSnapshot
  );
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  const addToCart = useCallback(
    (
      product: Product,
      size: Size,
      color?: ProductColor,
      quantity = 1,
      options?: { openDrawer?: boolean }
    ) => {
      const chosenColor = color ?? product.colors[0];
      const itemId = `${product.id}_${size}_${chosenColor.name}`;
      const image = chosenColor.images?.[0] ?? product.images[0];
      const current = getCartSnapshot();
      const existingIndex = current.findIndex((i) => i.id === itemId);

      let nextCart: CartItem[];
      if (existingIndex > -1) {
        nextCart = [...current];
        nextCart[existingIndex] = {
          ...nextCart[existingIndex],
          quantity: Math.min(10, nextCart[existingIndex].quantity + quantity),
        };
      } else {
        nextCart = [
          ...current,
          {
            id: itemId,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            originalPrice: product.originalPrice,
            image,
            size,
            color: chosenColor,
            quantity,
            categoryLabel: product.categoryLabel,
          },
        ];
      }

      writeCartStorage(nextCart);

      if (options?.openDrawer !== false) {
        setIsCartOpen(true);
      } else {
        showToast(`${product.name} (${size}) added to bag`);
      }
    },
    [showToast]
  );

  const removeFromCart = useCallback((itemId: string) => {
    const nextCart = getCartSnapshot().filter((item) => item.id !== itemId);
    writeCartStorage(nextCart);
  }, []);

  const updateQuantity = useCallback((itemId: string, quantity: number) => {
    const current = getCartSnapshot();
    const nextCart =
      quantity <= 0
        ? current.filter((item) => item.id !== itemId)
        : current.map((item) =>
            item.id === itemId
              ? { ...item, quantity: Math.min(10, Math.max(1, quantity)) }
              : item
          );
    writeCartStorage(nextCart);
  }, []);

  const clearCart = useCallback(() => {
    writeCartStorage([]);
    writePromoStorage(null);
  }, []);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const discountCode = storedPromo?.code ?? null;
  const discountAmount = useMemo(() => {
    if (!storedPromo || subtotal === 0) return 0;
    return Math.min(subtotal, storedPromo.discountAmount);
  }, [storedPromo, subtotal]);

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee =
    cart.length === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : FLAT_SHIPPING_FEE;
  const total = discountedSubtotal + shippingFee;

  const applyDiscountCode = useCallback(
    async (rawCode: string, email?: string): Promise<PromoResult> => {
      const code = rawCode.trim().toUpperCase();
      if (!code) {
        return { valid: false, message: "Enter a promo code." };
      }

      try {
        const current = getCartSnapshot();
        const currentSubtotal = current.reduce(
          (sum, i) => sum + i.price * i.quantity,
          0
        );
        const res = await fetch("/api/store/promo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            subtotal: currentSubtotal,
            email,
            items: current.map((i) => ({
              productId: i.productId,
              lineTotal: i.price * i.quantity,
            })),
          }),
        });
        const data = (await res.json()) as {
          valid: boolean;
          message: string;
          discountAmount: number;
        };

        if (data.valid) {
          writePromoStorage({
            code,
            discountAmount: data.discountAmount,
          });
        }
        return { valid: data.valid, message: data.message };
      } catch {
        return {
          valid: false,
          message: "Unable to verify promo code right now.",
        };
      }
    },
    []
  );

  const removeDiscountCode = useCallback(() => {
    writePromoStorage(null);
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      isHydrated,
      cartCount,
      subtotal,
      discountCode,
      discountAmount,
      shippingFee,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      total,
      isCartOpen,
      isSearchOpen,
      quickViewProduct,
      toast,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      applyDiscountCode,
      removeDiscountCode,
      openCart: () => setIsCartOpen(true),
      closeCart: () => setIsCartOpen(false),
      openSearch: () => setIsSearchOpen(true),
      closeSearch: () => setIsSearchOpen(false),
      openQuickView: (product) => setQuickViewProduct(product),
      closeQuickView: () => setQuickViewProduct(null),
      showToast,
    }),
    [
      cart,
      isHydrated,
      cartCount,
      subtotal,
      discountCode,
      discountAmount,
      shippingFee,
      total,
      isCartOpen,
      isSearchOpen,
      quickViewProduct,
      toast,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      applyDiscountCode,
      removeDiscountCode,
      showToast,
    ]
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside a StoreProvider");
  }
  return ctx;
}
