import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { SurveyForm } from "@/components/SurveyForm";

export const dynamic = "force-dynamic";

export default function SurveyPage() {
  return (
    <PageShell stretch minH breadcrumbs={["تماس با ما", "نظرسنجی"]}>
      <PageHero
        image="/images/survey.jpg"
        title="نظرسنجی رضایت مشتریان"
        subtitle="ارزیابی کیفیت محصولات، زمان تحویل و خدمات بازرگانی شرکت پتروپالایش کنگان"
        en="Customer Survey"
      />
      <SurveyForm />
    </PageShell>
  );
}
