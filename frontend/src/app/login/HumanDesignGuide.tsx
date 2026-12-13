"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode, type SVGProps } from "react";
import "./login-hd-guide.css";

/**
 * English-only Human Design guide from review mockup v5.
 * Dutch for this section is a later review. It does not change sign-in.
 */

const CHAPTERS = [
  { id: "loop", n: "01", label: "Type, Strategy, Authority" },
  { id: "types", n: "02", label: "The five types" },
  { id: "profile", n: "03", label: "Profile and Incarnation Cross" },
  { id: "gates", n: "04", label: "Gates, channels, and day weather" },
  { id: "protocols", n: "05", label: "From day weather to Protocols" },
] as const;

type ChapterId = (typeof CHAPTERS)[number]["id"];

const SKY_LABEL = "today\u2019s sky";
const SKY_TITLE = "Today\u2019s sky";

const LINES = [
  { n: "1", hl: true, name: "Investigator (researcher):", body: "Builds solid ground before moving." },
  { n: "2", hl: false, name: "Hermit (natural):", body: "Develops gifts in quiet solitude before being called out." },
  { n: "3", hl: true, name: "Martyr (experimenter):", body: "Learns fastest through real-world trial and error." },
  { n: "4", hl: false, name: "Opportunist (networker):", body: "Finds momentum through trusted friends and familiar circles." },
  { n: "5", hl: false, name: "Heretic (problem solver):", body: "Looked to by others for practical answers." },
  { n: "6", hl: false, name: "Role Model (example):", body: "Gathers lived experience early, then leads by example." },
] as const;

const PROTOCOLS: { lead?: string; body: string }[] = [
  {
    lead: "Anchor to your Strategy and Authority:",
    body: "Use them as your steady baseline on both quiet days and busy ones.",
  },
  {
    lead: "Pace around active themes:",
    body: "Adjust focus, meetings, and rest when transits complete your hanging gates or add pressure to open centers.",
  },
  { body: "Protocols start with small, timed supports already in your home." },
  {
    lead: "Read how two charts connect:",
    body: "Save another person's chart in Soul for a short reading of how your two charts connect.",
  },
];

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

/** Uses the existing Create account tab. Does not submit the form. */
function openCreateAccount() {
  if (clickCreateTab()) {
    scrollToCard();
    return;
  }
  document.querySelector<HTMLButtonElement>("[data-testid='login-back-to-signin']")?.click();
  window.setTimeout(() => {
    clickCreateTab();
    scrollToCard();
  }, 0);
}

export function HumanDesignGuide() {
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
    return () => cards.forEach((card) => card.removeEventListener("toggle", onToggle));
  }, []);

  return (
    <div className="login-hd-wrap" lang="en" data-testid="login-hd-guide">
      <p className="scroll-cue" data-testid="login-hd-cue">
        New to Human Design? <a href="#what-is-hd">Start with the five ideas below.</a>
      </p>

      <section className="hd" id="what-is-hd" aria-labelledby="hd-title" data-testid="login-hd-section">
        <div className="hd-inner">
          <div className="hd-intro">
            <div>
              <p className="hd-kicker">New to Human Design</p>
              <h2 className="hd-title" id="hd-title">
                What is Human Design?
              </h2>
              <p className="hd-lede">
                Why does one person run on steady, all-day energy while another works best in focused bursts? Why does
                advice that works for a friend leave you flat? <strong>Human Design offers a map for questions like these.</strong>{" "}
                Using your birth date, time, and place, it draws a bodygraph: nine centers joined by channels, with 64
                gates along the way.
              </p>
              <p className="hd-lede">
                A bodygraph shows where your energy runs steadily and where you stay open to the world around you.
                Baseline calculates your map and translates it into a practical daily guide.
              </p>
            </div>
            <figure className="bg-figure" aria-label="Abstract bodygraph">
              {/* Editorial plate from the locked PNG. next/image's wrapper would fight the 4:5 crop. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="bg-plate"
                src="/login/hd-intro-bodygraph.png"
                alt="Abstract Human Design bodygraph. Filled shapes are defined centers, outlined shapes are open centers, and small gold dots mark gates."
                width={1200}
                height={1500}
              />
              <ul className="key">
                <li>
                  <span className="swatch filled" aria-hidden="true" />
                  <span>
                    <strong>Defined centers (filled):</strong> Energy that runs consistently in you.
                  </span>
                </li>
                <li>
                  <span className="swatch open" aria-hidden="true" />
                  <span>
                    <strong>Open centers (outline):</strong> Areas that take in and amplify what is around you.
                  </span>
                </li>
                <li>
                  <span className="swatch gate" aria-hidden="true" />
                  <span>
                    <strong>Gates (gold dots):</strong> Specific themes that sit at each end of a channel.
                  </span>
                </li>
              </ul>
              <figcaption>Illustrative bodygraph. Your own will look different.</figcaption>
            </figure>
          </div>

          <div className="split" ref={splitRef}>
            <div className="rail-wrap">
              <p className="rail-label" id="rail-label">
                Five chapters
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
                      <span className="lbl">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div>
              <Panel id="loop" chapter={chapter} step="01 of 05" title="Three questions every chart answers">
                <p className="lead">
                  Before any smaller detail, a chart answers three core questions: what kind of energy you carry, how to
                  engage with life with less friction, and how to recognize a reliable yes or no. In Human Design these
                  are your Type, your Strategy, and your Authority.
                </p>
                <ol className="seq3">
                  <li>
                    <span className="step-n" aria-hidden="true">
                      1
                    </span>
                    <div>
                      <h4>Type</h4>
                      <p>
                        Your baseline energy pattern: steady and responsive, fast and responsive, initiating, guiding, or
                        reflective. The next chapter opens all five.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span className="step-n" aria-hidden="true">
                      2
                    </span>
                    <div>
                      <h4>Strategy</h4>
                      <p>The way of engaging with life that creates the least friction for your type. Each type has its own.</p>
                    </div>
                  </li>
                  <li>
                    <span className="step-n" aria-hidden="true">
                      3
                    </span>
                    <div>
                      <h4>Authority</h4>
                      <p>
                        Your personal decision filter. Rather than deciding from the mind alone, Authority points to where
                        a trustworthy answer shows up for you, such as a gut response, an emotional wave that clears with
                        time, or a quick intuitive hit.
                      </p>
                    </div>
                  </li>
                </ol>
                <div className="drift-note">
                  <h4>When the three drift apart</h4>{" "}
                  <p>
                    Pushing from willpower alone leaves a familiar feeling behind: frustration, anger, bitterness, or
                    disappointment. Human Design treats those feelings as signals, not flaws.
                  </p>
                </div>
                <Hook label="Where Baseline starts">
                  Save your chart and these three sit together at the top of Snapshot, before anything else. If you take
                  only one thing from this guide, start here.
                </Hook>
                <nav className="panel-nav">
                  <span className="spacer" />
                  <button type="button" onClick={() => go("types")}>
                    Next: The five types
                  </button>
                </nav>
              </Panel>

              <Panel id="types" chapter={chapter} step="02 of 05" title="The five types">
                <p className="lead">
                  Every chart belongs to one of five types. Open a card to see how that type operates at its best, and
                  what signals it is working against the grain.
                </p>
                <div className="cards types">
                  <TypeCard
                    mark={<GeneratorMark />}
                    name="Generator"
                    one="Builds best when something real draws out a gut yes."
                    pills={[
                      { text: "Strategy: To Respond", growth: true },
                      { text: "Most common type", growth: false },
                    ]}
                  >
                    Steady work energy that switches on when life gives you something concrete to answer. Human Design
                    calls this motor the Sacral. At its best, the work feels satisfying. Frustration is the sign that you
                    started from pressure or said yes to please someone.
                  </TypeCard>
                  <TypeCard
                    mark={<ManifestingGeneratorMark />}
                    name="Manifesting Generator"
                    one="Moves fast after a real yes, and lets others know before changing course."
                    pills={[{ text: "Strategy: To Respond (then inform)", growth: true }]}
                  >
                    Sacral energy with a direct route to the Throat, the center of expression and action. Once something
                    is a true yes, you can move quickly, skip steps, and keep several tracks going at once. The speed
                    comes after the response, not in place of it. Things go well when the work satisfies you and the
                    people around you are not caught off guard.
                  </TypeCard>
                  <TypeCard
                    mark={<ManifestorMark />}
                    name="Manifestor"
                    one="Built to start things, and to let the people affected know first."
                    pills={[{ text: "Strategy: To Inform", growth: true }]}
                  >
                    An inner urge, then action. People sense you coming, which is why informing matters: it is a courtesy
                    that clears resistance, not a request for permission. Peace is the sign of a Manifestor on track.
                    Anger shows up when others control your pace, or when you act without a word.
                  </TypeCard>
                  <TypeCard
                    mark={<ProjectorMark />}
                    name="Projector"
                    one="Sees how people and systems work, and shares that insight where it is invited."
                    pills={[{ text: "Strategy: Wait for the Invitation", growth: true }]}
                  >
                    Here to guide rather than grind. Without a consistent Sacral motor, Projectors are not built for the
                    all-day doing of Generators. Energy returns through recognition and real rest. Success is guidance
                    that lands with people who asked for it. Bitterness follows when you push to be heard where no one
                    invited you in. For a Projector, &quot;not yet&quot; can be a complete answer.
                  </TypeCard>
                  <TypeCard
                    span
                    mark={<ReflectorMark />}
                    name="Reflector"
                    one="Takes in people and places, and gives big decisions about a month."
                    pills={[
                      { text: "Strategy: Wait a Lunar Cycle", growth: true },
                      { text: "Rarest type", growth: false },
                    ]}
                  >
                    With no defined centers, Reflectors sample and mirror their surroundings. Where you are, and who you
                    are with, matters more than for any other type. The right community leaves you feeling surprisingly
                    like yourself. Surprise and delight mark a Reflector in a healthy place. Disappointment arrives when
                    a choice is rushed or the setting does not suit you.
                  </TypeCard>
                </div>
                <Hook label="Curious which one is yours?">
                  Your type comes from how your centers connect, so a quiz cannot guess it. Create your chart and
                  Baseline names your Type, Strategy, and Authority.
                </Hook>
                <nav className="panel-nav">
                  <button type="button" onClick={() => go("loop")}>
                    Previous: Type, Strategy, Authority
                  </button>
                  <span className="spacer" />
                  <button type="button" onClick={() => go("profile")}>
                    Next: Profile and Incarnation Cross
                  </button>
                </nav>
              </Panel>

              <Panel id="profile" chapter={chapter} step="03 of 05" title="Profile and Incarnation Cross">
                <p className="lead">
                  Type shows how your energy moves. Profile shows how you learn and move through life, and your
                  Incarnation Cross names the broader theme running through what you do and care about.
                </p>
                <p className="sub-h">Profile: two numbers, six lines</p>
                <p className="lead" style={{ marginTop: 0 }}>
                  A profile pairs two numbers, such as 1/3 or 4/6. The first line comes from the Personality side of your
                  chart, the conscious style you usually recognize in yourself. The second comes from the Design side,
                  which runs more quietly underneath.
                </p>
                <div
                  className="profile-pair"
                  role="img"
                  aria-label="Example profile 1/3: the first number, 1, is the Personality line; the second number, 3, is the Design line."
                  data-testid="login-hd-profile-pair"
                >
                  <div className="side p">
                    <span className="num" aria-hidden="true">
                      1
                    </span>
                    <span className="side-label" aria-hidden="true">
                      Personality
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
                      Design
                    </span>
                  </div>
                </div>
                <ul className="lines-six">
                  {LINES.map((line) => (
                    <li key={line.n} className={line.hl ? "hl" : undefined}>
                      <span className="ln" aria-hidden="true">
                        {line.n}
                      </span>
                      <div>
                        <b>{line.name}</b> {line.body}
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="sub-h">Incarnation Cross: your life theme</p>
                <p className="lead" style={{ marginTop: 0 }}>
                  Four primary gates form your Incarnation Cross: your conscious Personality Sun and Earth, and your
                  unconscious Design Sun and Earth. Together they describe a recurring life theme. Each Cross also
                  carries an angle showing where that theme plays out: Right Angle (focused on your personal path),
                  Juxtaposition (a fixed, singular focus), or Left Angle (worked out through other people).
                </p>
                <Hook label="Often the moment it clicks">
                  Many people arrive curious about their Type and stay when they read their Profile and Cross. Your full
                  profile reading and Cross breakdown wait inside Chart, under Deep dive, once your chart is saved.
                </Hook>
                <nav className="panel-nav">
                  <button type="button" onClick={() => go("types")}>
                    Previous: The five types
                  </button>
                  <span className="spacer" />
                  <button type="button" onClick={() => go("gates")}>
                    Next: Gates, channels, and day weather
                  </button>
                </nav>
              </Panel>

              <Panel id="gates" chapter={chapter} step="04 of 05" title="Gates, channels, and day weather">
                <p className="lead">
                  Look closely at a bodygraph and you will see lines linking the centers. Each line is a channel with a
                  gate at both ends, and those 64 gates hold the specific themes of your chart. This is also where your
                  fixed birth chart meets the moving sky.
                </p>
                <p className="sub-h">Three states on the chart</p>
                <div className="states">
                  <figure className="state">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="state-img" src="/login/state-defined.png" alt="" width={640} height={400} />
                    <figcaption className="state-cap">
                      <b>Defined channel:</b>
                      <span>You hold both gates from birth, so that theme runs steadily in you every day.</span>
                    </figcaption>
                  </figure>
                  <figure className="state">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="state-img" src="/login/state-hanging.png" alt="" width={640} height={400} />
                    <figcaption className="state-cap">
                      <b>Hanging gate:</b>
                      <span>You hold one gate, while the other end stays open.</span>
                    </figcaption>
                  </figure>
                  <figure className="state bridge">
                    <div className="state-art">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="state-img" src="/login/state-bridge.png" alt="" width={640} height={400} />
                      <span className="sky-tag" aria-hidden="true" data-testid="login-hd-sky-tag">
                        {SKY_LABEL}
                      </span>
                    </div>
                    <figcaption className="state-cap">
                      <b>Temporary bridge:</b>
                      <span>
                        As the Sun, Moon, and planets move, they activate gates across the board. When a transit lands
                        on the missing end of your hanging gate, it completes the channel for a few hours or days.
                      </span>
                    </figcaption>
                  </figure>
                </div>
                <p className="sub-h">How day weather works</p>
                <p className="lead" style={{ marginTop: 0 }}>
                  Your birth chart stays fixed for life. Above it, the planets keep moving. Baseline calls the daily mix
                  of your chart and today&apos;s transits chart weather, and it lives on your Today screen.
                </p>
                <div className="day-pair">
                  <div className="day-card">
                    <YourChartSvg />
                    <div className="cap">
                      <h4>Your chart</h4>
                      <p>Set at birth. The same centers, channels, and gates every day.</p>
                    </div>
                  </div>
                  <div className="day-card">
                    <TodaysSkySvg />
                    <div className="cap">
                      <h4>{SKY_TITLE}</h4>
                      <p>Sun, Moon, and planets on the move, lighting up gates as they go.</p>
                    </div>
                  </div>
                </div>
                <ul className="meet">
                  <li>
                    <b>Bridges:</b> A passing transit can complete a hanging gate for a stretch, making a theme you only
                    half carry feel suddenly whole.
                  </li>
                  <li>
                    <b>Open centers:</b> Transits can add temporary pressure or pull through the centers that absorb what
                    is around you.
                  </li>
                  <li>
                    <b>Passing themes:</b> Some topics feel louder for a few days, then fade as the planets move on.
                  </li>
                  <li>
                    <b>The room you are in:</b> People and places also condition open centers. Reflectors notice this
                    most because every center is open for them.
                  </li>
                </ul>
                <Hook label="Where the two layers meet">
                  Today lists the bridges active for you right now and how long they last. They are passing weather, not
                  a permanent change in who you are.
                </Hook>
                <nav className="panel-nav">
                  <button type="button" onClick={() => go("profile")}>
                    Previous: Profile and Incarnation Cross
                  </button>
                  <span className="spacer" />
                  <button type="button" onClick={() => go("protocols")}>
                    Next: From day weather to Protocols
                  </button>
                </nav>
              </Panel>

              <Panel id="protocols" chapter={chapter} step="05 of 05" title="From day weather to Protocols">
                <p className="lead">
                  You cannot change the sky, and you do not need to memorize 64 gates to use your chart. Baseline turns
                  your design and today&apos;s weather into a short, checkable list for morning, midday, and evening.
                </p>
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
                    <span className="morn">Morning</span>
                    <span className="mid">Midday</span>
                    <span className="eve">Evening</span>
                  </div>
                  <ul className="proto-list" data-testid="login-hd-protocols">
                    {PROTOCOLS.map((item) => (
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
                    Previous: Gates, channels, and day weather
                  </button>
                  <span className="spacer" />
                </nav>
              </Panel>
            </div>
          </div>

          <div className="cta-band">
            <div>
              <h3>What happens after you create an account</h3>
              <ol className="path steps3">
                <li>
                  <b>Enter your birth details</b>
                  {"Add your birth date, time, and place. Even an approximate time is enough to start."}
                </li>
                <li>
                  <b>Read your Snapshot</b>
                  {"Your Type, Strategy, Authority, Profile, and Incarnation Cross appear together at the top of Chart, with Deep dive ready when you want more."}
                </li>
                <li>
                  <b>Open Today and Protocols</b>
                  {"See today's active bridges and open your daily protocol list."}
                </li>
              </ol>
            </div>
            <div className="cta-actions">
              <button type="button" className="chip solid" data-testid="login-hd-create" onClick={openCreateAccount}>
                Create account
              </button>
              <button type="button" className="chip" data-testid="login-hd-signin" onClick={scrollToHero}>
                Sign in
              </button>
            </div>
          </div>

          <p className="footer-note" data-testid="login-hd-footer">
            Informational only, not medical advice.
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
