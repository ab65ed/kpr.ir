import Link from "next/link";
import { Icon } from "./Icon";
import { BrandLockup } from "./BrandLockup";
import type { ContactUsInfo } from "@/lib/types";
import type { FooterFullInfo } from "@/lib/api";

export function Footer({
  footer,
  contact,
}: {
  footer: FooterFullInfo;
  contact: ContactUsInfo;
}) {
  const stripLabel = (value?: string, label?: string) => {
    let out = (value ?? "").trim();
    if (label && out.startsWith(label)) out = out.slice(label.length).trim();
    return out.replace(/^[:\s\u00a0]+/, "");
  };
  const firstAddress = stripLabel(footer.firstAddress || contact?.address, "آدرس دفتر مرکزی:");
  const secondAddress = stripLabel(footer.secondAddress || contact?.projectAddress, "آدرس مجتمع:");
  const phoneNumbers = (footer.phones ?? "")
    .split(/\s+-\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const email = (footer.email || contact?.email || "").trim();
  const quickLinks = footer.quickLinks ?? [];
  const usefulLinks = footer.usefulLinks ?? [];

  return (
    <footer className="footer" id="Skip-footer">
      <div className="container-fluid row-no-spacing">
        <div className="container">
          <div className="column-gap-0 dng-row row">
            <div className="dng-column col-sm-3">
              <div className="dng-column-inner">
                <div className="dngTextBox">
                  <p style={{ marginBottom: 12 }}>
                    <Link href="/" aria-label="صفحه اصلی پتروپالایش کنگان">
                      <BrandLockup variant="light" />
                    </Link>
                  </p>
                  <h3 className="bold mb-10">درباره شرکت</h3>
                  <p className="kprc-footer-about">{footer.aboutText ?? ""}</p>
                </div>
              </div>
            </div>
            <div className="dng-column col-sm-3">
              <div className="dng-column-inner">
                <div className="dngTextBox">
                  <h3 className="bold mb-10">دسترسی سریع</h3>
                  <ul className="list-02 flink">
                    {quickLinks.map((link) => (
                      <li key={`${link.href}-${link.title}`}>
                        <Link href={link.href} title={link.title}>
                          {link.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="spacer height-20"></div>
                </div>
              </div>
            </div>
            <div className="dng-column col-sm-3">
              <div className="dng-column-inner">
                <div className="dngTextBox">
                  <h3 className="bold mb-10">لینک‌های مفید</h3>
                  <ul className="list-02 flink">
                    {usefulLinks.map((link) => (
                      <li key={`${link.href}-${link.title}`}>
                        <Link href={link.href} title={link.title}>
                          {link.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="spacer height-20"></div>
                </div>
              </div>
            </div>
            <div className="dng-column col-sm-3">
              <div className="dng-column-inner">
                <div className="dngTextBox">
                  <h3 className="bold mb-10">اطلاعات تماس</h3>
                  <div className="kprc-footer-contact">
                    <div className="kprc-footer-contact-item">
                      <span className="kprc-footer-contact-icon" aria-hidden="true">
                        <Icon name="pin" />
                      </span>
                      <div>
                        <span className="kprc-footer-contact-label">آدرس دفتر مرکزی</span>
                        {firstAddress ? <p className="kprc-footer-contact-val">{firstAddress}</p> : null}
                      </div>
                    </div>
                    <div className="kprc-footer-contact-item">
                      <span className="kprc-footer-contact-icon" aria-hidden="true">
                        <Icon name="pin" />
                      </span>
                      <div>
                        <span className="kprc-footer-contact-label">آدرس مجتمع</span>
                        {secondAddress ? <p className="kprc-footer-contact-val">{secondAddress}</p> : null}
                      </div>
                    </div>
                    <div className="kprc-footer-contact-item">
                      <span className="kprc-footer-contact-icon" aria-hidden="true">
                        <Icon name="phone" />
                      </span>
                      <div>
                        <span className="kprc-footer-contact-label">شماره تلفن (خط مستقیم)</span>
                        <div className="kprc-footer-contact-tels">
                          {phoneNumbers.map((num, i) => (
                            <a
                              key={`${num}-${i}`}
                              className="kprc-footer-contact-val"
                              href={`tel:${num.replace(/[^+\d]/g, "")}`}
                              title={num}
                              dir="ltr"
                            >
                              {num}
                            </a>
                          ))}
                        </div>
                      </div>
                    </div>
                    {email ? (
                      <div className="kprc-footer-contact-item">
                        <span className="kprc-footer-contact-icon" aria-hidden="true">
                          <Icon name="mail" />
                        </span>
                        <div>
                          <span className="kprc-footer-contact-label">پست الکترونیک</span>
                          <a
                            className="kprc-footer-contact-val"
                            href={`mailto:${email}`}
                            title={email}
                            dir="ltr"
                          >
                            {email}
                          </a>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
