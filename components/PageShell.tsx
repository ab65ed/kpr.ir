import Link from "next/link";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { Icon } from "./Icon";
import { getContactUs, getFooter, getNavLinks } from "@/lib/api";

/**
 * Shared page shell: loads navigation, footer, and contact info from SQLite CMS
 * so zero site chrome is hardcoded.
 */
export async function PageShell({
  children,
  gap = "gap-12",
  stretch = false,
  minH = false,
  relative = false,
  breadcrumbs,
  wrapperClass,
}: {
  children: React.ReactNode;
  gap?: string;
  stretch?: boolean;
  minH?: boolean;
  relative?: boolean;
  breadcrumbs?: string[];
  wrapperClass?: string;
}) {
  const [footer, contact, nav] = await Promise.all([
    getFooter(),
    getContactUs(),
    getNavLinks(),
  ]);

  const classes =
    wrapperClass ??
    `w-full flex flex-col ${gap}${stretch ? " items-stretch" : ""}${
      minH ? " min-h-dvh" : ""
    } p-6 <md:p-2${relative ? " relative" : ""}`;

  return (
    <div className="w-full flex flex-col min-h-dvh">
      <a href="#main-content" className="kprc-skip-link">
        پرش به محتوای اصلی
      </a>
      <Header nav={nav} />
      <main id="main-content" className={`${classes} flex-1`}>
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <nav className="kprc-page-crumb" aria-label="مسیر صفحه">
            <Link href="/" className="kprc-page-crumb-link">
              خانه
            </Link>
            {breadcrumbs.map((crumb, index) => {
              const isLast = index >= breadcrumbs.length - 1;
              return (
                <span key={`${crumb}-${index}`} className="kprc-page-crumb-item">
                  <Icon
                    name="chevronLeft"
                    className="w-3.5 h-3.5 kprc-page-crumb-sep"
                  />
                  <span
                    aria-current={isLast ? "page" : undefined}
                    className={isLast ? "kprc-page-crumb-current" : "kprc-page-crumb-parent"}
                  >
                    {crumb}
                  </span>
                </span>
              );
            })}
          </nav>
        ) : null}
        {children}
      </main>
      <Footer footer={footer} contact={contact} />
    </div>
  );
}
