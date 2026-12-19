import { ICONS, type IconName } from "./icons-data";

/**
 * Renders one of the exact SVG marks used by the live website.
 * The body is static markup extracted from the production DOM.
 */
export function Icon({
  name,
  className,
  ...props
}: {
  name: IconName;
  className?: string;
} & React.SVGProps<SVGSVGElement>) {
  const def = ICONS[name];
  const fill = "fill" in def ? def.fill : undefined;
  return (
    <svg
      aria-hidden="true"
      role="img"
      width="1em"
      height="1em"
      viewBox={def.viewBox}
      fill={fill}
      className={className}
      dangerouslySetInnerHTML={{ __html: def.body }}
      {...props}
    />
  );
}
