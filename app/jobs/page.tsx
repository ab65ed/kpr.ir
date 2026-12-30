import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { SectionTitle } from "@/components/SectionTitle";
import { JobCard } from "@/components/JobCard";
import { Icon } from "@/components/Icon";
import { getJobs, getJobsPageData, getPageHeaders } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function JobsPage() {
  const [jobs, pageData, headers] = await Promise.all([
    getJobs(),
    getJobsPageData(),
    getPageHeaders(),
  ]);
  const h = headers.jobs;
  const intro = pageData.intro ?? {
    heroImage: "/images/jobs-banner-1.png",
    sideImage: "/images/jobs-banner.png",
    heading: "همکاری با پتروپالایش کنگان",
    text: "",
  };

  return (
    <PageShell stretch minH breadcrumbs={["تماس با ما", "فرصت‌های شغلی"]}>
      <PageHero
        image={h.image || intro.heroImage}
        title={h.title}
        subtitle={h.subtitle}
        en={h.en}
      />

      <div className="kprc-port-shell">
        <section className="kprc-rt-mission kprc-jobs-mission kprc-rv" aria-label="فرهنگ و شرایط همکاری">
          <div className="kprc-rt-mission-media">
            <img src={intro.sideImage} alt="همکاری با پتروپالایش کنگان" loading="lazy" />
          </div>

          <div className="kprc-rt-mission-copy">
            <div className="kprc-cert-meta">
              <span className="kprc-cert-index">CAREER AT KPRC</span>
              <span className="kprc-cert-rule" aria-hidden="true" />
            </div>
            <h2>{intro.heading}</h2>
            <p className="kprc-rt-mission-text">{intro.text}</p>
            <ul className="flex flex-col gap-2.5 list-none p-0 m-0 pt-2">
              {pageData.benefits.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2.5 text-sm font-bold text-primary-400"
                >
                  <Icon name="checkCircle" className="text-primary-200 w-5 h-5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="flex flex-col gap-6 items-stretch kprc-rv" aria-label="فهرست موقعیت‌های شغلی">
          <SectionTitle small="(سهامی خاص)">
            {h.sectionTitle || "فرصت‌های شغلی شرکت پتروپالایش کنگان"}
          </SectionTitle>
          <div className="kprc-job-grid grid grid-cols-2 <md:grid-cols-1 gap-5">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
