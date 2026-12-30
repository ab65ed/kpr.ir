import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { SectionTitle } from "@/components/SectionTitle";
import { SocialTabs } from "@/components/SocialTabs";
import { getPageHeaders, getSocialFramework, getSocialResponsibilities } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function SocialPage() {
  const [items, framework, headers] = await Promise.all([
    getSocialResponsibilities(),
    getSocialFramework(),
    getPageHeaders(),
  ]);
  const h = headers.social;
  const fw = framework ?? {
    heroImage: "/images/social.png",
    heading: "",
    paragraphs: [],
    charterBadge: "",
    charterTitle: "",
    charterText: "",
  };

  return (
    <PageShell stretch minH breadcrumbs={["درباره ما", "مسئولیت اجتماعی"]}>
      <PageHero
        image={h.image || fw.heroImage}
        title={h.title}
        subtitle={h.subtitle}
        en={h.en}
      />

      <div className="kprc-port-shell">
        <SectionTitle>{h.sectionTitle || "اطلاعات پایه حوزه CSR شرکت پتروپالایش کنگان"}</SectionTitle>

        <article className="kprc-port-card kprc-csr-framework-card kprc-rv">
          <div className="kprc-ph-body">
            <div className="kprc-csr-split">
              <div className="flex flex-col gap-3">
                <div className="kprc-cert-meta">
                  <span className="kprc-cert-index">CSR FRAMEWORK</span>
                  <span className="kprc-cert-rule" aria-hidden="true" />
                </div>
                <h2 className="kprc-ph-title">{fw.heading}</h2>
                {fw.paragraphs.map((p, i) => (
                  <p key={i} className="kprc-ph-prose !text-start">
                    {p}
                  </p>
                ))}
              </div>

              <aside className="kprc-csr-plaque" aria-label="نظام‌نامه مسئولیت اجتماعی صنعت نفت">
                <span className="kprc-cert-index">{fw.charterBadge}</span>
                <h3 className="font-extrabold text-base text-primary-500 m-0 leading-7">
                  {fw.charterTitle}
                </h3>
                <p className="text-sm leading-7 kprc-text-muted m-0">
                  {fw.charterText}
                </p>
              </aside>
            </div>
          </div>
        </article>

        <SocialTabs items={items} />
      </div>
    </PageShell>
  );
}
