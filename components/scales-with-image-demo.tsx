import Link from "next/link";
import { Icon } from "@/components/Icon";
import { QuoteMark } from "@/components/QuoteMark";
import { Scales } from "@/components/ui/scales";

export interface CeoHighlightNote {
  fullName?: string;
  role?: string;
  pullquote?: string;
  lead?: string;
}

const DEFAULT_NOTE: Required<CeoHighlightNote> = {
  fullName: "جناب آقای دکتر سید جواد فلاحیان",
  role: "مدیرعامل شرکت پتروپالایش کنگان (سهامی خاص)",
  pullquote:
    "«پتروپالایش کنگان امروز فقط یک نام در صنعت نیست؛ نمادی است از تلاش، تعهد و ایمان جمعی که باور دارند هیچ قله‌ای دست‌نیافتنی نیست، اگر با هم باشیم.»",
  lead: "شرکت پتروپالایش از نخستین روز، هدفش ساختن آینده‌ای درخشان برای صنعت انرژی ایران بود.",
};

export default function ScalesWithImageDemo({
  note,
}: {
  note?: CeoHighlightNote | null;
}) {
  const n = { ...DEFAULT_NOTE, ...(note ?? {}) };

  return (
    <section className="kprc-home-ceo-section" aria-label="چکیده سخن مدیرعامل">
      <div className="kprc-home-ceo-shell">
        <div className="kprc-home-ceo-grid">
          <div className="kprc-home-ceo-copy">
            <div className="kprc-home-ceo-kicker">
              <span className="kprc-cert-rule" aria-hidden="true" />
              <span lang="en">CHIEF EXECUTIVE OFFICER&apos;S MESSAGE</span>
            </div>

            <h2 className="kprc-home-ceo-title">سخن مدیرعامل</h2>

            <span className="kprc-home-ceo-quote-mark" aria-hidden="true">
              <QuoteMark />
            </span>
            <blockquote className="kprc-home-ceo-quote">{n.pullquote}</blockquote>
            <p className="kprc-home-ceo-lead">{n.lead}</p>

            <div className="kprc-home-ceo-actions">
              <Link href="/about/manager-note" className="kprc-home-ceo-cta">
                مطالعه پیام کامل
                <Icon name="chevronLeft" className="w-4 h-4" />
              </Link>
              <div className="kprc-home-ceo-signature">
                <strong>{n.fullName}</strong>
                <span>{n.role}</span>
              </div>
            </div>
          </div>

          <div className="kprc-home-ceo-visual">
            <div className="relative mx-auto flex w-full items-center justify-center overflow-hidden py-10 md:py-20">
              <div className="relative h-80 w-72 rounded-lg bg-gray-100 dark:bg-neutral-800/50">
                <div className="absolute -inset-y-[30%] -left-10 h-[160%] w-8 mask-t-from-90% mask-b-from-90%">
                  <Scales size={8} className="rounded-lg" color="var(--kprc-brand)" />
                </div>
                <div className="absolute -inset-y-[30%] -right-10 h-[160%] w-8 mask-t-from-90% mask-b-from-90%">
                  <Scales size={8} className="rounded-lg" color="var(--kprc-brand)" />
                </div>
                <div className="absolute -inset-x-[30%] -top-10 h-8 w-[160%] mask-r-from-90% mask-l-from-90%">
                  <Scales size={8} className="rounded-lg" color="var(--kprc-brand)" />
                </div>
                <div className="absolute -inset-x-[30%] -bottom-10 h-8 w-[160%] mask-r-from-90% mask-l-from-90%">
                  <Scales size={8} className="rounded-lg" color="var(--kprc-brand)" />
                </div>
                <div className="relative z-10 h-full w-full overflow-hidden rounded-none bg-white shadow-sm ring-1 shadow-black/10 ring-black/5 dark:bg-neutral-800">
                  <img
                    src="/images/manager-portrait.webp"
                    alt={`${n.fullName} — مدیرعامل پتروپالایش کنگان`}
                    className="h-full w-full object-cover filter"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
