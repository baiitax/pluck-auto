import { getProductById } from "@/lib/catalogue";
import { isPurchasable } from "@/lib/pricing";
import { getServerSupabase } from "@/lib/supabase/server";
import { checkoutSchema } from "@/lib/validation/schemas";
import { NextResponse } from "next/server";

/**
 * Server-side checkout validation.
 *
 * - Prices and availability are re-validated against the catalogue server-side;
 *   the client's prices are never trusted.
 * - Items without a verified price cannot be purchased — they are converted
 *   into a quote request for availability & price confirmation.
 * - No payment is processed here. Paystack integration is prepared but not
 *   simulated; orders are created in `pending_confirmation` status.
 */

type Body = {
  customer: unknown;
  items: { productId: string; quantity: number }[];
};

const memoryOrders = new Map<
  string,
  { at: string; total: number; status: string; items: number }
>();

function orderNumber(): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate(),
  ).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PLK-${ymd}-${rand}`;
}

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body.customer);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please correct the highlighted fields.", issues: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
  }

  // ── Server-side price & availability validation ────────────────────────────
  const purchasable: { id: string; name: string; partNumber?: string; unitPrice: number; quantity: number }[] = [];
  const needsQuote: { id: string; name: string; partNumber?: string; quantity: number; reason: string }[] = [];
  const errors: string[] = [];

  for (const item of items) {
    const quantity = Math.max(1, Math.min(99, Number(item.quantity) || 1));
    const product = getProductById(item.productId);
    if (!product) {
      errors.push(`An item in your cart is no longer in the catalogue.`);
      continue;
    }
    if (product.publication === "draft") {
      errors.push(`${product.name} is not available for purchase.`);
      continue;
    }
    if (isPurchasable(product)) {
      purchasable.push({
        id: product.id,
        name: product.name,
        partNumber: product.partNumber,
        unitPrice: product.priceNgn as number,
        quantity,
      });
    } else {
      needsQuote.push({
        id: product.id,
        name: product.name,
        partNumber: product.partNumber,
        quantity,
        reason:
          product.priceStatus === "verified"
            ? "Availability not confirmed"
            : "Price not yet verified",
      });
    }
  }

  if (errors.length > 0 && purchasable.length === 0 && needsQuote.length === 0) {
    return NextResponse.json({ error: errors[0] }, { status: 400 });
  }

  const subtotal = purchasable.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const reference = orderNumber();
  const status = needsQuote.length > 0 ? "awaiting_availability" : "pending_confirmation";

  // ── Persist (Supabase when configured, otherwise in-memory dev fallback) ──
  let persistence: "supabase" | "memory" = "memory";
  const supabase = getServerSupabase();
  if (supabase) {
    try {
      const { data: order, error } = await supabase
        .from("orders")
        .insert({
          order_number: reference,
          full_name: parsed.data.fullName,
          phone: parsed.data.phone,
          email: parsed.data.email,
          address: parsed.data.address,
          state: parsed.data.state,
          city: parsed.data.city,
          delivery_option: parsed.data.deliveryOption,
          payment_method: parsed.data.paymentMethod,
          status,
          subtotal_ngn: subtotal,
          total_ngn: subtotal,
          notes: parsed.data.notes ?? null,
        })
        .select("id")
        .single();
      if (!error && order) {
        persistence = "supabase";
        const rows = [
          ...purchasable.map((l) => ({
            order_id: order.id,
            product_id: l.id,
            product_name: l.name,
            part_number: l.partNumber ?? null,
            quantity: l.quantity,
            unit_price_ngn: l.unitPrice,
            price_status: "verified",
          })),
          ...needsQuote.map((l) => ({
            order_id: order.id,
            product_id: l.id,
            product_name: l.name,
            part_number: l.partNumber ?? null,
            quantity: l.quantity,
            unit_price_ngn: null,
            price_status: "unverified",
          })),
        ];
        await supabase.from("order_items").insert(rows);

        if (needsQuote.length > 0) {
          const { data: quote } = await supabase
            .from("quotes")
            .insert({
              reference: `Q-${reference}`,
              full_name: parsed.data.fullName,
              phone: parsed.data.phone,
              email: parsed.data.email,
              notes: `Auto-created from order ${reference}: ${needsQuote
                .map((q) => `${q.name} (${q.reason})`)
                .join("; ")}`,
            })
            .select("id")
            .single();
          if (quote) {
            await supabase.from("quote_items").insert(
              needsQuote.map((q) => ({
                quote_id: quote.id,
                product_id: q.id,
                product_name: q.name,
                part_number: q.partNumber ?? null,
                quantity: q.quantity,
              })),
            );
          }
        }
      }
    } catch {
      persistence = "memory";
    }
  }

  if (persistence === "memory") {
    memoryOrders.set(reference, {
      at: new Date().toISOString(),
      total: subtotal,
      status,
      items: purchasable.length + needsQuote.length,
    });
  }

  return NextResponse.json({
    ok: true,
    orderNumber: reference,
    status,
    subtotal,
    purchasableCount: purchasable.length,
    quoteCount: needsQuote.length,
    quoteItems: needsQuote,
    persisted: persistence,
    message:
      needsQuote.length > 0
        ? `Order ${reference} received. ${needsQuote.length} item(s) need availability & price confirmation before payment.`
        : `Order ${reference} received. We'll confirm availability and contact you before payment.`,
    paymentNote:
      parsed.data.paymentMethod === "paystack"
        ? "Paystack integration is prepared but not yet enabled — no payment was processed."
        : "No payment was processed. Payment follows confirmation.",
  });
}
