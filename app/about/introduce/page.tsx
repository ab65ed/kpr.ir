import Image from "next/image";
import "./introduce.css";
import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { ShareholderDiagram } from "@/components/ShareholderDiagram";
import { GroupStructureDiagram } from "@/components/GroupStructureDiagram";
import { IntroMapPanel } from "@/components/IntroMapPanel";
import { IdentityDossier } from "@/components/IdentityDossier";
import { getIntroduceData, getPageHeaders } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function IntroducePage() {
  const [{ overview, phases, milestones, identity }, headers] = await Promise.all([
    getIntroduceData(),
    getPageHeaders(),
  ]);
  const h = headers.introduce;
  const ov = overview ?? {
    heroImage: "/images/introduce-banner.jpg",
    aboutImage: "/images/introduce-about.png",
    locationTitle: "",
    locationSub: "",
    subtitle: "",
    lead: "",
    paragraphs: [],
    feedstockStat: "",
    feedstockUnit: "",
    feedstockText: "",
    exportText: "",
    exportImage: "/images/introduce-info.png?v=1",
    valueChainImage: "/images/introduce-chart.fa.png",
    companiesImage: "/images/companies.jpg",
  };

  return (
    <PageShell gap="gap-12" stretch minH breadcrumbs={["درباره ما", "معرفی شرکت"]}>
      <PageHero
        image={h.image || ov.heroImage}
        title={h.title}
        subtitle={h.subtitle}
        en={h.en}
      />

      <div className="kprc-intro-shell">
        <section className="kprc-intro-overview">
          <div className="kprc-intro-overview-copy">
            <div className="kprc-intro-sec-head">
              <span className="kprc-intro-kicker" lang="en">ABOUT KPRC</span>
              <div className="kprc-display">
                <h2 className="kprc-display-title">
                  پتروپالایش <em>کنگان</em>
                </h2>
                {ov.subtitle ? <p className="kprc-display-sub">{ov.subtitle}</p> : null}
              </div>
            </div>

            {ov.lead ? <p className="kprc-intro-lead-p">{ov.lead}</p> : null}
            {ov.paragraphs.filter(Boolean).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <IntroMapPanel
            locationTitle={ov.locationTitle}
            locationSub={ov.locationSub}
            feedstockStat={ov.feedstockStat}
            feedstockUnit={ov.feedstockUnit}
          />
        </section>

        {ov.feedstockText || ov.feedstockStat ? (
        <section className="kprc-intro-callout-photo kprc-intro-feedstock">
          <svg className="kprc-intro-feedstock-schematic" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
            <g stroke="rgba(255,255,255,0.10)" strokeWidth="1">
              <path d="M0 80H1200M0 160H1200M0 240H1200M150 0V320M300 0V320M450 0V320M600 0V320" />
            </g>
            <circle cx="210" cy="160" r="96" stroke="rgba(110,231,183,0.35)" strokeWidth="1" />
            <circle cx="210" cy="160" r="64" stroke="rgba(110,231,183,0.22)" strokeWidth="1" />
            <path d="M210 64V256M114 160H306" stroke="rgba(110,231,183,0.22)" strokeWidth="1" />
          </svg>
          <div className="kprc-intro-feedstock-copy">
            <span className="kprc-title-en kprc-title-en--light" lang="en">PHASE 12 · SOUTH PARS</span>
            <h3>ظرفیت خوراک فاز ۱۲ پارس جنوبی</h3>
            <p>{ov.feedstockText}</p>
          </div>
          {ov.feedstockStat ? (
            <div className="kprc-intro-feedstock-stat">
              <strong>{ov.feedstockStat}</strong>
              {ov.feedstockUnit ? <span>{ov.feedstockUnit}</span> : null}
            </div>
          ) : null}
        </section>
        ) : null}

        {phases.length > 0 ? (
        <section className="kprc-intro-phases-sec flex flex-col gap-6">
          <div className="kprc-intro-sec-head">
            <span className="kprc-title-en" lang="en">Development Phases</span>
            <h3 className="kprc-intro-sec-title">فازهای توسعه پتروپالایش کنگان</h3>
          </div>

          <div className="kprc-intro-phases">
            {phases.map((phase, phaseIdx) => (
              <article key={`${phase.num}-${phase.title}-${phaseIdx}`} className="kprc-intro-phase-card">
                <div className="kprc-intro-phase-media">
                  {phase.image ? (
                    <Image alt="" aria-hidden="true" src={phase.image} fill sizes="(max-width: 960px) 100vw, 50vw" />
                  ) : null}
                  <span className="kprc-intro-phase-pill">
                    <i aria-hidden="true" />
                    {phase.title}
                  </span>
                </div>
                <div className="kprc-intro-phase-body">
                  <div className="kprc-cert-meta">
                    <span className="kprc-cert-index">{phase.num}</span>
                    <span className="kprc-cert-rule" aria-hidden="true" />
                    <span className="kprc-cert-recipient">{phase.title}</span>
                  </div>
                  <h4>{phase.badge}</h4>
                  <p>{phase.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
        ) : null}

        {milestones.length > 0 ? (
        <section className="kprc-intro-roadmap-sec flex flex-col gap-6">
          <div className="kprc-intro-sec-head">
            <span className="kprc-title-en" lang="en">Milestones</span>
            <h3 className="kprc-intro-sec-title">مسیر پروژه</h3>
          </div>

          <div className="kprc-intro-roadmap">
            {milestones.map((item, idx) => (
              <article key={`${item.title}-${idx}`} className="kprc-intro-milestone">
                <div className="kprc-intro-milestone-top">
                  <span className="kprc-cert-index">{String(idx + 1).padStart(2, "0")}</span>
                  <span className="kprc-intro-milestone-date">{item.date}</span>
                </div>
                <h4>{item.title}</h4>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>
        ) : null}

        {ov.exportText ? (
        <section className="kprc-intro-export-banner kprc-intro-export shadow-xl">
          <svg className="kprc-intro-export-schematic" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="kprc-export-route" x1="120" y1="0" x2="600" y2="0" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFFFFF" stopOpacity="0.9" />
                <stop offset="0.55" stopColor="#6EE7B7" stopOpacity="0.75" />
                <stop offset="1" stopColor="#6EE7B7" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g stroke="rgba(255,255,255,0.10)" strokeWidth="1">
              <path d="M0 85H1200M0 170H1200M0 255H1200M200 0V340M400 0V340M600 0V340M800 0V340M1000 0V340" />
            </g>
            <path d="M560 300C440 300 360 150 220 150H120" stroke="url(#kprc-export-route)" strokeWidth="2" />
            <circle cx="220" cy="150" r="5" fill="#6EE7B7" />
            <circle cx="120" cy="150" r="5" fill="#FFFFFF" />
            <path d="M138 142L120 150L138 158" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="kprc-intro-export-copy">
            <span className="kprc-title-en kprc-title-en--light" lang="en">
              EXPORT &amp; ECONOMIC IMPACT
            </span>
            <h3>ظرفیت صادراتی و توسعه اقتصادی</h3>
            <p>{ov.exportText}</p>
          </div>
        </section>
        ) : null}

        <section className="kprc-intro-exhibit">
          <div className="kprc-intro-sec-head">
            <span className="kprc-title-en" lang="en">SHAREHOLDERS · OWNERSHIP STRUCTURE</span>
            <h3 className="kprc-intro-sec-title">ساختار سهامداران پتروپالایش کنگان</h3>
          </div>
          <ShareholderDiagram />
        </section>

        <section className="kprc-intro-exhibit">
          <div className="kprc-intro-sec-head">
            <span className="kprc-title-en" lang="en">GROUP &amp; PARTNERS</span>
            <h3 className="kprc-intro-sec-title">شرکت‌های همکار و ساختار مجموعه</h3>
          </div>
          <GroupStructureDiagram />
        </section>

        <IdentityDossier rows={identity} />
      </div>
    </PageShell>
  );
}
