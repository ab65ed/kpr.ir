import type { CSSProperties } from "react";
import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { SectionTitle } from "@/components/SectionTitle";
import { PhaseBarsWrap } from "@/components/PhaseBarsWrap";
import { getPageHeaders, getPhases } from "@/lib/api";
import { asset } from "@/lib/assets";

export const dynamic = "force-dynamic";

function parseNumeric(raw: string): number | null {
  const cleaned = raw.replace(/,/g, "").trim();
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function normalizeSpacing(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

export default async function PhasesPage() {
  const [phases, headers] = await Promise.all([getPhases(), getPageHeaders()]);
  const h = headers.phases;

  // Derive genuine summary metrics directly from live phase tables (zero fabricated figures).
  const numericPhase = phases.find(
    (p) =>
      p.table &&
      p.table.items.length > 0 &&
      p.table.items.every((row) => parseNumeric(row.value) !== null),
  );
  const totalProductCapacity = numericPhase?.table
    ? numericPhase.table.items.reduce(
        (sum, row) => sum + (parseNumeric(row.value) ?? 0),
        0,
      )
    : 0;
  const utilityCount = phases
    .filter((p) => p.id !== numericPhase?.id)
    .reduce((sum, p) => sum + (p.table?.items.length ?? 0), 0);

  return (
    <PageShell stretch minH breadcrumbs={["درباره ما", "فازهای عملیاتی"]}>
      <PageHero
        image={h.image || "/images/phases.png"}
        title={h.title}
        subtitle={h.subtitle}
        en={h.en}
      />

      <div className="kprc-port-shell">
        <SectionTitle>{h.sectionTitle || "ساختار و ظرفیت فازهای عملیاتی مجتمع"}</SectionTitle>

        <section className="kprc-ph-kpis kprc-rv" aria-label="شاخص‌های کلیدی ظرفیت">
          <div className="kprc-ph-kpi">
            <span className="kprc-ph-kpi-label">واحدها و بخش‌های عملیاتی فعال</span>
            <span className="kprc-ph-kpi-val">
              {phases.length.toLocaleString("fa-IR")}
            </span>
            <span className="kprc-ph-kpi-unit">بخش ثبت‌شده در مجتمع کنگان</span>
          </div>

          {totalProductCapacity > 0 ? (
            <div className="kprc-ph-kpi">
              <span className="kprc-ph-kpi-label">مجموع ظرفیت اسمی محصولات</span>
              <span className="kprc-ph-kpi-val">
                {totalProductCapacity.toLocaleString("fa-IR")}
              </span>
              <span className="kprc-ph-kpi-unit">کیلوتن در سال (KTA)</span>
            </div>
          ) : null}

          {utilityCount > 0 ? (
            <div className="kprc-ph-kpi">
              <span className="kprc-ph-kpi-label">سامانه‌های تأمین یوتیلیتی</span>
              <span className="kprc-ph-kpi-val">
                {utilityCount.toLocaleString("fa-IR")}
              </span>
              <span className="kprc-ph-kpi-unit">خط مستقل برق، بخار، آب و گاز صنعتی</span>
            </div>
          ) : null}
        </section>

        {phases.map((phase, idx) => {
          const items = phase.table?.items ?? [];
          const numericValues = items.map((r) => parseNumeric(r.value));
          const isPureNumeric =
            items.length > 0 && numericValues.every((v) => v !== null);
          const maxVal = isPureNumeric
            ? Math.max(...(numericValues as number[]), 1)
            : 1;
          const sumVal = isPureNumeric
            ? (numericValues as number[]).reduce((a, b) => a + b, 0)
            : 0;

          return (
            <article key={phase.id} className="kprc-port-card kprc-rv">
              <div className="kprc-ph-body">
                <header className="kprc-ph-head-row">
                  <div className="flex flex-col gap-2">
                    <div className="kprc-cert-meta">
                      <span className="kprc-cert-index">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="kprc-cert-rule" aria-hidden="true" />
                      <span className="kprc-cert-recipient">
                        OPERATIONAL UNIT · KPRC
                      </span>
                    </div>
                    <h2 className="kprc-ph-title">{phase.title}</h2>
                  </div>

                  {items.length > 0 ? (
                    <span className="kprc-job-meta-pill">
                      {isPureNumeric
                        ? `مجموع: ${sumVal.toLocaleString("fa-IR")} کیلوتن/سال`
                        : `${items.length.toLocaleString("fa-IR")} واحد یوتیلیتی`}
                    </span>
                  ) : null}
                </header>

                {phase.text?.trim() ? (
                  <p className="kprc-ph-prose !text-start">
                    {phase.text.trim()}
                  </p>
                ) : null}

                {phase.image ? (
                  <div className="kprc-rt-mission-media rounded-2xl overflow-hidden bg-white">
                    <img
                      alt={phase.title}
                      className="w-full max-h-120 object-contain"
                      src={asset(phase.image)}
                      loading="lazy"
                    />
                  </div>
                ) : null}

                {phase.table ? (
                  <PhaseBarsWrap>
                    <div className="kprc-ph-table-caption">
                      <span>{phase.table.title}</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="kprc-ph-table">
                        <thead>
                          <tr>
                            <th className="text-start !px-6">
                              {phase.table.keyTitle}
                            </th>
                            {isPureNumeric ? (
                              <th className="kprc-ph-bar-cell">سهم ظرفیت</th>
                            ) : null}
                            <th className="text-end !px-6">
                              {phase.table.valueTitle}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((row, rIdx) => {
                            const num = numericValues[rIdx];
                            const pct =
                              isPureNumeric && num !== null
                                ? Math.max(8, Math.round((num / maxVal) * 100))
                                : 0;
                            return (
                              <tr key={`${phase.id}-${rIdx}`}>
                                <td className="text-start !px-6 text-primary-500">
                                  {row.key}
                                </td>
                                {isPureNumeric ? (
                                  <td className="kprc-ph-bar-cell">
                                    <div className="kprc-ph-bar-track">
                                      <div
                                        className="kprc-ph-bar-fill"
                                        style={
                                          {
                                            width: `${pct}%`,
                                            "--bar-delay": `${rIdx * 110}ms`,
                                          } as CSSProperties
                                        }
                                      />
                                    </div>
                                  </td>
                                ) : null}
                                <td className="text-end !px-6" dir="ltr">
                                  {isPureNumeric && num !== null
                                    ? num.toLocaleString("en-US")
                                    : normalizeSpacing(row.value)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </PhaseBarsWrap>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </PageShell>
  );
}
