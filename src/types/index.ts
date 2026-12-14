export type PublicationStatus = "draft" | "published" | "awaiting_verification";
export type AvailabilityStatus =
  | "in_stock"
  | "low_stock"
  | "on_request"
  | "out_of_stock"
  | "unknown";
export type PriceStatus = "verified" | "unverified" | "unavailable";
export type FitmentVerification = "verified" | "approximate" | "unverified";
export type ImagePermissionStatus =
  | "cleared"
  | "licensed"
  | "placeholder"
  | "pending";

export interface ProductCategory {
  slug: string;
  name: string;
  description: string;
  image?: string;
}

export interface ProductBrand {
  slug: string;
  name: string;
}

export interface VehicleMake {
  slug: string;
  name: string;
  priority?: boolean;
}

export interface VehicleModel {
  slug: string;
  makeSlug: string;
  name: string;
}

export interface VehicleVariant {
  slug: string;
  modelSlug: string;
  year?: string;
  engine?: string;
  engineCode?: string;
}

export interface ProductIdentifier {
  type: "part_number" | "supplier_sku" | "manufacturer_id" | "oem_number";
  value: string;
  verified: boolean;
}

export interface ProductMedia {
  src: string;
  alt: string;
  width: number;
  height: number;
  permission: ImagePermissionStatus;
  source?: string;
  /** Original unwatermarked asset retained internally for reprocessing. */
  originalSrc?: string;
  kind: "product" | "vehicle" | "placeholder";
}

export interface ProductFitment {
  makeSlug: string;
  modelName: string;
  years?: string[];
  engines?: string[];
  verification: FitmentVerification;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  /** Supplier's original product name — preserved verbatim. */
  supplierName: string;
  partNumber?: string;
  brandSlug?: string;
  categorySlug: string;
  description: string;
  specs: { label: string; value: string }[];
  priceNgn?: number | null;
  priceStatus: PriceStatus;
  availability: AvailabilityStatus;
  /** Estimated fulfilment — only set when verified. */
  fulfilmentEstimate?: string;
  qualityClassification?: string;
  warranty?: string;
  fitments: ProductFitment[];
  identifiers: ProductIdentifier[];
  media: ProductMedia[];
  publication: PublicationStatus;
  /** Set when the supplier record is incomplete. */
  verificationNote?: string;
  supplierSlug: string;
  createdAt: string;
  featured?: boolean;
}

export interface Supplier {
  slug: string;
  name: string;
  note: string;
}

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  partNumber?: string;
  image?: string;
  priceNgn: number | null;
  priceStatus: PriceStatus;
  availability: AvailabilityStatus;
  quantity: number;
}

export interface CompatibilityRequest {
  make: string;
  model: string;
  year?: string;
  engine?: string;
  partRequired: string;
  existingPartNumber?: string;
  contactName: string;
  phone: string;
  email?: string;
  notes?: string;
  photoUrl?: string;
}

export interface SearchResult {
  product: Product;
  score: number;
  matchedOn: string;
}
