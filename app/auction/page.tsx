import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { AuctionBoard } from "@/components/AuctionBoard";
import { getAuctions, getPageHeaders } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function AuctionPage() {
  const [auctions, headers] = await Promise.all([getAuctions(), getPageHeaders()]);
  const h = headers.auction;

  return (
    <PageShell stretch minH breadcrumbs={["مناقصات و مزایدات"]}>
      <PageHero
        image={h.image || "/images/phases.png"}
        title={h.title}
        subtitle={h.subtitle}
        en={h.en}
      />
      <AuctionBoard auctions={auctions} sectionTitle={h.sectionTitle} />
    </PageShell>
  );
}
