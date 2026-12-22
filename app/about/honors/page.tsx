import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { SectionTitle } from "@/components/SectionTitle";
import { HonorsSlider } from "@/components/HonorsSlider";
import { Icon } from "@/components/Icon";
import { getHonors, getPageHeaders } from "@/lib/api";
import { asset } from "@/lib/assets";

export const dynamic = "force-dynamic";

export default async function HonorsPage() {
  const [honors, headers] = await Promise.all([getHonors(), getPageHeaders()]);
  const h = headers.honors;

  return (
    <PageShell
      stretch
      minH
      breadcrumbs={["درباره ما", "افتخارات"]}
    >
      <img
        alt=""
        className="grayscale-100 -rotate-20 absolute -right-10 top-100 w-100 opacity-20 z-0 <md:hidden"
        src="/images/honors-back.png"
      />

      <PageHero
        image={h.image || "/images/certificate-banner.png"}
        title={h.title}
        subtitle={h.subtitle}
        en={h.en}
      />

      <div className="kprc-honor-shell">
        <SectionTitle reverse>{h.sectionTitle || "تندیس‌های دریافتی شرکت پتروپالایش کنگان"}</SectionTitle>

        <HonorsSlider items={honors} />

        <div className="kprc-honor-grid">
          {honors.map((honor, idx) => (
            <article key={honor.id} className="kprc-honor-card">
              <div className="kprc-honor-plinth">
                <span className="kprc-honor-plinth-num">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <img alt={honor.title} src={asset(honor.image)} loading="lazy" />
              </div>

              <div className="kprc-honor-card-body">
                <h3 className="kprc-honor-card-title">{honor.title}</h3>
                {honor.text?.trim() ? (
                  <p className="kprc-honor-card-text">{honor.text.trim()}</p>
                ) : null}
                {honor.items && honor.items.length > 0 ? (
                  <div className="kprc-cert-values mt-auto">
                    <span className="kprc-cert-values-label">دستاورد و محور تقدیر</span>
                    <ul className="kprc-cert-values-list">
                      {honor.items.map((entry) => (
                        <li key={entry}>
                          <Icon name="checkCircle" className="kprc-cert-values-ic" />
                          <span>{entry.trim()}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
