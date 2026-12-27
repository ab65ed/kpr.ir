import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { getPageHeaders, getRoutingData } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function RoutingBasisPage() {
  const [{ overview, pillars, values }, headers] = await Promise.all([
    getRoutingData(),
    getPageHeaders(),
  ]);
  const h = headers.routingBasis;
  const ov = overview ?? {
    heroImage: "/images/routing-banner.png",
    heroSubtitle: "",
    visionTitle: "",
    visionPill: "",
    missionTitle: "مأموریت ما",
    missionImage: "/images/mission.jpg",
    missionText: "",
  };

  return (
    <PageShell stretch minH gap="gap-12" breadcrumbs={["درباره ما", "ارکان جهت‌ساز"]}>
      <PageHero
        image={h.image || ov.heroImage}
        title={h.title}
        en={h.en}
        subtitle={h.subtitle || ov.heroSubtitle}
      />

      <div className="kprc-rt-shell">
        <section className="kprc-rt-vision-wrap kprc-rv" aria-label="چشم‌انداز شرکت پتروپالایش کنگان">
          <div className="kprc-rt-vision-banner">
            <span className="kprc-title-en kprc-title-en--light kprc-title-en--center" lang="en">
              STRATEGIC VISION · KPRC
            </span>
            <h2 className="kprc-rt-vision-title">{ov.visionTitle}</h2>
            <span className="kprc-rt-vision-pill">{ov.visionPill}</span>
          </div>

          <div className="kprc-rt-pillars-grid">
            {pillars.map((pillar, idx) => (
              <article key={pillar.title} className="kprc-rt-pillar-card">
                <div className="kprc-rt-pillar-head">
                  <h3>{pillar.title}</h3>
                  <span className="kprc-cert-index">{String(idx + 1).padStart(2, "0")}</span>
                </div>
                <p>{pillar.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="kprc-rt-mission kprc-rv" aria-label="مأموریت ما">
          <div className="kprc-rt-mission-media">
            <img alt="مأموریت پتروپالایش کنگان" src={ov.missionImage} loading="lazy" />
          </div>

          <div className="kprc-rt-mission-copy">
            <div className="kprc-cert-meta">
              <span className="kprc-cert-index">OUR MISSION</span>
              <span className="kprc-cert-rule" aria-hidden="true" />
            </div>
            <h2>{ov.missionTitle}</h2>
            <p className="kprc-rt-mission-text">{ov.missionText}</p>
          </div>
        </section>

        <section className="kprc-rt-values kprc-rv" aria-label="ارزش‌های سازمان">
          <div className="kprc-rt-values-head">
            <span className="kprc-title-en kprc-title-en--light" lang="en">
              CORE CORPORATE VALUES
            </span>
            <h2>ارزش‌های سازمان</h2>
          </div>

          <div className="kprc-rt-values-grid">
            {values.map((value, idx) => (
              <article key={`${value.title}-${idx}`} className="kprc-rt-val-card">
                <span className="kprc-rt-val-num">{String(idx + 1).padStart(2, "0")}</span>
                <div className="kprc-rt-val-ic">
                  <img alt={value.title} src={value.icon} loading="lazy" />
                </div>
                <p>{value.title}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
