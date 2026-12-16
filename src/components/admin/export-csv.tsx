"use client";

import { Download } from "lucide-react";

export type CsvColumn<T> = {
  header: string;
  value: (row: T) => string;
};

/** Client-side CSV export for the caller's own on-screen rows. */
export function ExportCsvButton<T>({
  rows,
  columns,
  filename,
  label = "Export CSV",
}: {
  rows: T[];
  columns: CsvColumn<T>[];
  filename: string;
  label?: string;
}) {
  function exportCsv() {
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [
      columns.map((c) => escape(c.header)).join(","),
      ...rows.map((row) => columns.map((c) => escape(c.value(row))).join(",")),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={exportCsv}
      disabled={rows.length === 0}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3.5 text-[12.5px] font-bold text-ink-700 transition hover:border-ink-300 hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Download aria-hidden className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

type PriceLedgerRow = {
  id: string;
  price_ngn: number;
  observed_at: string;
  supplier_products: { supplier_sku: string; supplier_product_name: string } | null;
};

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

/**
 * Ledger export — server pages can't pass column functions across the RSC
 * boundary, so the price columns live here, in the client.
 */
export function PriceLedgerExport({
  rows,
  supplierName,
}: {
  rows: PriceLedgerRow[];
  supplierName: string;
}) {
  const columns: CsvColumn<PriceLedgerRow>[] = [
    { header: "Product", value: (r) => r.supplier_products?.supplier_product_name ?? "" },
    { header: "SKU", value: (r) => r.supplier_products?.supplier_sku ?? "" },
    { header: "Unit cost NGN", value: (r) => String(r.price_ngn) },
    { header: "Observed", value: (r) => formatWhen(r.observed_at) },
  ];
  return (
    <ExportCsvButton
      rows={rows}
      columns={columns}
      filename={`${supplierName.toLowerCase().replace(/\s+/g, "-")}-price-ledger.csv`}
    />
  );
}
