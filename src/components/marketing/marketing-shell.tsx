import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { MarketingNav } from "@/components/marketing/marketing-nav";

/** Nav + footer frame for public pages. `pt` clears the floating header. */
export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-base text-foreground">
      <MarketingNav />
      <main className="pt-20">{children}</main>
      <MarketingFooter />
    </div>
  );
}
