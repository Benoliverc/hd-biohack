"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import type { MiniCenterNode, WhyLabels } from "@/lib/soulWhyExplainer";

type Props = {
  centers: MiniCenterNode[];
  defaultCenterKey: string;
  labels: WhyLabels;
  onJumpToCenter?: (center: string) => void;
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

export default function SoulWhyMiniChart({
  centers,
  defaultCenterKey,
  labels,
  onJumpToCenter,
}: Props) {
  const [selectedKey, setSelectedKey] = useState<string>(defaultCenterKey);

  useEffect(() => {
    setSelectedKey(defaultCenterKey);
  }, [defaultCenterKey]);

  const byKey = new Map(centers.map((c) => [c.key, c]));
  const selected = byKey.get(selectedKey) || centers[0] || null;

  function handleSelect(key: string) {
    void triggerHaptic("light");
    setSelectedKey(key);
  }

  return (
    <div className="soul-why-mini-wrap" data-testid="soul-why-mini-chart">
      <div className="soul-why-mini-stage">
        <svg
          viewBox="0 0 120 166"
          className="soul-why-mini-svg"
          role="group"
          aria-label={labels.tapCenterHint}
        >
          <g className="soul-why-mini-lines" aria-hidden="true">
            {CONNECTORS.map(([x1, y1, x2, y2], idx) => (
              <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} />
            ))}
          </g>
          {CENTER_SHAPES.map((shape) => {
            const node = byKey.get(shape.key);
            if (!node) return null;
            const isSelected = selected?.key === node.key;
            const stateClass =
              node.state === "switched_on"
                ? "is-switched-on"
                : node.state === "steady"
                  ? "is-steady"
                  : "is-open";
            const cls = `soul-why-center-node ${stateClass}${
              isSelected ? " is-selected" : ""
            }`;
            const ariaLabel = `${node.label}: ${node.stateLabel}`;
            const commonProps = {
              role: "button" as const,
              tabIndex: 0,
              "aria-pressed": isSelected,
              "aria-label": ariaLabel,
              "data-center-key": node.key,
              "data-center-state": node.state,
              className: cls,
              onClick: () => handleSelect(node.key),
              onKeyDown: (e: React.KeyboardEvent<SVGElement>) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleSelect(node.key);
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

        <div className="soul-why-legend" aria-hidden="true">
          <span className="soul-why-legend-item">
            <span className="soul-why-swatch is-steady" />
            <span>{labels.legendSteady}</span>
          </span>
          <span className="soul-why-legend-item">
            <span className="soul-why-swatch is-switched-on" />
            <span>{labels.legendSwitchedOn}</span>
          </span>
          <span className="soul-why-legend-item">
            <span className="soul-why-swatch is-open" />
            <span>{labels.legendOpen}</span>
          </span>
        </div>
      </div>

      {selected ? (
        <div
          className="soul-why-inspector"
          data-testid="soul-why-center-inspector"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-fg">
              {selected.label}
            </span>
            <span
              className={`soul-why-state-pill ${
                selected.state === "switched_on"
                  ? "is-warm"
                  : selected.state === "steady"
                    ? "is-sage"
                    : "is-open"
              }`}
            >
              {selected.stateLabel}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
            {selected.detailLine}
          </p>
          {onJumpToCenter ? (
            <button
              type="button"
              onClick={() => {
                void triggerHaptic("light");
                onJumpToCenter(selected.key);
              }}
              className="soul-why-inline-link mt-1.5"
            >
              <span>{labels.seeInCenters}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
