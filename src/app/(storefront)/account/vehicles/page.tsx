import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Car, Warehouse } from "lucide-react";
import { AccountNav } from "@/components/account/account-nav";
import { SignOutButton } from "@/components/account/sign-out-button";
import { VehicleForm } from "@/components/account/vehicle-form";
import { VehicleRemoveButton } from "@/components/account/vehicle-remove-button";
import { createAccountServerClient, getCurrentBuyer } from "@/lib/supabase/account";

export const metadata: Metadata = {
  title: "My vehicles",
  description: "Your garage — saved vehicles for faster fitment matches.",
};

type VehicleRow = {
  id: string;
  make: string;
  model: string;
  year: string | null;
  engine: string | null;
  created_at: string;
};

type MakeRow = { id: string; name: string; vehicle_models: { name: string }[] | null };

/**
 * Buyer garage. Rows are owner-scoped by customer_vehicles_self (0001);
 * makes/models are public catalogue reads for the dependent picker.
 */
export default async function AccountVehiclesPage() {
  const buyer = await getCurrentBuyer();
  if (buyer.status === "unconfigured") {
    return (
      <div className="container-x pb-24 pt-28 md:pt-36">
        <div className="mx-auto max-w-lg rounded-xl border border-amber-300 bg-amber-50 p-6 text-center">
          <h1 className="font-display text-xl font-extrabold text-amber-900">
            Database not configured
          </h1>
        </div>
      </div>
    );
  }
  if (buyer.status === "signed_out") redirect("/account/login");

  const supabase = await createAccountServerClient();

  let vehicles: VehicleRow[] = [];
  let makes: MakeRow[] = [];
  let loadError: string | null = null;

  if (supabase) {
    const [vehiclesRes, makesRes] = await Promise.all([
      supabase
        .from("customer_vehicles")
        .select("id, make, model, year, engine, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("vehicle_makes")
        .select("id, name, vehicle_models(name)")
        .order("name"),
    ]);
    if (vehiclesRes.error || makesRes.error) {
      loadError = vehiclesRes.error?.message ?? makesRes.error?.message ?? "Query failed.";
    } else {
      vehicles = (vehiclesRes.data ?? []) as unknown as VehicleRow[];
      makes = (makesRes.data ?? []) as unknown as MakeRow[];
    }
  }

  const makeOptions = makes.map((m) => ({
    id: m.id,
    name: m.name,
    models: (m.vehicle_models ?? []).map((mod) => mod.name).sort(),
  }));

  return (
    <div className="container-x pb-24 pt-28 md:pt-36">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-3xl">
            My vehicles
          </h1>
          <p className="mt-1.5 text-sm text-ink-500">
            {vehicles.length} vehicle(s) in your garage — saved vehicles speed up fitment matches
            at checkout and in part verification.
          </p>
        </div>
        <SignOutButton />
      </div>

      <div className="mt-6">
        <AccountNav />
      </div>

      {loadError && (
        <p className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700">
          {loadError}
        </p>
      )}

      <section className="surface-card p-5 md:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Car className="h-5 w-5 text-brand-700" />
          <h2 className="font-display text-base font-extrabold text-ink-950">Add a vehicle</h2>
        </div>
        <VehicleForm makes={makeOptions} />
        {!buyer.profile && (
          <p className="mt-3 rounded-lg bg-gold-50 px-4 py-2.5 text-[12.5px] font-medium text-gold-800">
            Tip: complete your business profile first — vehicles attach to your buyer profile.
          </p>
        )}
      </section>

      <section className="surface-card mt-6 p-5 md:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Warehouse className="h-5 w-5 text-brand-700" />
          <h2 className="font-display text-base font-extrabold text-ink-950">Garage</h2>
        </div>

        {vehicles.length === 0 ? (
          <div className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-5 py-8 text-center">
            <Warehouse className="mx-auto h-6 w-6 text-ink-400" />
            <p className="mt-2 text-sm font-semibold text-ink-700">No vehicles saved yet</p>
            <p className="mt-1 text-[13px] text-ink-500">
              Add your make and model above to get fitment-aware part suggestions.
            </p>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {vehicles.map((v) => (
              <li
                key={v.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border-subtle bg-ink-50/40 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-bold text-ink-900">
                    {v.make} {v.model}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-ink-500">
                    {[v.year, v.engine].filter(Boolean).join(" · ") || "Year & engine not set"}
                  </p>
                </div>
                <VehicleRemoveButton vehicleId={v.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
