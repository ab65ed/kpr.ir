import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { SectionTitle } from "@/components/SectionTitle";
import { Icon } from "@/components/Icon";
import { getElectronicServices, getPageHeaders } from "@/lib/api";
import { asset } from "@/lib/assets";

export const dynamic = "force-dynamic";

export default async function EServicePage() {
  const [services, headers] = await Promise.all([getElectronicServices(), getPageHeaders()]);
  const h = headers.eService;

  return (
    <PageShell stretch minH breadcrumbs={["خدمات الکترونیک"]}>
      <PageHero
        image={h.image || "/images/e-service.png"}
        title={h.title}
        subtitle={h.subtitle}
        en={h.en}
      />

      <div className="kprc-port-shell">
        <section className="kprc-es-portals-sec flex flex-col gap-6 kprc-rv" aria-label="درگاه‌های خدمات الکترونیک">
          <div className="kprc-es-grid">
            {services.map((item, idx) => (
              <a
                key={item.id}
                href={item.link || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="kprc-es-card"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="kprc-cert-index">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="kprc-job-meta-pill">
                    ورود به سامانه
                    <Icon name="arrowLeft" className="w-3.5 h-3.5 kprc-arrow-nudge" />
                  </span>
                </div>
                {item.icon ? (
                  <div className="kprc-es-icon-tile">
                    <img
                      src={asset(item.icon)}
                      alt={item.title}
                      className="w-full h-full object-contain"
                      loading="lazy"
                    />
                  </div>
                ) : null}
                <h2 className="font-extrabold text-lg text-primary-500 m-0">
                  {item.title}
                </h2>
                {item.description ? (
                  <p className="text-sm leading-7 kprc-text-muted m-0">
                    {item.description}
                  </p>
                ) : null}
              </a>
            ))}
          </div>
        </section>

        <section className="kprc-es-reqs-sec flex flex-col gap-6 kprc-rv" aria-label="الزامات دسترسی به حساب کاربری">
          <SectionTitle>{h.sectionTitle || "الزامات دسترسی به حساب کاربری"}</SectionTitle>
          <p className="text-start kprc-text-muted font-medium m-0">
            برای دسترسی به حساب کاربری خود در هر بخش به موارد زیر نیاز خواهید داشت
          </p>

          <div className="kprc-es-req-grid">
            {services.map((item, idx) => (
              <article key={`${item.id}-detail`} className="kprc-port-card">
                <div className="p-6 flex flex-col gap-5 h-full">
                  <div className="flex items-center gap-3">
                    {item.icon ? (
                      <div className="kprc-es-icon-tile !w-13 !h-13 shrink-0">
                        <img
                          src={asset(item.icon)}
                          alt={item.title}
                          className="w-full h-full object-contain"
                          loading="lazy"
                        />
                      </div>
                    ) : null}
                    <div className="flex flex-col gap-0.5">
                      <span className="kprc-cert-index">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <h3 className="font-extrabold text-base text-primary-500 m-0">
                        {item.title}
                      </h3>
                    </div>
                  </div>

                  {item.items?.length ? (
                    <ul className="flex flex-col gap-3 list-none p-0 m-0 flex-1">
                      {item.items.map((entry, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-sm leading-7 text-black-500"
                        >
                          <Icon
                            name="checkCircle"
                            className="text-primary-200 shrink-0 w-4 h-4 mt-1.5"
                          />
                          <span>{entry}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {item.link ? (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="kprc-job-cta self-start mt-1"
                    >
                      <span>ورود به {item.title}</span>
                      <Icon name="arrowLeft" className="w-4 h-4 kprc-arrow-nudge" />
                    </a>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
