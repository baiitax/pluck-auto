"use server";

import { revalidatePath } from "next/cache";
import { createAdminServerClient } from "@/lib/admin/auth";
import { getSupplierContext } from "@/lib/admin/supplier";

export type ProductResult = { ok: boolean; error?: string };

const MAX_SKU = 64;
const MAX_NAME = 160;
const MAX_PART = 64;

function revalidateSupplier() {
  revalidatePath("/admin/supplier");
  revalidatePath("/admin/supplier/products");
  revalidatePath("/admin/supplier/prices");
}

/** Friendly text for database errors raised by RLS, triggers and constraints. */
function friendlyError(message: string): string {
  if (message.includes("supplier_product_has_prices")) {
    return "This product has recorded prices, so it can't be deleted — the cost ledger is append-only. Remove its price entries first (an administrator can).";
  }
  if (message.includes("supplier_products_mapping_locked")) {
    return "Only pending rows can change their catalogue suggestion — ask procurement to reopen the mapping.";
  }
  if (message.includes("supplier_products_write_forbidden")) {
    return "That field can't be changed from the supplier portal.";
  }
  if (message.includes("duplicate key value") || message.includes("23505")) {
    return "That SKU already exists on your supplier account.";
  }
  if (message.includes("23503")) {
    return "That catalogue product no longer exists.";
  }
  if (message.includes("row-level security") || message.includes("42501")) {
    return "You can only change products on your own supplier account.";
  }
  return message;
}

async function readyContext() {
  const ctx = await getSupplierContext();
  if (ctx.kind !== "ready") {
    return { ok: false as const, error: "Your session expired — sign in again." };
  }
  if (!ctx.supplier) {
    return { ok: false as const, error: "No supplier record is linked to this login." };
  }
  const supplier = ctx.supplier;
  const supabase = await createAdminServerClient();
  if (!supabase) return { ok: false as const, error: "Database is not configured." };
  return { ok: true as const, supplier, supabase };
}

type Fields = {
  sku: string;
  name: string;
  part: string | null;
  suggestion: string | null;
};

function readFields(formData: FormData):
  | { ok: true; fields: Fields }
  | { ok: false; error: string } {
  const sku = String(formData.get("supplier_sku") ?? "").trim();
  const name = String(formData.get("supplier_product_name") ?? "").trim();
  const partRaw = String(formData.get("supplier_part_number") ?? "").trim();
  const suggestionRaw = String(formData.get("canonical_product_id") ?? "").trim();

  if (!sku) return { ok: false, error: "Enter a SKU." };
  if (sku.length > MAX_SKU) return { ok: false, error: `SKU must be ${MAX_SKU} characters or fewer.` };
  if (!name) return { ok: false, error: "Enter a product name." };
  if (name.length > MAX_NAME) return { ok: false, error: `Product name must be ${MAX_NAME} characters or fewer.` };
  if (partRaw.length > MAX_PART) return { ok: false, error: `Part number must be ${MAX_PART} characters or fewer.` };

  return {
    ok: true,
    fields: {
      sku,
      name,
      part: partRaw || null,
      suggestion: suggestionRaw || null,
    },
  };
}

/** Add a new SKU to THIS supplier's catalogue (always starts as pending). */
export async function addSupplierProduct(formData: FormData): Promise<ProductResult> {
  const ready = await readyContext();
  if (!ready.ok) return { ok: false, error: ready.error };
  const parsed = readFields(formData);
  if (!parsed.ok) return { ok: false, error: parsed.error };

  const { supplier, supabase } = ready;
  const { error } = await supabase.from("supplier_products").insert({
    supplier_id: supplier.id,
    supplier_sku: parsed.fields.sku,
    supplier_product_name: parsed.fields.name,
    supplier_part_number: parsed.fields.part,
    canonical_product_id: parsed.fields.suggestion,
    // review_status defaults to 'pending' — RLS also rejects anything else.
  });

  if (error) return { ok: false, error: friendlyError(error.message) };

  revalidateSupplier();
  return { ok: true };
}

/** Edit identity fields and/or the catalogue suggestion of an owned row. */
export async function updateSupplierProduct(formData: FormData): Promise<ProductResult> {
  const ready = await readyContext();
  if (!ready.ok) return { ok: false, error: ready.error };
  const parsed = readFields(formData);
  if (!parsed.ok) return { ok: false, error: parsed.error };

  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { ok: false, error: "Missing product id." };

  const { supplier, supabase } = ready;

  const { data: existing, error: ownError } = await supabase
    .from("supplier_products")
    .select("id")
    .eq("id", id)
    .eq("supplier_id", supplier.id)
    .maybeSingle();
  if (ownError) return { ok: false, error: friendlyError(ownError.message) };
  if (!existing) return { ok: false, error: "That product is not on your supplier account." };

  const { error } = await supabase
    .from("supplier_products")
    .update({
      supplier_sku: parsed.fields.sku,
      supplier_product_name: parsed.fields.name,
      supplier_part_number: parsed.fields.part,
      canonical_product_id: parsed.fields.suggestion,
    })
    .eq("id", id)
    .eq("supplier_id", supplier.id);

  if (error) return { ok: false, error: friendlyError(error.message) };

  revalidateSupplier();
  return { ok: true };
}

/** Delete an owned row — blocked by trigger when price history exists. */
export async function deleteSupplierProduct(formData: FormData): Promise<ProductResult> {
  const ready = await readyContext();
  if (!ready.ok) return { ok: false, error: ready.error };

  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { ok: false, error: "Missing product id." };

  const { supplier, supabase } = ready;

  const { data: existing, error: ownError } = await supabase
    .from("supplier_products")
    .select("id")
    .eq("id", id)
    .eq("supplier_id", supplier.id)
    .maybeSingle();
  if (ownError) return { ok: false, error: friendlyError(ownError.message) };
  if (!existing) return { ok: false, error: "That product is not on your supplier account." };

  const { error } = await supabase
    .from("supplier_products")
    .delete()
    .eq("id", id)
    .eq("supplier_id", supplier.id);

  if (error) return { ok: false, error: friendlyError(error.message) };

  revalidateSupplier();
  return { ok: true };
}
