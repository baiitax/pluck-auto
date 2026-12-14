import { getServerSupabase } from "@/lib/supabase/server";
import { compatibilityRequestSchema, contactSchema } from "@/lib/validation/schemas";
import { NextResponse } from "next/server";

/**
 * Saves compatibility / part-verification requests and general contact
 * messages. Persists to Supabase when configured; otherwise keeps an
 * in-memory record for local development (never silently dropped).
 */

const memory: { kind: string; at: string; payload: unknown }[] = [];

export async function POST(request: Request) {
  let kind: string;
  let body: unknown;
  try {
    const json = (await request.json()) as { kind?: string; payload?: unknown };
    kind = json.kind ?? "compatibility";
    body = json.payload;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (kind === "compatibility") {
    const parsed = compatibilityRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please correct the highlighted fields.", issues: parsed.error.flatten().fieldErrors },
        { status: 422 },
      );
    }
    const supabase = getServerSupabase();
    if (supabase) {
      try {
        const { error } = await supabase.from("compatibility_requests").insert({
          make: parsed.data.make,
          model: parsed.data.model,
          year: parsed.data.year || null,
          engine: parsed.data.engine || null,
          part_required: parsed.data.partRequired,
          existing_part_number: parsed.data.existingPartNumber || null,
          contact_name: parsed.data.contactName,
          phone: parsed.data.phone,
          email: parsed.data.email || null,
          notes: parsed.data.notes || null,
        });
        if (!error) {
          return NextResponse.json({
            ok: true,
            message:
              "Request received. Our team will review the fitment and contact you — typically within one business day.",
          });
        }
      } catch {
        /* fall through to memory */
      }
    }
    memory.push({ kind, at: new Date().toISOString(), payload: parsed.data });
    return NextResponse.json({
      ok: true,
      persisted: "memory",
      message:
        "Request captured (local development store — connect Supabase to persist to the database). Our team will review the fitment and contact you.",
    });
  }

  if (kind === "contact") {
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please correct the highlighted fields.", issues: parsed.error.flatten().fieldErrors },
        { status: 422 },
      );
    }
    const supabase = getServerSupabase();
    if (supabase) {
      try {
        const { data: quote } = await supabase
          .from("quotes")
          .insert({
            reference: `C-${Date.now().toString(36).toUpperCase()}`,
            full_name: parsed.data.name,
            phone: parsed.data.phone,
            email: parsed.data.email || null,
            notes: `Subject: ${parsed.data.subject}\n\n${parsed.data.message}`,
          })
          .select("id")
          .single();
        if (quote) {
          return NextResponse.json({
            ok: true,
            message: "Message received — our team will get back to you shortly.",
          });
        }
      } catch {
        /* fall through */
      }
    }
    memory.push({ kind, at: new Date().toISOString(), payload: parsed.data });
    return NextResponse.json({
      ok: true,
      persisted: "memory",
      message: "Message captured (local development store — connect Supabase to persist).",
    });
  }

  return NextResponse.json({ error: "Unknown request kind." }, { status: 400 });
}
