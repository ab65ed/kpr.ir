import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { AuctionBoard } from "@/components/AuctionBoard";
import { getAuctions } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function AuctionPage() {
  const auctions = await getAuctions();

  return (
    <PageShell stretch minH breadcrumbs={["مناقصات و مزایدات"]}>
      <PageHero
        image="/images/multimedia.png"
        title="مناقصات و مزایدات"
        subtitle="فهرست آگهی‌های رسمی مناقصه و مزایده شرکت پتروپالایش کنگان"
        en="Tenders & Auctions"
      />
      <AuctionBoard auctions={auctions} />
    </PageShell>
  );
}
