import Link from "next/link";
import { Icon } from "./Icon";
import type { Job } from "@/lib/types";

export function JobCard({
  job,
  detailed = false,
}: {
  job: Job;
  detailed?: boolean;
}) {
  const meta = [
    { icon: "briefcase" as const, value: job.category },
    { icon: "clock" as const, value: job.timeType },
    { icon: "pin" as const, value: job.location },
  ];

  return (
    <article className="kprc-job-card">
      <div className="flex justify-between items-start gap-4 flex-wrap">
        <div className="flex flex-col gap-1">
          <span className="kprc-cert-index">OPEN POSITION</span>
          <h3 className="font-extrabold text-lg text-primary-500 m-0">
            {job.title}
          </h3>
        </div>
        {!detailed ? (
          <Link href={`/jobs/${job.id}`} className="kprc-job-cta shrink-0">
            <span>مشاهده جزئیات</span>
            <Icon name="arrowLeft" className="w-4 h-4 kprc-arrow-nudge" />
          </Link>
        ) : null}
      </div>

      {detailed && job.description ? (
        <p className="kprc-ph-prose">{job.description}</p>
      ) : null}

      <div className="flex flex-wrap gap-2.5 items-center pt-1">
        {meta.map((item) => (
          <span key={item.icon} className="kprc-job-meta-pill">
            <Icon name={item.icon} className="h-4 w-4 text-primary-200" />
            <span>{item.value}</span>
          </span>
        ))}
      </div>
    </article>
  );
}
