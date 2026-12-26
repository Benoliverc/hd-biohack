import type { CompassQuadrant } from "@/lib/soulEnergyCompass";

type Props = {
  quadrant: CompassQuadrant;
  className?: string;
  unframed?: boolean;
  svgClassName?: string;
};

/**
 * Distinct inline SVG energetic signature per Energy Compass quadrant.
 * Styled strictly with Baseline CSS variables so Linen light and Basalt dark adapt cleanly.
 */
export default function SoulQuadrantGraphic({
  quadrant,
  className,
  unframed = false,
  svgClassName = "block h-[58px] w-full",
}: Props) {
  const wrapClass = unframed
    ? className
    : className
      ? `soul-quadrant-graphic ${className}`
      : "soul-quadrant-graphic";

  if (quadrant === "magnetic_allies") {
    return (
      <div className={wrapClass} data-testid={`compass-quadrant-graphic-${quadrant}`}>
        <svg viewBox="0 0 360 68" className={svgClassName} aria-hidden="true">
          <line
            x1="0"
            y1="34"
            x2="360"
            y2="34"
            stroke="var(--border)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <circle cx="180" cy="34" r="22" fill="var(--energy)" fillOpacity="0.12" />
          <circle
            cx="180"
            cy="34"
            r="12"
            fill="none"
            stroke="var(--energy)"
            strokeWidth="1"
            strokeOpacity="0.45"
          />
          <path
            d="M0,34 C45,10 90,10 135,34 C158,46 169,46 180,34 C191,22 202,22 225,34 C270,58 315,58 360,34"
            fill="none"
            stroke="var(--energy)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M0,34 C45,58 90,58 135,34 C158,22 169,22 180,34 C191,46 202,46 225,34 C270,10 315,10 360,34"
            fill="none"
            stroke="var(--fg-secondary)"
            strokeWidth="1.4"
            strokeOpacity="0.76"
            strokeLinecap="round"
          />
          <circle
            cx="90"
            cy="34"
            r="3.2"
            fill="var(--canvas)"
            stroke="var(--energy)"
            strokeWidth="1.6"
          />
          <circle
            cx="180"
            cy="34"
            r="5"
            fill="var(--energy)"
            fillOpacity="0.24"
            stroke="var(--energy)"
            strokeWidth="1.8"
          />
          <circle cx="180" cy="34" r="2.2" fill="var(--energy)" />
          <circle
            cx="270"
            cy="34"
            r="3.2"
            fill="var(--canvas)"
            stroke="var(--energy)"
            strokeWidth="1.6"
          />
        </svg>
      </div>
    );
  }

  if (quadrant === "safe_harbors") {
    return (
      <div className={wrapClass} data-testid={`compass-quadrant-graphic-${quadrant}`}>
        <svg viewBox="0 0 360 68" className={svgClassName} aria-hidden="true">
          <line
            x1="16"
            y1="54"
            x2="344"
            y2="54"
            stroke="var(--growth-text)"
            strokeWidth="1.5"
            strokeOpacity="0.65"
          />
          <path
            d="M72,54 A108,42 0 0,1 288,54"
            fill="none"
            stroke="var(--fg-secondary)"
            strokeWidth="1.15"
            strokeOpacity="0.45"
          />
          <path
            d="M104,54 A76,34 0 0,1 256,54"
            fill="var(--growth-text)"
            fillOpacity="0.09"
            stroke="var(--growth-text)"
            strokeWidth="1.5"
            strokeOpacity="0.72"
          />
          <path
            d="M136,54 A44,24 0 0,1 224,54"
            fill="var(--growth-text)"
            fillOpacity="0.16"
            stroke="var(--growth-text)"
            strokeWidth="1.9"
          />
          <circle cx="104" cy="54" r="3" fill="var(--fg-secondary)" fillOpacity="0.75" />
          <circle
            cx="180"
            cy="54"
            r="4.2"
            fill="var(--canvas)"
            stroke="var(--growth-text)"
            strokeWidth="2"
          />
          <circle cx="256" cy="54" r="3" fill="var(--fg-secondary)" fillOpacity="0.75" />
          <circle cx="180" cy="30" r="2.5" fill="var(--growth-text)" />
        </svg>
      </div>
    );
  }

  if (quadrant === "wildcards") {
    return (
      <div className={wrapClass} data-testid={`compass-quadrant-graphic-${quadrant}`}>
        <svg viewBox="0 0 360 68" className={svgClassName} aria-hidden="true">
          <line
            x1="0"
            y1="34"
            x2="360"
            y2="34"
            stroke="var(--border)"
            strokeWidth="1"
            strokeDasharray="2 5"
          />
          <path
            d="M0,44 C38,6 76,62 114,22 C148,-4 176,58 214,16 C250,-2 288,60 326,24 C340,12 352,22 360,30"
            fill="none"
            stroke="var(--danger)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M0,22 C44,58 92,10 140,48 C184,64 228,4 274,46 C308,60 336,16 360,26"
            fill="none"
            stroke="var(--energy)"
            strokeWidth="1.65"
            strokeOpacity="0.9"
            strokeLinecap="round"
          />
          <polygon
            points="103,26 108,31 103,36 98,31"
            fill="var(--canvas)"
            stroke="var(--danger)"
            strokeWidth="1.6"
          />
          <polygon
            points="196,24 202,31 196,38 190,31"
            fill="var(--energy)"
            fillOpacity="0.28"
            stroke="var(--energy)"
            strokeWidth="1.6"
          />
          <polygon
            points="292,28 297,33 292,38 287,33"
            fill="var(--canvas)"
            stroke="var(--danger)"
            strokeWidth="1.6"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className={wrapClass} data-testid={`compass-quadrant-graphic-${quadrant}`}>
      <svg viewBox="0 0 360 68" className={svgClassName} aria-hidden="true">
        <line
          x1="12"
          y1="34"
          x2="348"
          y2="34"
          stroke="var(--growth-text)"
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />
        <path
          d="M12,34 C58,10 122,10 180,22 C238,10 302,10 348,34"
          fill="none"
          stroke="var(--growth-text)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M12,34 C58,58 122,58 180,46 C238,58 302,58 348,34"
          fill="none"
          stroke="var(--fg-secondary)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
          strokeLinecap="round"
        />
        <line x1="90" y1="16" x2="90" y2="52" stroke="var(--border)" strokeWidth="1" />
        <line x1="180" y1="22" x2="180" y2="46" stroke="var(--border)" strokeWidth="1" />
        <line x1="270" y1="16" x2="270" y2="52" stroke="var(--border)" strokeWidth="1" />
        <circle cx="90" cy="16" r="3" fill="var(--growth-text)" />
        <circle
          cx="90"
          cy="52"
          r="3"
          fill="var(--canvas)"
          stroke="var(--fg-secondary)"
          strokeWidth="1.5"
        />
        <circle cx="180" cy="22" r="3.4" fill="var(--growth-text)" />
        <circle
          cx="180"
          cy="46"
          r="3.4"
          fill="var(--canvas)"
          stroke="var(--fg-secondary)"
          strokeWidth="1.6"
        />
        <circle cx="270" cy="16" r="3" fill="var(--growth-text)" />
        <circle
          cx="270"
          cy="52"
          r="3"
          fill="var(--canvas)"
          stroke="var(--fg-secondary)"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
