/**
 * Enterprise architectural section header — replaces legacy dotted strips
 * with a calm emerald accent pillar and refined 1px hairline rule.
 * `reverse` renders a symmetrical centered executive variant.
 */
export function SectionTitle({
  children,
  reverse = false,
  small,
}: {
  children: React.ReactNode;
  reverse?: boolean;
  small?: React.ReactNode;
}) {
  if (reverse) {
    return (
      <div className="kprc-sec-head kprc-sec-head--center">
        <span className="kprc-sec-rule kprc-sec-rule--start" aria-hidden="true" />
        <div className="kprc-sec-center-stack">
          <span className="kprc-sec-cap" aria-hidden="true" />
          <h2 className="kprc-sec-title">
            {children}
            {small ? <small className="kprc-sec-small">{small}</small> : null}
          </h2>
        </div>
        <span className="kprc-sec-rule kprc-sec-rule--end" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="kprc-sec-head">
      <span className="kprc-sec-pillar" aria-hidden="true" />
      <h2 className="kprc-sec-title">
        {children}
        {small ? <small className="kprc-sec-small">{small}</small> : null}
      </h2>
      <span className="kprc-sec-rule kprc-sec-rule--end" aria-hidden="true" />
    </div>
  );
}

/** Editorial start-aligned section title (same enterprise accent pillar, no trailing rule). */
export function SectionTitleStart({ children }: { children: React.ReactNode }) {
  return (
    <div className="kprc-sec-head kprc-sec-head--compact">
      <span className="kprc-sec-pillar" aria-hidden="true" />
      <h2 className="kprc-sec-title">{children}</h2>
    </div>
  );
}
