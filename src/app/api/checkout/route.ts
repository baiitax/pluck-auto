import { getProductById } from "@/lib/catalogue";
import { isPurchasable } from "@/lib/pricing";
import { createAccountServerClient } from "@/lib/supabase/account";
import { checkoutSchema } from "@/lib/validation/schemas";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

/**
 * Server-side checkout validation (Phase 02B).
 *
 * - Prices and availability are re-validated against the catalogue server-side;
 *   the client's prices are never trusted.
 * - Items without a verified price cannot be purchased — they are converted
 *   into a quote request for availability & price confirmation.
 * - Signed-in buyers are attributed: the order carries their customer_id, and
 *   an application-layer gate refuses checkout until the profile is `verified`
 *   (migration 0007 RLS enforces the same rule at the database layer).
 * - Every order carries an `owner_key` capability secret (client-supplied,
 *   server-generated fallback) stamped on the order and its items. It is what
 *   lets the anonymous checkout session read back its own insert (the
 *   orders_read_owner RLS policy) and later append items (SEC-02A-003).
 * - No payment is processed here. Paystack integration is prepared but not
 *   simulated; orders are created in `pending_confirmation` status.
 */

type Body = {
  customer: unknown;
  items: { productId: string; quantity: number }[];
  ownerKey?: unknown;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveOwnerKey(raw: unknown): string {
  if (typeof raw === "string" && UUID_RE.test(raw)) return raw.toLowerCase();
  return crypto.randomUUID();
}

/**
 * Anon-key client that tags every request with the X-Owner-Key header so the
 * orders_read_owner RLS policy lets PostgREST return the row this request just
 * inserted (guest checkout has no session to read it back with otherwise).
 */
function getCheckoutSupabase(ownerKey: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { "X-Owner-Key": ownerKey } },
  });
}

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

  const ownerKey = resolveOwnerKey(body.ownerKey);

  // ── Buyer attribution & B2B eligibility (application-layer gate) ─────────
  // Anonymous visitors keep the guest/retail path (customer_id null). A
  // signed-in buyer with a profile MUST be verified before any commercial
  // order — otherwise refuse with an honest message instead of a generic
  // RLS error. The database enforces the same rule (orders_insert policy).
  let customerId: string | null = null;
  // Cookie-aware client tagged with the owner-key header. Two jobs: resolve
  // the signed-in buyer (eligibility gate), and — when the order is
  // attributed — perform the inserts under the buyer's OWN session, because
  // the orders_insert ownership branch is auth.uid()-based and a stateless
  // anon client has no identity to match.
  let sessionClient: Awaited<ReturnType<typeof createAccountServerClient>> = null;
  try {
    sessionClient = await createAccountServerClient({
      extraHeaders: { "X-Owner-Key": ownerKey },
    });
    if (sessionClient) {
      const { data: authData } = await sessionClient.auth.getUser();
      if (authData.user) {
        const { data: profile } = await sessionClient
          .from("customer_profiles")
          .select("id, verification_status")
          .eq("auth_user_id", authData.user.id)
          .maybeSingle();
        if (profile) {
          if (profile.verification_status !== "verified") {
            return NextResponse.json(
              {
                error:
                  "Your business account is still awaiting verification, so B2B ordering is locked. Wait for approval or contact sales — you can also complete checkout after signing out.",
                code: "buyer_not_verified",
              },
              { status: 403 },
            );
          }
          customerId = profile.id;
        }
      }
    }
  } catch {
    // Session resolution failure → treat as guest; RLS still guards attribution.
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
  // Attributed orders MUST insert under the buyer's session (auth.uid()
  // ownership branch); guest orders use the stateless anon client. Both carry
  // the X-Owner-Key header for INSERT…RETURNING read-back.
  const supabase = customerId && sessionClient ? sessionClient : getCheckoutSupabase(ownerKey);
  if (supabase) {
    try {
      const { data: order, error } = await supabase
        .from("orders")
        .insert({
          order_number: reference,
          // B2B attribution: null for guests, the verified buyer's profile
          // otherwise (both branches pass migration 0007 orders_insert RLS).
          customer_id: customerId,
          // Capability secret for this checkout session (SEC-02A-003).
          owner_key: ownerKey,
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
        // product_id is a uuid FK to products(id), but the server-side catalogue
        // validates against the bundled seed ids (e.g. "seed-jac-s5-piston-kit"),
        // which are not uuids — sending them would fail the cast and silently
        // drop every line (found by the Phase 02B acceptance probe). Store the
        // identity in product_name/part_number and leave product_id null; the
        // column is nullable by design ("on delete set null").
        const toDbProductId = (id: string) =>
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
            ? id
            : null;
        const rows = [
          ...purchasable.map((l) => ({
            order_id: order.id,
            product_id: toDbProductId(l.id),
            product_name: l.name,
            part_number: l.partNumber ?? null,
            quantity: l.quantity,
            unit_price_ngn: l.unitPrice,
            price_status: "verified",
            owner_key: ownerKey,
          })),
          ...needsQuote.map((l) => ({
            order_id: order.id,
            product_id: toDbProductId(l.id),
            product_name: l.name,
            part_number: l.partNumber ?? null,
            quantity: l.quantity,
            unit_price_ngn: null,
            price_status: "unverified",
            owner_key: ownerKey,
          })),
        ];
        const { error: itemsError } = await supabase.from("order_items").insert(rows);
        if (itemsError) {
          // Order row exists; surface the failure server-side for diagnosis.
          console.error("checkout: order_items insert failed", itemsError.message);
        }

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
