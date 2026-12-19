import Link from "next/link";
import { Icon } from "./Icon";
import type { ContactUsInfo } from "@/lib/types";
import type { FooterFullInfo } from "@/lib/api";

export function Footer({
  footer,
  contact,
}: {
  footer: FooterFullInfo;
  contact: ContactUsInfo;
}) {
  const firstAddress = footer.firstAddress || contact?.address;
  const secondAddress = footer.secondAddress || contact?.projectAddress;
  const quickLinks = footer.quickLinks ?? [];
  const usefulLinks = footer.usefulLinks ?? [];

  return (
    <footer
      className="footer"
      id="Skip-footer"
      role="region"
      aria-label="اطلاعات و لینک‌های فوتر"
    >
      <div className="container-fluid row-no-spacing">
        <div className="container">
          <div className="column-gap-0 dng-row row">
            <div className="dng-column col-sm-3">
              <div className="dng-column-inner">
                <div className="dngTextBox">
                  <p style={{ marginBottom: 12 }}>
                    <Link href="/" aria-label="صفحه اصلی پتروپالایش کنگان">
                      <img
                        alt="پتروپالایش کنگان"
                        src="/images/logo.png"
                        style={{ width: 110, height: "auto" }}
                      />
                    </Link>
                  </p>
                  <h3 className="bold mb-10">درباره شرکت</h3>
                  <p>{footer.aboutText ?? ""}</p>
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
                  <div className="icon-box17">
                    <div className="cont">
                      <p>
                        <span className="sico pin">
                          <Icon name="pin" />
                        </span>
                        <strong>آدرس دفتر مرکزی:</strong> {firstAddress}
                      </p>
                    </div>
                  </div>
                  <div className="icon-box17">
                    <div className="cont">
                      <p>
                        <span className="sico pin">
                          <Icon name="pin" />
                        </span>
                        <strong>آدرس مجتمع:</strong> {secondAddress}
                      </p>
                    </div>
                  </div>
                  <div className="icon-box17">
                    <div className="cont">
                      <p>
                        <span className="sico size-21">
                          <Icon name="phone" />
                        </span>
                        <strong>شماره تلفن (خط مستقیم):</strong>
                        <a href={`tel:${footer.phones}`} title={footer.phones}>
                          <strong>{footer.phones}</strong>
                        </a>
                      </p>
                    </div>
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
