import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { InviteCompaniesForm } from "@/components/InviteCompaniesForm";
import { getPageHeaders } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function InviteCompaniesPage() {
  const h = (await getPageHeaders()).inviteCompanies;
  return (
    <PageShell stretch minH breadcrumbs={["تماس با ما", "دعوت از شرکت‌ها"]}>
      <PageHero
        image={h.image || "/images/e-service.png"}
        title={h.title}
        subtitle={h.subtitle}
        en={h.en}
      />
      <InviteCompaniesForm />
    </PageShell>
  );
}
