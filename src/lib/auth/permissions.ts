export type StaffRole =
  | "super_admin"
  | "admin"
  | "product_manager"
  | "order_manager"
  | "marketing_manager"
  | "analyst";

export type AdminModule =
  | "overview"
  | "products"
  | "collections"
  | "inventory"
  | "orders"
  | "customers"
  | "returns"
  | "marketing"
  | "storefront"
  | "analytics"
  | "staff"
  | "audit";

export type ModuleAction = "read" | "write" | "delete" | "publish" | "refund" | "export";

export type PermissionMap = Partial<Record<AdminModule, ModuleAction[]>>;

export const ROLE_LABELS: Record<StaffRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  product_manager: "Product Manager",
  order_manager: "Order Manager",
  marketing_manager: "Marketing Manager",
  analyst: "Analyst",
};

export const ROLE_DEFAULT_PERMISSIONS: Record<StaffRole, PermissionMap> = {
  super_admin: {
    overview: ["read"],
    products: ["read", "write", "delete", "publish"],
    collections: ["read", "write", "delete", "publish"],
    inventory: ["read", "write"],
    orders: ["read", "write", "refund", "export"],
    customers: ["read", "write", "export"],
    returns: ["read", "write", "refund"],
    marketing: ["read", "write", "delete", "publish"],
    storefront: ["read", "write", "publish"],
    analytics: ["read", "export"],
    staff: ["read", "write", "delete"],
    audit: ["read"],
  },
  admin: {
    overview: ["read"],
    products: ["read", "write", "delete", "publish"],
    collections: ["read", "write", "delete", "publish"],
    inventory: ["read", "write"],
    orders: ["read", "write", "refund", "export"],
    customers: ["read", "write", "export"],
    returns: ["read", "write", "refund"],
    marketing: ["read", "write", "delete", "publish"],
    storefront: ["read", "write", "publish"],
    analytics: ["read", "export"],
    staff: ["read"],
    audit: ["read"],
  },
  product_manager: {
    overview: ["read"],
    products: ["read", "write", "delete", "publish"],
    collections: ["read", "write", "delete", "publish"],
    inventory: ["read", "write"],
    analytics: ["read"],
  },
  order_manager: {
    overview: ["read"],
    orders: ["read", "write", "refund", "export"],
    customers: ["read", "write", "export"],
    returns: ["read", "write", "refund"],
    inventory: ["read"],
    analytics: ["read"],
  },
  marketing_manager: {
    overview: ["read"],
    collections: ["read", "write", "publish"],
    marketing: ["read", "write", "delete", "publish"],
    storefront: ["read", "write", "publish"],
    customers: ["read"],
    analytics: ["read", "export"],
  },
  analyst: {
    overview: ["read"],
    products: ["read"],
    collections: ["read"],
    inventory: ["read"],
    orders: ["read", "export"],
    customers: ["read", "export"],
    returns: ["read"],
    marketing: ["read"],
    analytics: ["read", "export"],
    audit: ["read"],
  },
};

export function resolvePermissions(
  role: StaffRole,
  customPermissionsJson?: string | null
): PermissionMap {
  const base = ROLE_DEFAULT_PERMISSIONS[role] ?? {};
  if (!customPermissionsJson) return base;
  try {
    const parsed = JSON.parse(customPermissionsJson) as PermissionMap;
    return { ...base, ...parsed };
  } catch {
    return base;
  }
}

export function hasPermission(
  permissions: PermissionMap,
  module: AdminModule,
  action: ModuleAction = "read"
): boolean {
  const allowed = permissions[module];
  if (!allowed) return false;
  return allowed.includes(action);
}
