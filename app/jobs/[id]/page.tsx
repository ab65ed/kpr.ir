import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { SectionTitle } from "@/components/SectionTitle";
import { JobCard } from "@/components/JobCard";
import { RichText } from "@/components/RichText";
import { Icon } from "@/components/Icon";
import { getJob, getJobs } from "@/lib/api";
import { formatJalali } from "@/lib/jalali";

export const dynamic = "force-dynamic";

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [job, allJobs] = await Promise.all([getJob(id), getJobs()]);
  if (!job) notFound();

  const otherJobs = allJobs.filter((item) => item.id !== job.id);
  const specs = [
    { icon: "briefcase" as const, label: "حوزه تخصصی", value: job.category?.trim() || "—" },
    { icon: "clock" as const, label: "نوع همکاری", value: job.timeType?.trim() || "—" },
    { icon: "pin" as const, label: "محل خدمت", value: job.location?.trim() || "—" },
    {
      icon: "calendar" as const,
      label: "تاریخ انتشار",
      value: job.createdAt ? formatJalali(job.createdAt) : "—",
    },
  ];

  return (
    <PageShell stretch minH breadcrumbs={["فرصت‌های شغلی", job.title]}>
      <PageHero
        image="/images/jobs-banner-1.png"
        title={job.title}
        subtitle={`${job.category?.trim() || "موقعیت شغلی"} · ${job.timeType?.trim() || "تمام وقت"} · ${job.location?.trim() || "پتروپالایش کنگان"}`}
        en="Career Opportunity"
      />

      <div className="kprc-port-shell">
        <div className="kprc-job-detail-grid kprc-rv">
          <article className="kprc-port-card">
            <div className="kprc-job-spec-strip" aria-label="مشخصات کلیدی شغل">
              {specs.map((spec) => (
                <div key={spec.label} className="kprc-job-spec-cell">
                  <span className="kprc-job-spec-k">
                    <Icon name={spec.icon} className="w-3.5 h-3.5 text-primary-200" />
                    <span>{spec.label}</span>
                  </span>
                  <span className="kprc-job-spec-v">{spec.value}</span>
                </div>
              ))}
            </div>

            <div className="kprc-ph-body">
              <SectionTitle>شرح موقعیت و شرایط احراز</SectionTitle>

              {job.content ? (
                <div className="kprc-job-prose">
                  <RichText content={job.content} />
                </div>
              ) : job.description?.trim() ? (
                <p className="kprc-job-prose m-0">{job.description.trim()}</p>
              ) : null}
            </div>
          </article>

          <aside className="kprc-port-card kprc-job-apply-aside" aria-label="ارسال درخواست همکاری">
            <div className="kprc-auc-panel-head">
              <span>درخواست همکاری</span>
              <span
                className="kprc-badge"
                style={{
                  backgroundColor: "rgba(110, 231, 183, 0.18)",
                  color: "#ffffff",
                  border: "1px solid rgba(110, 231, 183, 0.35)",
                }}
              >
                در حال جذب
              </span>
            </div>

            <div className="p-6 flex flex-col gap-4">
              <p className="text-sm leading-7 kprc-text-muted m-0">
                در صورت انطباق سوابق تخصصی شما با موقعیت «{job.title}»، فرم ارسال رزومه را تکمیل و مدارک خود را ثبت نمایید.
              </p>

              <Link
                href={`/jobs/${job.id}/send-cv`}
                className="kprc-btn-primary w-full text-center"
              >
                <span>ارسال رزومه</span>
                <Icon name="arrowLeft" className="w-4 h-4 kprc-arrow-nudge" />
              </Link>

              <Link href="/jobs" className="kprc-job-cta w-full">
                <span>بازگشت به فهرست فرصت‌های شغلی</span>
              </Link>
            </div>
          </aside>
        </div>

        {otherJobs.length > 0 ? (
          <section className="flex flex-col gap-6 kprc-rv" aria-label="سایر فرصت‌های شغلی فعال">
            <SectionTitle>سایر فرصت‌های شغلی فعال</SectionTitle>
            <div className="kprc-job-grid kprc-job-grid--related grid grid-cols-2 <md:grid-cols-1 gap-5">
              {otherJobs.map((item) => (
                <JobCard key={item.id} job={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </PageShell>
  );
}
