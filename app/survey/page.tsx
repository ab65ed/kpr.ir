import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { SurveyForm } from "@/components/SurveyForm";
import { getPageHeaders } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function SurveyPage() {
  const h = (await getPageHeaders()).survey;
  return (
    <PageShell stretch minH breadcrumbs={["تماس با ما", "نظرسنجی"]}>
      <PageHero
        image={h.image || "/images/survey.jpg"}
        title={h.title}
        subtitle={h.subtitle}
        en={h.en}
      />
      <SurveyForm />
    </PageShell>
  );
}
