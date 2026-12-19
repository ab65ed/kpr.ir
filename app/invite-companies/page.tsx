import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { InviteCompaniesForm } from "@/components/InviteCompaniesForm";

export const dynamic = "force-dynamic";

export default function InviteCompaniesPage() {
  return (
    <PageShell stretch minH breadcrumbs={["تماس با ما", "دعوت از شرکت‌ها"]}>
      <PageHero
        image="/images/e-service.png"
        title="دعوت از شرکت‌ها و تأمین‌کنندگان"
        subtitle="همکاری تجاری و صنعتی با شرکت پتروپالایش کنگان"
        en="Invite Companies"
      />
      <InviteCompaniesForm />
    </PageShell>
  );
}
