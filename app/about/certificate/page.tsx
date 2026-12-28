import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { CertificateSlider } from "@/components/CertificateSlider";
import { ScalesFrame } from "@/components/ScalesFrame";
import { Icon } from "@/components/Icon";
import { getCertificates, getPageHeaders } from "@/lib/api";
import { asset } from "@/lib/assets";

export const dynamic = "force-dynamic";

export default async function CertificatePage() {
  const [certificates, headers] = await Promise.all([getCertificates(), getPageHeaders()]);
  const h = headers.certificate;

  return (
    <PageShell
      stretch
      minH
      relative
      breadcrumbs={["درباره ما", "گواهینامه‌ها و جوایز"]}
    >
      <img
        alt=""
        className="grayscale-100 -rotate-20 absolute left-0 transform -translate-x-10 top-100 w-100 opacity-20 z-0 <md:hidden"
        src="/images/certificate-back.png"
      />
      <img
        alt=""
        className="grayscale-100 absolute right-0 bottom-150 w-100 opacity-20 z-0 <md:hidden"
        src="/images/certificate-back.png"
      />

      <PageHero
        image={h.image || "/images/certificate-banner.png"}
        title={h.title}
        subtitle={h.subtitle}
        en={h.en}
      />

      <CertificateSlider items={certificates} />

      <div className="flex flex-col items-stretch gap-8 max-w-240 z-1 self-center">
        {certificates.map((item, idx) => (
          <article
            key={item.id}
            className="kprc-cert-card p-6 flex flex-wrap items-center even:flex-row-reverse <md:p-4"
          >
            <div className="kprc-cert-media grow-1 basis-50">
              <ScalesFrame tone="brand" className="kprc-hash-frame--tight">
                <div className="kprc-cert-media-frame">
                  <img
                    alt={item.title}
                    className="absolute inset-0 w-full h-full object-contain bg-white"
                    src={asset(item.image)}
                  />
                </div>
              </ScalesFrame>
            </div>
            <div className="kprc-cert-content grow-2 basis-100">
              <header className="kprc-cert-head">
                <div className="kprc-cert-meta">
                  <span className="kprc-cert-index">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="kprc-cert-rule" aria-hidden="true" />
                  {item.description?.trim() ? (
                    <span className="kprc-cert-recipient">
                      {item.description.trim()}
                    </span>
                  ) : null}
                </div>
                <h3 className="kprc-cert-title">{item.title}</h3>
                {item.subtitle?.trim() ? (
                  <p className="kprc-cert-subtitle">{item.subtitle.trim()}</p>
                ) : null}
              </header>

              {item.text?.trim() ? (
                <p className="kprc-cert-body">{item.text.trim()}</p>
              ) : null}

              {item.items && item.items.length > 0 ? (
                <div className="kprc-cert-values">
                  <span className="kprc-cert-values-label">ارزش‌های سازمان</span>
                  <ul className="kprc-cert-values-list">
                    {item.items.map((entry) => (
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
    </PageShell>
  );
}
