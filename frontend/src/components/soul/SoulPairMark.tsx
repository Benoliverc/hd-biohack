"use client";

import "./soul-pair.css";

type SoulPairMarkProps = {
  isPartner: boolean;
  usLabel: string;
};

/** Decorative small copy of the header pair. Not a button. */
export default function SoulPairMark({ isPartner, usLabel }: SoulPairMarkProps) {
  return (
    <span
      className={`soul-pair-mark${isPartner ? " is-partner" : ""}`}
      aria-hidden
      data-testid="soul-hero-pair-mark"
    >
      <span className="soul-pair-mark-orb you" />
      <span className="soul-pair-mark-orb them" />
      <span className="soul-pair-mark-between">{isPartner ? "♡" : usLabel}</span>
    </span>
  );
}
