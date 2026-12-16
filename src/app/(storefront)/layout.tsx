import { CartDrawer } from "@/components/cart/cart-drawer";
import { PagePreloader } from "@/components/layout/page-preloader";
import { SiteFooter } from "@/components/layout/site-footer";
import { VerificationFab, WhatsAppButton } from "@/components/layout/support-widgets";
import { MobileBottomNav } from "@/components/navigation/mobile-bottom-nav";
import { SiteHeader } from "@/components/navigation/site-header";
import { ToastProvider } from "@/hooks/use-toast";
import { CartProvider } from "@/hooks/use-cart";

/**
 * Storefront chrome — header, footer, cart drawer, mobile navigation,
 * toast/cart providers and support widgets. Applied to every customer-facing
 * route via the (storefront) route group; the /admin area uses its own
 * separate layout and never renders these components.
 */
export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CartProvider>
      <ToastProvider>
        <PagePreloader />
        <SiteHeader />
        <main id="main" className="min-h-[60vh]">
          {children}
        </main>
        <SiteFooter />
        <MobileBottomNav />
        <CartDrawer />
        <WhatsAppButton />
        <VerificationFab />
      </ToastProvider>
    </CartProvider>
  );
}
