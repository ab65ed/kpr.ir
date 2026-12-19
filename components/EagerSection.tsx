import Link from "next/link";
import { EagerReveal } from "./EagerReveal";
import { SystemCards, type SystemCardItem } from "./SystemCards";
import type { CSSProperties } from "react";

export function EagerSection({ systems }: { systems: SystemCardItem[] }) {
  return (
    <div className="is-align-center is-box is-section layout-no-mt" id="row-eager">
      <div className="is-overlay" aria-hidden="true" />
      <div className="is-boxes">
        <div className="is-container layout-container">
          <div className="align-items-center counter-05 row">
            <div className="col-lg-7 col-md">
              <EagerReveal>
                <SystemCards systems={systems} />
              </EagerReveal>
            </div>
            <div className="col-lg-5 col-md">
              <EagerReveal>
                <div className="eager-logo-panel rv-up" data-rv="">
                  <img className="eager-logo" src="/images/logo.png" alt="آرم پتروپالایش کنگان" />
                </div>
                <p
                  className="eager-caption rv-up"
                  data-rv=""
                  style={{ "--rvd": "160ms" } as CSSProperties}
                >
                  سامانه‌های پتروپالایش کنگان
                </p>
                <p
                  className="eager-caption-sub rv-up"
                  data-rv=""
                  style={{ "--rvd": "320ms" } as CSSProperties}
                >
                  واحد فناوری اطلاعات
                </p>
                <div
                  className="eager-hub-cta rv-up"
                  data-rv=""
                  style={{ "--rvd": "420ms" } as CSSProperties}
                >
                  <Link href="/e-service" className="kprc-btn-primary">
                    ورود به خدمات الکترونیک و سامانه‌ها
                  </Link>
                </div>
              </EagerReveal>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
