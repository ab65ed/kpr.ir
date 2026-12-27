import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { getMedia, getPageHeaders } from "@/lib/api";
import { asset } from "@/lib/assets";
import { formatJalali } from "@/lib/jalali";

export const dynamic = "force-dynamic";

/**
 * Media gallery — REA port of odcc.ir/media/gallery (2026-11-30):
 * 3:2 featured grid (lead item spanning both columns, desaturated
 * secondary tiles that bloom to colour on hover) + a 3-column listing
 * with dark veil/gallery glyph that clear on hover. KPRC media content
 * is kept; the reference styling contract is reproduced.
 */
export default async function MultiMediaPage() {
  const [media, headers] = await Promise.all([getMedia(), getPageHeaders()]);
  const h = headers.multiMedia;
  const items = [...media].reverse();
  const featured = items.slice(0, 5);
  const listing = items;

  return (
    <PageShell
      stretch
      minH
      breadcrumbs={["گالری تصاویر"]}
      wrapperClass="w-full flex flex-col gap-12 items-stretch min-h-dvh p-6 <md:p-2 odcc-gallery-shell"
    >
      <PageHero
        image={h.image || "/images/multimedia.png"}
        title={h.title}
        subtitle={h.subtitle}
        en={h.en}
      />

      <div className="flex flex-col items-stretch gap-8">
        <div className="flex flex-col gap-3">
          <span className="kprc-title-en" lang="en">{h.en || "Gallery"}</span>
          <h3 className="m-0 font-extrabold text-3xl text-primary-500 <md:text-2xl">
            {h.sectionTitle || "آرشیو تصاویر مجتمع"}
          </h3>
        </div>

        {/* featured grid — first image spans the full width */}
        <div className="odcc-gallery-featured-wrapper">
          <div className="odcc-gallery-featured-grid">
            {featured.map((item, index) => (
              <a
                key={item.id}
                className={`odcc-gallery-feature-item${index === 0 ? " is-lead" : ""}`}
                href={asset(item.image)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div className="odcc-gallery-feature-img">
                  <img src={asset(item.image)} alt={item.title} loading="lazy" />
                </div>
                <div className="odcc-gallery-feature-info">
                  <p>{item.title}</p>
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* listing grid — 3 columns, veil + glyph clear on hover */}
        <div className="odcc-gallery-listing-wrapper">
          <div className="odcc-gallery-list-grid">
            {listing.map((item) => (
              <a
                key={item.id}
                className="odcc-gallery-list-item"
                href={asset(item.image)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div className="odcc-gallery-list-img">
                  <img src={asset(item.image)} alt={item.title} loading="lazy" />
                </div>
                <div className="odcc-gallery-list-info">
                  <p className="odcc-gallery-date">{formatJalali(item.createdAt)}</p>
                  <h3 className="odcc-gallery-title">{item.title}</h3>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
