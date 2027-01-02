"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode, type SVGProps } from "react";
import { HD_GUIDE_COPY } from "./hdGuideCopy";
import { useLoginLocale } from "./loginLocale";
import "./login-hd-guide.css";

/**
 * Human Design guide under the login hero.
 * English, Dutch, and Spanish. It does not change sign-in.
 */

const CHAPTERS = [
  { id: "loop", n: "01", labelKey: "tab1" },
  { id: "types", n: "02", labelKey: "tab2" },
  { id: "profile", n: "03", labelKey: "tab3" },
  { id: "gates", n: "04", labelKey: "tab4" },
  { id: "protocols", n: "05", labelKey: "tab5" },
] as const;

type ChapterId = (typeof CHAPTERS)[number]["id"];

const LINE_ROWS = [
  { n: "1", hl: true, name: "line1", body: "line1b" },
  { n: "2", hl: false, name: "line2", body: "line2b" },
  { n: "3", hl: true, name: "line3", body: "line3b" },
  { n: "4", hl: false, name: "line4", body: "line4b" },
  { n: "5", hl: false, name: "line5", body: "line5b" },
  { n: "6", hl: false, name: "line6", body: "line6b" },
] as const;

function motion(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

function isChapter(value: string): value is ChapterId {
  return CHAPTERS.some((chapter) => chapter.id === value);
}

function centerRailTab(rail: HTMLElement, id: ChapterId) {
  if (window.innerWidth >= 900) return;
  const tab = document.getElementById(`tab-${id}`);
  if (!tab) return;
  const railRect = rail.getBoundingClientRect();
  const tabRect = tab.getBoundingClientRect();
  const delta = tabRect.left - railRect.left - (rail.clientWidth - tabRect.width) / 2;
  rail.scrollTo({ left: Math.max(0, rail.scrollLeft + delta), behavior: motion() });
}

function scrollToHero() {
  const brand = document.querySelector("[data-testid='login-mobile-brand']");
  const grid = brand?.closest("section")?.parentElement;
  if (grid instanceof HTMLElement) {
    grid.scrollIntoView({ behavior: motion(), block: "start" });
    return;
  }
  window.scrollTo({ top: 0, behavior: motion() });
}

function scrollToCard() {
  const anchor =
    document.querySelector("[data-testid='login-tab-signin']") ??
    document.querySelector("[data-testid='forgot-submit']");
  const card = anchor?.closest(".rounded-2xl");
  if (card instanceof HTMLElement) {
    card.scrollIntoView({ behavior: motion(), block: "start" });
  }
}

function clickCreateTab() {
  const create = document.querySelector<HTMLButtonElement>("[data-testid='login-tab-create']");
  if (!create) return false;
  if (create.getAttribute("aria-selected") !== "true") create.click();
  return true;
}

let pendingOpenCreateTimer: number | null = null;

/** Uses the existing Create account tab. Does not submit the form. */
function openCreateAccount() {
  if (pendingOpenCreateTimer !== null) {
    window.clearTimeout(pendingOpenCreateTimer);
    pendingOpenCreateTimer = null;
  }
  if (clickCreateTab()) {
    scrollToCard();
    return;
  }
  document.querySelector<HTMLButtonElement>("[data-testid='login-back-to-signin']")?.click();
  pendingOpenCreateTimer = window.setTimeout(() => {
    pendingOpenCreateTimer = null;
    clickCreateTab();
    scrollToCard();
  }, 0);
}

export function HumanDesignGuide() {
  const { locale } = useLoginLocale();
  const copy = HD_GUIDE_COPY[locale];
  const [chapter, setChapter] = useState<ChapterId>("loop");
  const railRef = useRef<HTMLElement>(null);
  const splitRef = useRef<HTMLDivElement>(null);

  const select = useCallback((id: ChapterId, focus: boolean) => {
    setChapter(id);
    if (window.location.hash !== `#${id}`) {
      window.history.replaceState(null, "", `#${id}`);
    }
    window.requestAnimationFrame(() => {
      if (railRef.current) centerRailTab(railRef.current, id);
      if (focus) document.getElementById(`tab-${id}`)?.focus();
    });
  }, []);

  useEffect(() => {
    function fromHash() {
      const hash = window.location.hash.replace("#", "");
      if (!isChapter(hash)) return;
      setChapter(hash);
      window.requestAnimationFrame(() => {
        if (railRef.current) centerRailTab(railRef.current, hash);
      });
    }
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  function go(id: ChapterId) {
    select(id, false);
    const split = splitRef.current;
    if (!split) return;
    const top = split.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top: Math.max(0, top), behavior: motion() });
  }

  function onTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const horizontal = window.innerWidth < 900;
    const nextKey = horizontal ? "ArrowRight" : "ArrowDown";
    const prevKey = horizontal ? "ArrowLeft" : "ArrowUp";
    let next: number | null = null;
    if (event.key === nextKey) next = (index + 1) % CHAPTERS.length;
    if (event.key === prevKey) next = (index - 1 + CHAPTERS.length) % CHAPTERS.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = CHAPTERS.length - 1;
    if (next === null) return;
    event.preventDefault();
    select(CHAPTERS[next].id, true);
  }

  useEffect(() => {
    const root = document.getElementById("panel-types");
    if (!root) return;
    const cards = Array.from(root.querySelectorAll<HTMLDetailsElement>("details.type-card"));
    function onToggle(event: Event) {
      const card = event.currentTarget;
      if (!(card instanceof HTMLDetailsElement) || !card.open) return;
      // Closing a sibling during the toggle event is ignored, so wait until it finishes.
      queueMicrotask(() => {
        if (!card.open) return;
        for (const other of cards) {
          if (other !== card) other.open = false;
        }
      });
    }
    cards.forEach((card) => card.addEventListener("toggle", onToggle));
    return () => {
      cards.forEach((card) => card.removeEventListener("toggle", onToggle));
      if (pendingOpenCreateTimer !== null) {
        window.clearTimeout(pendingOpenCreateTimer);
        pendingOpenCreateTimer = null;
      }
    };
  }, []);

  const protocols: { lead?: string; body: string }[] = [
    { lead: copy.proto1a, body: copy.proto1b },
    { lead: copy.proto2a, body: copy.proto2b },
    { body: copy.proto3 },
    { lead: copy.proto4a, body: copy.proto4b },
  ];

  return (
    <div className="login-hd-wrap" lang={locale} data-testid="login-hd-guide">
      <p className="scroll-cue" data-testid="login-hd-cue">
        {copy.scrollCueBefore}{" "}
        <a href="#what-is-hd">{copy.scrollCueLink}</a>
      </p>

      <section className="hd" id="what-is-hd" aria-labelledby="hd-title" data-testid="login-hd-section">
        <div className="hd-inner">
          <div className="hd-intro">
            <div>
              <p className="hd-kicker">{copy.kicker}</p>
              <h2 className="hd-title" id="hd-title">
                {copy.title}
              </h2>
              <p className="hd-lede">
                {copy.lede1a} <strong>{copy.lede1b}</strong> {copy.lede1c}
              </p>
              <p className="hd-lede">{copy.lede2}</p>
            </div>
            <figure
              className="bg-figure"
              aria-label={
                locale === "nl"
                  ? "Abstracte bodygraph"
                  : locale === "es"
                    ? "Gráfico corporal abstracto"
                    : "Abstract bodygraph"
              }
            >
              {/* Editorial plate from the locked PNG. next/image's wrapper would fight the 4:5 crop. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="bg-plate"
                src="/login/hd-intro-bodygraph.png"
                alt={
                  locale === "nl"
                    ? "Abstracte Human Design-bodygraph. Gevulde vormen zijn gedefinieerde centra, omlijnde vormen zijn open centra en kleine gouden stippen markeren poorten."
                    : locale === "es"
                      ? "Gráfico corporal abstracto de Diseño Humano. Las formas rellenas son centros definidos, las formas con contorno son centros abiertos y los pequeños puntos dorados marcan puertas."
                      : "Abstract Human Design bodygraph. Filled shapes are defined centers, outlined shapes are open centers, and small gold dots mark gates."
                }
                width={1200}
                height={1500}
              />
              <ul className="key">
                <li>
                  <span className="swatch filled" aria-hidden="true" />
                  <span>
                    <strong>{copy.keyDefined}</strong> {copy.keyDefinedBody}
                  </span>
                </li>
                <li>
                  <span className="swatch open" aria-hidden="true" />
                  <span>
                    <strong>{copy.keyOpen}</strong> {copy.keyOpenBody}
                  </span>
                </li>
                <li>
                  <span className="swatch gate" aria-hidden="true" />
                  <span>
                    <strong>{copy.keyGates}</strong> {copy.keyGatesBody}
                  </span>
                </li>
              </ul>
              <figcaption>{copy.caption}</figcaption>
            </figure>
          </div>

          <div className="split" ref={splitRef}>
            <div className="rail-wrap">
              <p className="rail-label" id="rail-label">
                {copy.railLabel}
              </p>
              <nav className="rail" role="tablist" aria-labelledby="rail-label" ref={railRef} data-testid="login-hd-rail">
                {CHAPTERS.map((item, index) => {
                  const selected = chapter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      id={`tab-${item.id}`}
                      aria-controls={`panel-${item.id}`}
                      aria-selected={selected}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => select(item.id, false)}
                      onKeyDown={(event) => onTabKeyDown(event, index)}
                    >
                      <span className="n">{item.n}</span>
                      <span className="lbl">{copy[item.labelKey]}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div>
              <Panel id="loop" chapter={chapter} step={copy.p1step} title={copy.p1h}>
                <p className="lead">{copy.p1lead}</p>
                <ol className="seq3">
                  <li>
                    <span className="step-n" aria-hidden="true">
                      1
                    </span>
                    <div>
                      <h4>{copy.typeH}</h4>
                      <p>{copy.typeP}</p>
                    </div>
                  </li>
                  <li>
                    <span className="step-n" aria-hidden="true">
                      2
                    </span>
                    <div>
                      <h4>{copy.stratH}</h4>
                      <p>{copy.stratP}</p>
                    </div>
                  </li>
                  <li>
                    <span className="step-n" aria-hidden="true">
                      3
                    </span>
                    <div>
                      <h4>{copy.authH}</h4>
                      <p>{copy.authP}</p>
                    </div>
                  </li>
                </ol>
                <div className="drift-note">
                  <h4>{copy.driftH}</h4> <p>{copy.driftP}</p>
                </div>
                <Hook label={copy.whereH}>{copy.whereP}</Hook>
                <nav className="panel-nav">
                  <span className="spacer" />
                  <button type="button" onClick={() => go("types")}>
                    {copy.nextTypes}
                  </button>
                </nav>
              </Panel>

              <Panel id="types" chapter={chapter} step={copy.p2step} title={copy.p2h}>
                <p className="lead">{copy.p2lead}</p>
                <div className="cards types">
                  <TypeCard
                    mark={<GeneratorMark />}
                    name="Generator"
                    one={copy.genOne}
                    pills={[
                      { text: copy.genStrat, growth: true },
                      { text: copy.genMeta, growth: false },
                    ]}
                  >
                    {copy.genBody}
                  </TypeCard>
                  <TypeCard
                    mark={<ManifestingGeneratorMark />}
                    name="Manifesting Generator"
                    one={copy.mgOne}
                    pills={[{ text: copy.mgStrat, growth: true }]}
                  >
                    {copy.mgBody}
                  </TypeCard>
                  <TypeCard
                    mark={<ManifestorMark />}
                    name="Manifestor"
                    one={copy.manOne}
                    pills={[{ text: copy.manStrat, growth: true }]}
                  >
                    {copy.manBody}
                  </TypeCard>
                  <TypeCard
                    mark={<ProjectorMark />}
                    name="Projector"
                    one={copy.projOne}
                    pills={[{ text: copy.projStrat, growth: true }]}
                  >
                    {copy.projBody}
                  </TypeCard>
                  <TypeCard
                    span
                    mark={<ReflectorMark />}
                    name="Reflector"
                    one={copy.refOne}
                    pills={[
                      { text: copy.refStrat, growth: true },
                      { text: copy.refMeta, growth: false },
                    ]}
                  >
                    {copy.refBody}
                  </TypeCard>
                </div>
                <Hook label={copy.curiousH}>{copy.curiousP}</Hook>
                <nav className="panel-nav">
                  <button type="button" onClick={() => go("loop")}>
                    {copy.prevLoop}
                  </button>
                  <span className="spacer" />
                  <button type="button" onClick={() => go("profile")}>
                    {copy.nextProfile}
                  </button>
                </nav>
              </Panel>

              <Panel id="profile" chapter={chapter} step={copy.p3step} title={copy.p3h}>
                <p className="lead">{copy.p3lead}</p>
                <p className="sub-h">{copy.profileSub}</p>
                <p className="lead" style={{ marginTop: 0 }}>
                  {copy.profileLead}
                </p>
                <div
                  className="profile-pair"
                  role="img"
                  aria-label={
                    locale === "nl"
                      ? "Voorbeeldprofiel 1/3: het eerste cijfer, 1, is de Personality-lijn; het tweede cijfer, 3, is de Design-lijn."
                      : locale === "es"
                        ? "Perfil de ejemplo 1/3: el primer número, 1, es la línea de Personalidad; el segundo número, 3, es la línea de Diseño."
                        : "Example profile 1/3: the first number, 1, is the Personality line; the second number, 3, is the Design line."
                  }
                  data-testid="login-hd-profile-pair"
                >
                  <div className="side p">
                    <span className="num" aria-hidden="true">
                      1
                    </span>
                    <span className="side-label" aria-hidden="true">
                      {copy.personality}
                    </span>
                  </div>
                  <div className="slash" aria-hidden="true">
                    /
                  </div>
                  <div className="side d">
                    <span className="num" aria-hidden="true">
                      3
                    </span>
                    <span className="side-label" aria-hidden="true">
                      {copy.design}
                    </span>
                  </div>
                </div>
                <ul className="lines-six">
                  {LINE_ROWS.map((line) => (
                    <li key={line.n} className={line.hl ? "hl" : undefined}>
                      <span className="ln" aria-hidden="true">
                        {line.n}
                      </span>
                      <div>
                        <b>{copy[line.name]}</b> {copy[line.body]}
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="sub-h">{copy.crossSub}</p>
                <p className="lead" style={{ marginTop: 0 }}>
                  {copy.crossP}
                </p>
                <Hook label={copy.clickH}>{copy.clickP}</Hook>
                <nav className="panel-nav">
                  <button type="button" onClick={() => go("types")}>
                    {copy.prevTypes}
                  </button>
                  <span className="spacer" />
                  <button type="button" onClick={() => go("gates")}>
                    {copy.nextGates}
                  </button>
                </nav>
              </Panel>

              <Panel id="gates" chapter={chapter} step={copy.p4step} title={copy.p4h}>
                <p className="lead">{copy.p4lead}</p>
                <p className="sub-h">{copy.statesH}</p>
                <div className="states">
                  <figure className="state">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="state-img" src="/login/state-defined.png" alt="" width={640} height={400} />
                    <figcaption className="state-cap">
                      <b>{copy.definedH}</b>
                      <span>{copy.definedP}</span>
                    </figcaption>
                  </figure>
                  <figure className="state">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="state-img" src="/login/state-hanging.png" alt="" width={640} height={400} />
                    <figcaption className="state-cap">
                      <b>{copy.hangingH}</b>
                      <span>{copy.hangingP}</span>
                    </figcaption>
                  </figure>
                  <figure className="state bridge">
                    <div className="state-art">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="state-img" src="/login/state-bridge.png" alt="" width={640} height={400} />
                      <span className="sky-tag" aria-hidden="true" data-testid="login-hd-sky-tag">
                        {copy.skyLabel}
                      </span>
                    </div>
                    <figcaption className="state-cap">
                      <b>{copy.bridgeH}</b>
                      <span>{copy.bridgeP}</span>
                    </figcaption>
                  </figure>
                </div>
                <p className="sub-h">{copy.weatherH}</p>
                <p className="lead" style={{ marginTop: 0 }}>
                  {copy.weatherP}
                </p>
                <div className="day-pair">
                  <div className="day-card">
                    <YourChartSvg />
                    <div className="cap">
                      <h4>{copy.yourChartH}</h4>
                      <p>{copy.yourChartP}</p>
                    </div>
                  </div>
                  <div className="day-card">
                    <TodaysSkySvg />
                    <div className="cap">
                      <h4>{copy.todaySkyH}</h4>
                      <p>{copy.todaySkyP}</p>
                    </div>
                  </div>
                </div>
                <ul className="meet">
                  <li>
                    <b>{copy.bridgesH}</b> {copy.bridgesP}
                  </li>
                  <li>
                    <b>{copy.openH}</b> {copy.openP}
                  </li>
                  <li>
                    <b>{copy.passingH}</b> {copy.passingP}
                  </li>
                  <li>
                    <b>{copy.roomH}</b> {copy.roomP}
                  </li>
                </ul>
                <Hook label={copy.layersH}>{copy.layersP}</Hook>
                <nav className="panel-nav">
                  <button type="button" onClick={() => go("profile")}>
                    {copy.prevProfile}
                  </button>
                  <span className="spacer" />
                  <button type="button" onClick={() => go("protocols")}>
                    {copy.nextProto}
                  </button>
                </nav>
              </Panel>

              <Panel id="protocols" chapter={chapter} step={copy.p5step} title={copy.p5h}>
                <p className="lead">{copy.p5lead}</p>
                <div className="proto-sheet">
                  <div className="rhythm has-art" aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className="rhythm-art"
                      src="/login/day-rhythm-crop.png"
                      alt=""
                      width={1532}
                      height={241}
                    />
                    <span className="morn">{copy.morning}</span>
                    <span className="mid">{copy.midday}</span>
                    <span className="eve">{copy.evening}</span>
                  </div>
                  <ul className="proto-list" data-testid="login-hd-protocols">
                    {protocols.map((item) => (
                      <li key={item.body}>
                        <div>
                          {item.lead ? <b>{item.lead}</b> : null}
                          {item.lead ? " " : null}
                          {item.body}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                <nav className="panel-nav">
                  <button type="button" onClick={() => go("gates")}>
                    {copy.prevGates}
                  </button>
                  <span className="spacer" />
                </nav>
              </Panel>
            </div>
          </div>

          <div className="cta-band">
            <div>
              <h3>{copy.ctaH}</h3>
              <ol className="path steps3">
                <li>
                  <b>{copy.cta1a}</b>
                  {copy.cta1b}
                </li>
                <li>
                  <b>{copy.cta2a}</b>
                  {copy.cta2b}
                </li>
                <li>
                  <b>{copy.cta3a}</b>
                  {copy.cta3b}
                </li>
              </ol>
            </div>
            <div className="cta-actions">
              <button type="button" className="chip solid" data-testid="login-hd-create" onClick={openCreateAccount}>
                {copy.create}
              </button>
              <button type="button" className="chip" data-testid="login-hd-signin" onClick={scrollToHero}>
                {copy.signin}
              </button>
            </div>
          </div>

          <p className="trust-line" data-testid="login-hd-trust">
            {copy.trust}
          </p>
          <p className="footer-note" data-testid="login-hd-footer">
            {copy.disclaimer}
          </p>
        </div>
      </section>
    </div>
  );
}

function Panel({
  id,
  chapter,
  step,
  title,
  children,
}: {
  id: ChapterId;
  chapter: ChapterId;
  step: string;
  title: string;
  children: ReactNode;
}) {
  const active = chapter === id;
  return (
    <div
      className={active ? "panel active" : "panel"}
      id={`panel-${id}`}
      role="tabpanel"
      aria-labelledby={`tab-${id}`}
      tabIndex={0}
      hidden={!active}
    >
      <p className="panel-step">{step}</p>
      <h3>{title}</h3>
      {children}
    </div>
  );
}

function Hook({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="hook">
      <div className="label">{label}</div>
      <p>{children}</p>
    </div>
  );
}

function TypeCard({
  name,
  one,
  mark,
  pills,
  span,
  children,
}: {
  name: string;
  one: string;
  mark: ReactNode;
  pills: { text: string; growth: boolean }[];
  span?: boolean;
  children: ReactNode;
}) {
  return (
    <details className={span ? "type-card span-all" : "type-card"}>
      <summary>
        {mark}
        <div>
          <p className="name">{name}</p>
          <p className="one">{one}</p>
        </div>
      </summary>
      <div className="body">
        <p>{children}</p>
        <div className="meta-row">
          {pills.map((pill) => (
            <span key={pill.text} className={pill.growth ? "pill growth" : "pill"}>
              {pill.text}
            </span>
          ))}
        </div>
      </div>
    </details>
  );
}

function markProps(): SVGProps<SVGSVGElement> {
  return { className: "mark", viewBox: "0 0 36 36", "aria-hidden": true };
}

function GeneratorMark() {
  return (
    <svg {...markProps()}>
      <circle cx="18" cy="18" r="14" fill="#dce5de" stroke="#4a6b53" strokeWidth="2" />
      <circle cx="18" cy="18" r="5" fill="#4a6b53" />
    </svg>
  );
}

function ManifestingGeneratorMark() {
  return (
    <svg {...markProps()}>
      <circle cx="18" cy="18" r="14" fill="#dce5de" stroke="#4a6b53" strokeWidth="2" />
      <path d="M12 22l6-12 6 12" fill="none" stroke="#4a6b53" strokeWidth="2.5" />
      <circle cx="18" cy="18" r="3" fill="#c59659" />
    </svg>
  );
}

function ManifestorMark() {
  return (
    <svg {...markProps()}>
      <circle cx="18" cy="18" r="14" fill="#f2ece3" stroke="#c59659" strokeWidth="2" />
      <path d="M18 10v10M18 20l6 6M18 20l-6 6" stroke="#6d4f2c" strokeWidth="2.5" fill="none" />
    </svg>
  );
}

function ProjectorMark() {
  return (
    <svg {...markProps()}>
      <circle cx="18" cy="18" r="14" fill="#efece4" stroke="#4a6b53" strokeWidth="2" />
      <circle cx="18" cy="15" r="4" fill="none" stroke="#4a6b53" strokeWidth="2" />
      <path d="M10 26c2-4 14-4 16 0" fill="none" stroke="#4a6b53" strokeWidth="2" />
    </svg>
  );
}

function ReflectorMark() {
  return (
    <svg {...markProps()}>
      <circle cx="18" cy="18" r="14" fill="#efece4" stroke="#c9c3b6" strokeWidth="2" />
      <circle cx="18" cy="18" r="8" fill="none" stroke="#c59659" strokeWidth="2" strokeDasharray="3 3" />
    </svg>
  );
}

function YourChartSvg() {
  return (
    <svg viewBox="0 0 320 120" aria-hidden="true">
      <rect width="320" height="120" fill="#efece4" />
      <g stroke="#4a6b53" strokeWidth="2" fill="#dce5de">
        <polygon points="160,14 172,30 160,46 148,30" />
        <polygon points="160,54 180,72 160,90 140,72" fill="#4a6b53" />
        <ellipse cx="160" cy="106" rx="16" ry="9" />
      </g>
      <line x1="160" y1="46" x2="160" y2="54" stroke="#4a6b53" strokeWidth="2" />
      <line x1="160" y1="90" x2="160" y2="97" stroke="#4a6b53" strokeWidth="2" />
    </svg>
  );
}

function TodaysSkySvg() {
  return (
    <svg viewBox="0 0 320 120" aria-hidden="true">
      <defs>
        <linearGradient id="login-hd-sky" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#dce5de" />
          <stop offset="55%" stopColor="#efece4" />
          <stop offset="100%" stopColor="#f2ece3" />
        </linearGradient>
      </defs>
      <rect width="320" height="120" fill="url(#login-hd-sky)" />
      <g stroke="#4a6b53" strokeWidth="2" fill="#dce5de" opacity="0.8">
        <polygon points="160,14 172,30 160,46 148,30" />
        <polygon points="160,54 180,72 160,90 140,72" fill="#4a6b53" />
        <ellipse cx="160" cy="106" rx="16" ry="9" />
      </g>
      <circle cx="232" cy="30" r="14" fill="#c59659" />
      <circle cx="92" cy="40" r="6" fill="#4a6b53" opacity="0.55" />
      <circle cx="112" cy="86" r="4" fill="#6d4f2c" opacity="0.4" />
      <circle cx="250" cy="84" r="7" fill="#4a6b53" opacity="0.4" />
      <path d="M262 24a10 10 0 1 0 6 16" fill="none" stroke="#6d4f2c" strokeWidth="2" opacity="0.5" />
    </svg>
  );
}
