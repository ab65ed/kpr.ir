import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { MediaGalleryClient } from "@/components/MediaGalleryClient";
import { getMedia, getPageHeaders } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Industrial photo exhibition (/multi-media):
 * Full-width Exhibition Stage + filmstrip over coarse emerald horizon,
 * asymmetric 12-column architectural Bento grid, and cinematic Lightbox.
 */
export default async function MultiMediaPage() {
  const [media, headers] = await Promise.all([getMedia(), getPageHeaders()]);
  const h = headers.multiMedia;
  const items = media.map((m) => ({
    id: m.id,
    title: m.title,
    description: m.description ?? "",
    image: m.image,
    createdAt: m.createdAt ?? "",
  }));

  return (
    <PageShell
      stretch
      minH
      breadcrumbs={["گالری تصاویر"]}
      wrapperClass="w-full flex flex-col items-stretch min-h-dvh kprc-gal-page"
    >
      <div className="kprc-gal-hero-wrap">
        <PageHero
          image={h.image || "/images/multimedia.png"}
          title={h.title}
          subtitle={h.subtitle}
          en={h.en}
        />
      </div>

      <MediaGalleryClient
        items={items}
        en={h.en || "MEDIA GALLERY"}
        sectionTitle={h.sectionTitle || "آرشیو تصاویر مجتمع"}
      />
    </PageShell>
  );
}
