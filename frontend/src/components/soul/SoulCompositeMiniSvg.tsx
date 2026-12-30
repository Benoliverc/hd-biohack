"use client";

import type { KeyboardEvent } from "react";
import { triggerHaptic } from "@/lib/haptics";

export type CompositeSvgCenter = {
  center: string;
  key: string;
  displayName: string;
  group: "together" | "flows" | "shared" | "open";
};

type Props = {
  centers: readonly CompositeSvgCenter[];
  selectedCenter?: string | null;
  ariaLabel: string;
  legendLabels: {
    together: string;
    flows: string;
    shared: string;
    open: string;
  };
  onSelectCenter?: (center: string) => void;
};

type ShapeSpec =
  | { key: string; kind: "polygon"; points: string }
  | { key: string; kind: "rect"; x: number; y: number; w: number; h: number; rx?: number };

const CENTER_SHAPES: ShapeSpec[] = [
  { key: "Head", kind: "polygon", points: "60,6 74,26 46,26" },
  { key: "Ajna", kind: "polygon", points: "46,32 74,32 60,52" },
  { key: "Throat", kind: "rect", x: 48, y: 58, w: 24, h: 20, rx: 3 },
  { key: "G", kind: "polygon", points: "60,84 74,98 60,112 46,98" },
  { key: "Heart", kind: "polygon", points: "88,92 100,108 77,108" },
  { key: "Spleen", kind: "polygon", points: "12,126 30,114 30,138" },
  { key: "Sacral", kind: "rect", x: 48, y: 118, w: 24, h: 20, rx: 3 },
  { key: "Solar_Plexus", kind: "polygon", points: "108,126 90,114 90,138" },
  { key: "Root", kind: "rect", x: 48, y: 144, w: 24, h: 16, rx: 3 },
];

const CONNECTORS: Array<[number, number, number, number]> = [
  [60, 26, 60, 32],
  [60, 52, 60, 58],
  [60, 78, 60, 84],
  [60, 112, 60, 118],
  [60, 138, 60, 144],
  [70, 78, 86, 94],
  [74, 98, 79, 100],
  [48, 72, 24, 118],
  [30, 126, 48, 128],
  [30, 134, 48, 150],
  [72, 128, 90, 126],
  [90, 134, 72, 150],
  [72, 72, 96, 118],
];

/** Interactive 9-center composite map for Soul Centers glance card. */
export default function SoulCompositeMiniSvg({
  centers,
  selectedCenter = null,
  ariaLabel,
  legendLabels,
  onSelectCenter,
}: Props) {
  const byKey = new Map(centers.map((c) => [c.key, c]));

  function handleSelect(center: string) {
    void triggerHaptic("light");
    onSelectCenter?.(center);
  }

  return (
    <div className="soul-comp-wrap" data-testid="soul-composite-mini-svg">
      <svg
        viewBox="0 0 120 166"
        className="soul-comp-svg"
        role="group"
        aria-label={ariaLabel}
      >
        <defs>
          <linearGradient id="soul-comp-flow-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--growth-soft)" />
            <stop offset="48%" stopColor="var(--growth)" stopOpacity="0.78" />
            <stop offset="52%" stopColor="var(--energy-soft)" />
            <stop offset="100%" stopColor="var(--energy)" stopOpacity="0.72" />
          </linearGradient>
        </defs>
        <g className="soul-why-mini-lines" aria-hidden="true">
          {CONNECTORS.map(([x1, y1, x2, y2], idx) => (
            <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} />
          ))}
        </g>
        {CENTER_SHAPES.map((shape) => {
          const node = byKey.get(shape.key);
          if (!node) return null;
          const isSelected = selectedCenter === node.center || selectedCenter === node.key;
          const stateClass = `is-${node.group}`;
          const commonProps = {
            role: "button" as const,
            tabIndex: 0,
            "aria-pressed": isSelected,
            "aria-label": `${node.displayName}: ${legendLabels[node.group]}`,
            "data-testid": `soul-comp-node-${node.key}`,
            "data-center-group": node.group,
            className: `soul-comp-node ${stateClass}${isSelected ? " is-selected" : ""}`,
            onClick: () => handleSelect(node.center),
            onKeyDown: (e: KeyboardEvent<SVGElement>) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleSelect(node.center);
              }
            },
          };

          if (shape.kind === "polygon") {
            return <polygon key={shape.key} points={shape.points} {...commonProps} />;
          }
          return (
            <rect
              key={shape.key}
              x={shape.x}
              y={shape.y}
              width={shape.w}
              height={shape.h}
              rx={shape.rx ?? 0}
              {...commonProps}
            />
          );
        })}
      </svg>

      <div className="soul-comp-legend" aria-hidden="true">
        <span className="soul-comp-legend-item">
          <span className="soul-person-dot is-together" />
          <span>{legendLabels.together}</span>
        </span>
        <span className="soul-comp-legend-item">
          <span className="soul-person-dot is-flows" />
          <span>{legendLabels.flows}</span>
        </span>
        <span className="soul-comp-legend-item">
          <span className="soul-person-dot is-shared" />
          <span>{legendLabels.shared}</span>
        </span>
        <span className="soul-comp-legend-item">
          <span className="soul-person-dot is-open" />
          <span>{legendLabels.open}</span>
        </span>
      </div>
    </div>
  );
}
