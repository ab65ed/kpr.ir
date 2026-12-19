import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { SendCvForm } from "@/components/SendCvForm";
import { getJob } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function SendCvPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const job = await getJob(id);
  if (!job) notFound();

  return (
    <PageShell stretch minH breadcrumbs={["فرصت‌های شغلی", job.title, "ارسال رزومه"]}>
      <PageHero
        image="/images/jobs-banner-1.png"
        title="ارسال رزومه همکاری"
        subtitle={`موقعیت شغلی: ${job.title}`}
        en="Send CV"
      />
      <SendCvForm jobId={job.id} />
    </PageShell>
  );
}
