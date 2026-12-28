import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { QuoteMark } from "@/components/QuoteMark";
import { ScalesFrame } from "@/components/ScalesFrame";
import { getManagerNoteData, getPageHeaders } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function ManagerNotePage() {
  const [{ note, pillars }, headers] = await Promise.all([
    getManagerNoteData(),
    getPageHeaders(),
  ]);
  const h = headers.managerNote;
  const n = note ?? {
    heroImage: "/images/manager.png",
    portraitImage: "/images/manager.jpg",
    fullName: "",
    shortName: "",
    role: "",
    pullquote: "",
    tags: [],
    lead: "",
    paragraphs: [],
    gratitudeText: "",
    groupCompanies: [],
    highlight: "",
    closing: "",
  };

  return (
    <PageShell stretch minH breadcrumbs={["درباره ما", "پیام مدیرعامل"]}>
      <PageHero
        image={h.image || n.heroImage}
        title={h.title}
        subtitle={h.subtitle || `سخن ${n.fullName} با سرمایه انسانی، ذی‌نفعان و همراهان شرکت پتروپالایش کنگان`}
        en={h.en}
      />

      <div className="kprc-ceo-shell">
        <section className="kprc-ceo-masthead" aria-label="معرفی و چکیده سخن مدیرعامل">
          <div className="kprc-ceo-portrait-col">
            <ScalesFrame tone="mint">
              <div className="kprc-ceo-portrait-frame">
                <img
                  alt={`${n.fullName} — مدیرعامل پتروپالایش کنگان`}
                  className="kprc-ceo-portrait-img"
                  src={n.portraitImage}
                />
              </div>
            </ScalesFrame>
            <div className="kprc-ceo-nameplate">
              <strong>{n.fullName}</strong>
              <span>{n.role}</span>
            </div>
          </div>

          <div className="kprc-ceo-quote-col">
            <div className="kprc-ceo-kicker-row">
              <span className="kprc-cert-rule" aria-hidden="true" />
              <span className="kprc-ceo-kicker">CHIEF EXECUTIVE OFFICER&apos;S MESSAGE</span>
            </div>
            <span className="kprc-ceo-quote-mark" aria-hidden="true">
              <QuoteMark />
            </span>
            <blockquote className="kprc-ceo-pullquote">{n.pullquote}</blockquote>
            <div className="kprc-ceo-tags">
              {n.tags.map((tag) => (
                <span key={tag} className="kprc-ceo-tag">
                  <i aria-hidden="true" />
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </section>

        <article className="kprc-ceo-letter" aria-label="متن کامل پیام مدیرعامل">
          <div className="kprc-ceo-bismillah">به نام خدا</div>

          <div className="kprc-ceo-prose">
            <p className="kprc-ceo-lead-p">{n.lead}</p>
            {n.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}

            <div className="kprc-ceo-gratitude">
              <p>{n.gratitudeText}</p>
              <div className="kprc-ceo-companies">
                {n.groupCompanies.map((company) => (
                  <span key={company} className="kprc-ceo-company-chip">
                    {company}
                  </span>
                ))}
              </div>
            </div>

            <div className="kprc-ceo-highlight">{n.highlight}</div>
            <p>{n.closing}</p>
          </div>

          <footer className="kprc-ceo-signoff">
            <div className="kprc-ceo-sign-identity">
              <span className="kprc-ceo-sign-regards">با احترام و سپاس</span>
              <strong className="kprc-ceo-sign-name">{n.shortName}</strong>
              <span className="kprc-ceo-sign-role">{n.role}</span>
            </div>
            <div className="kprc-ceo-crest" aria-hidden="true">
              <img src="/images/logo.png" alt="" />
              <div className="kprc-ceo-crest-text">
                <strong>پتروپالایش کنگان</strong>
                <span>KPRC · EXECUTIVE OFFICE</span>
              </div>
            </div>
          </footer>
        </article>

        <section className="kprc-ceo-pillars" aria-label="محورهای راهبردی پیام مدیرعامل">
          {pillars.map((pillar) => (
            <div key={pillar.num} className="kprc-ceo-pillar">
              <span className="kprc-ceo-pillar-num">{pillar.num}</span>
              <h3>{pillar.title}</h3>
              <p>{pillar.text}</p>
            </div>
          ))}
        </section>
      </div>
    </PageShell>
  );
}
