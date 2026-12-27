import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { Icon } from "@/components/Icon";
import { MapBox } from "@/components/MapBox";
import { ContactForm } from "@/components/ContactForm";
import { getContactUs, getPageHeaders } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function ContactUsPage() {
  const [contact, headers] = await Promise.all([getContactUs(), getPageHeaders()]);
  const h = headers.contactUs;
  const [latRaw, lngRaw] = contact.projectLocation.split(",");
  const lat = Number.parseFloat(latRaw) || 35.75525;
  const lng = Number.parseFloat(lngRaw) || 51.40673;

  return (
    <PageShell gap="gap-12" stretch minH breadcrumbs={["تماس با ما"]}>
      <PageHero
        image={h.image || "/images/e-service.png"}
        title={h.title}
        subtitle={h.subtitle}
        en={h.en}
      />

      <div className="kprc-cnt-shell">
        {/* Act 1 — Direct Channels Bento Strip */}
        <section className="kprc-cnt-channels kprc-rv" aria-label="راه‌های ارتباطی مستقیم">
          <article className="kprc-cnt-ch-card">
            <div className="kprc-cnt-ch-top">
              <span className="kprc-cnt-ch-ic">
                <Icon name="phone" className="w-5 h-5" />
              </span>
              <span className="kprc-cnt-ch-num">01</span>
            </div>
            <h2 className="kprc-cnt-ch-title">تلفن‌های مستقیم</h2>
            <div className="kprc-cnt-phones">
              {contact.phones.map((phone) => (
                <a
                  key={phone}
                  href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                  className="kprc-cnt-phone-pill"
                  dir="ltr"
                >
                  {phone}
                </a>
              ))}
            </div>
            <div className="kprc-cnt-ch-foot">
              <span>سایت کنگان و دفتر تهران</span>
            </div>
          </article>

          <article className="kprc-cnt-ch-card">
            <div className="kprc-cnt-ch-top">
              <span className="kprc-cnt-ch-ic">
                <Icon name="mail" className="w-5 h-5" />
              </span>
              <span className="kprc-cnt-ch-num">02</span>
            </div>
            <h2 className="kprc-cnt-ch-title">پست الکترونیک رسمی</h2>
            <a
              href={`mailto:${contact.email}`}
              className="kprc-cnt-ch-val kprc-it-mono"
              dir="ltr"
              style={{ textAlign: "right" }}
            >
              {contact.email}
            </a>
            <div className="kprc-cnt-ch-foot">
              <span>دبیرخانه و روابط عمومی مجتمع</span>
            </div>
          </article>

          <article className="kprc-cnt-ch-card">
            <div className="kprc-cnt-ch-top">
              <span className="kprc-cnt-ch-ic">
                <Icon name="pin" className="w-5 h-5" />
              </span>
              <span className="kprc-cnt-ch-num">03</span>
            </div>
            <h2 className="kprc-cnt-ch-title">نشانی دفتر مرکزی</h2>
            <p className="kprc-cnt-ch-val m-0">{contact.address}</p>
            <div className="kprc-cnt-ch-foot">
              <span>شنبه تا چهارشنبه · ۸:۰۰ تا ۱۶:۳۰</span>
            </div>
          </article>
        </section>

        {/* Act 2 — Bold Split Executive Contact Studio */}
        <section className="kprc-cnt-studio kprc-rv" aria-label="فرم ارسال پیام مستقیم">
          <div className="kprc-cnt-visual">
            <img
              alt="ساختمان پتروپالایش کنگان"
              className="kprc-cnt-visual-bg"
              src="/images/contact-us-2.jpeg"
            />
            <div className="kprc-cnt-visual-scrim" aria-hidden="true" />

            <div className="kprc-cnt-visual-top">
              <span className="kprc-cnt-visual-pill">
                <i aria-hidden="true" />
                KPRC COMMUNICATIONS DESK
              </span>
            </div>

            <div className="kprc-cnt-visual-bottom">
              <h2>همواره آماده شنیدن دیدگاه‌ها و پیشنهادهای شما هستیم</h2>
              <p>
                پیام‌های ثبت‌شده در این درگاه به‌صورت مستقیم به واحد مربوطه ارجاع شده و در کوتاه‌ترین زمان بررسی و پاسخ‌گویی می‌شوند.
              </p>
              <div className="kprc-cnt-quick-links">
                <Link href="/e-service" className="kprc-cnt-quick-btn">
                  خدمات الکترونیک
                  <Icon name="arrowLeft" className="w-3.5 h-3.5" />
                </Link>
                <Link href="/survey" className="kprc-cnt-quick-btn">
                  ثبت نظرسنجی
                  <Icon name="arrowLeft" className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          <div className="kprc-cnt-form-card">
            <div className="kprc-cnt-form-head">
              <div className="kprc-cert-meta">
                <span className="kprc-cert-index">DIRECT MESSAGE</span>
                <span className="kprc-cert-rule" aria-hidden="true" />
              </div>
              <h2>با ما در ارتباط باشید</h2>
              <p>
                برای ثبت پیام، پیشنهاد یا هماهنگی سازمانی، مشخصات و شرح پیام خود را در فرم زیر تکمیل فرمایید.
              </p>
            </div>
            <ContactForm />
          </div>
        </section>

        {/* Act 3 — Geographic Map & Site Coordinates */}
        <section
          className="kprc-cnt-map-section kprc-rv"
          aria-label="موقعیت جغرافیایی پروژه"
        >
          <aside className="kprc-cnt-site-panel">
            <div>
              <span className="kprc-title-en kprc-title-en--light" lang="en">
                GEOGRAPHIC LOCATION
              </span>
              <h3>موقعیت جغرافیایی پروژه</h3>
              <p>{contact.projectAddress}</p>
            </div>

            <div className="flex flex-col gap-3">
              <span className="kprc-cnt-coords">
                {lat.toFixed(5)}° N, {lng.toFixed(5)}° E
              </span>
              <a
                href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="kprc-cnt-geo-cta"
              >
                مسیریابی روی نقشه
                <Icon name="arrowLeft" className="w-4 h-4" />
              </a>
            </div>
          </aside>

          <div className="kprc-cnt-map-frame">
            <MapBox location={contact.projectLocation} className="h-full" />
          </div>
        </section>
      </div>
    </PageShell>
  );
}
