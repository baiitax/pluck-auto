import { ButtonLink } from "@/components/ui/button";
import { Compass, Search } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x flex flex-col items-center justify-center py-32 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50">
        <Compass className="h-8 w-8 text-brand-700" />
      </span>
      <p className="mt-6 font-display text-sm font-bold uppercase tracking-[0.2em] text-gold-600">
        404
      </p>
      <h1 className="mt-2 font-display text-2xl font-extrabold text-ink-950 md:text-3xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-500">
        The page you&apos;re looking for doesn&apos;t exist or has moved. Try the catalogue or search
        by part number.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/shop">
          <Search className="h-4 w-4" /> Explore Spare Parts
        </ButtonLink>
        <ButtonLink href="/" variant="outline">
          Back home
        </ButtonLink>
      </div>
      <p className="mt-8 text-xs text-ink-400">
        Or{" "}
        <Link href="/contact" className="font-semibold text-brand-700 underline">
          contact support
        </Link>{" "}
        and we&apos;ll help you find what you need.
      </p>
    </div>
  );
}
