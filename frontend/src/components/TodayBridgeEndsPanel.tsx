"use client";

import { useI18n } from "@/lib/i18n";
import type { BridgedChannel } from "@/lib/api";
import {
  bridgeEndsGateLine,
  bridgeEndsJoinsLine,
  bridgeEndsPanel,
  type BridgeEndsTile,
} from "@/lib/bridgedChannels";
import "./today-bridge-ends.css";

function tileLabel(tile: BridgeEndsTile, t: ReturnType<typeof useI18n>["t"]): string {
  return tile.side === "you" ? t("page.today.bridgeEndsYou") : t("page.today.bridgeEndsSky");
}

export default function TodayBridgeEndsPanel({ channel }: { channel: BridgedChannel }) {
  const { t, locale } = useI18n();
  const panel = bridgeEndsPanel(channel, locale);
  if (!panel) return null;

  return (
    <div className="today-bridge-ends" data-testid="today-bridge-ends">
      <div className="today-bridge-ends-row">
        <div
          className={`today-bridge-ends-tile ${panel.left.side === "you" ? "is-you" : "is-sky"}`}
          data-testid="today-bridge-ends-left"
          data-side={panel.left.side}
        >
          <p className="today-bridge-ends-kicker">{tileLabel(panel.left, t)}</p>
          <p className="today-bridge-ends-center">{panel.left.tileCenter}</p>
          <p className="today-bridge-ends-gate">{bridgeEndsGateLine(panel.left, t)}</p>
        </div>
        <span className="today-bridge-ends-plus" aria-hidden>
          +
        </span>
        <div
          className={`today-bridge-ends-tile ${panel.right.side === "you" ? "is-you" : "is-sky"}`}
          data-testid="today-bridge-ends-right"
          data-side={panel.right.side}
        >
          <p className="today-bridge-ends-kicker">{tileLabel(panel.right, t)}</p>
          <p className="today-bridge-ends-center">{panel.right.tileCenter}</p>
          <p className="today-bridge-ends-gate">{bridgeEndsGateLine(panel.right, t)}</p>
        </div>
      </div>
      <p className="today-bridge-ends-joins" data-testid="today-bridge-joins">
        {bridgeEndsJoinsLine(panel, t)}
      </p>
    </div>
  );
}
