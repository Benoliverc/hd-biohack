"""Today transit → moment → Move + kit slot (deterministic, no LLM).

Commercial rules (not UI copy):
- Never map a gate/center/transit directly to a supplement or dose.
- Move is free; live kit rotation is Pro.
- Dose text only when already on the kit inventory notes row.
"""
from __future__ import annotations

from datetime import date, timedelta
import re
from typing import Any, Literal

from .rules import MAIN_ACTION_MAX_WORDS, TYPE_SLUG, _word_count

Moment = Literal[
    "mental_pressure",
    "emotional_wave",
    "borrowed_fuel",
    "quiet_sky",
    "surplus",
    "recover",
]

WhenSlot = Literal["morning", "midday", "evening"]

MOMENTS: tuple[Moment, ...] = (
    "mental_pressure",
    "emotional_wave",
    "borrowed_fuel",
    "quiet_sky",
    "surplus",
    "recover",
)

# Human noun for empty/Free kit placeholder (i18n keys map from these).
MOMENT_NOUN: dict[Moment, Literal["calm", "focus", "recovery"]] = {
    "mental_pressure": "focus",
    "emotional_wave": "calm",
    "borrowed_fuel": "recovery",
    "quiet_sky": "calm",
    "surplus": "focus",
    "recover": "recovery",
}

MOMENT_WHEN: dict[Moment, WhenSlot] = {
    "mental_pressure": "morning",
    "emotional_wave": "midday",
    "borrowed_fuel": "morning",
    "quiet_sky": "evening",
    "surplus": "morning",
    "recover": "evening",
}

# Soft siblings for Pro down-ranking (never ban a type forever).
MOMENT_SIBLINGS: dict[Moment, tuple[Moment, ...]] = {
    "surplus": ("surplus", "borrowed_fuel"),
    "borrowed_fuel": ("borrowed_fuel", "surplus"),
    "recover": ("recover", "quiet_sky"),
    "quiet_sky": ("quiet_sky", "recover", "mental_pressure"),
    "mental_pressure": ("mental_pressure", "quiet_sky"),
    "emotional_wave": ("emotional_wave", "quiet_sky"),
}

# Type x energy-band Move pools. English here is the source of truth.
# quiet = levels 1-2, steady = 3, charged = 4-5. First line is the no-chart pick.
OFFICIAL_MOVE_TYPES: tuple[str, ...] = (
    "Generator",
    "Manifesting Generator",
    "Manifestor",
    "Projector",
    "Reflector",
)

MOMENT_MOVES: dict[tuple[str, str], tuple[str, ...]] = {
    ("Generator", "quiet"): (
        "Only say yes to what you really want to do. Rest first.",
        "A clear yes can wait. Rest until your body actually wants the next step.",
        "Stay with rest until a clear yes shows up in your body.",
        "Let a clear yes arrive before you answer anyone today.",
        "Move only after a clear yes. Keep the morning for rest.",
        "A clear yes is the only start. Until then, stay with real rest.",
        "Wait until a clear yes is in your body before you take on a task.",
        "Pause the list until a clear yes is easy to feel.",
        "Give your body quiet time until a clear yes is obvious.",
        "A clear yes is the only reason to begin. Skip the push until then.",
        "Sit with the day until a clear yes picks the next step.",
        "Act only from a clear yes, and leave the extra plans alone.",
        "A clear yes can come later. Protect the slow hours until it does.",
        "Hold still until a clear yes feels simple and solid.",
    ),
    ("Generator", "steady"): (
        "Wait for a clear yes, then give that one response your full attention.",
        "Answer the clear yes in front of you, and leave the rest untouched.",
        "Let a clear yes choose the task, then stay with it.",
        "One clear yes is enough for a steady day.",
        "Respond to a clear yes, then keep the rest of the day simple.",
        "When a clear yes appears, do that and stop looking for more.",
        "A clear yes gets one clean response. Nothing extra gets added.",
        "Meet the clear yes with one action, then return to an easy pace.",
        "Follow the clear yes that is already here, and do not hunt for a second one.",
        "Give the clear yes a full effort, and leave the afternoon unplanned.",
        "A clear yes sets the pace. Match it with one response and nothing piled on.",
        "Start from a clear yes, and finish that response before you look up.",
        "Move only with a clear yes, and keep a steady rhythm around it.",
        "The clear yes in your body picks today. Give it one honest response.",
    ),
    ("Generator", "charged"): (
        "Use the extra energy on the clear yes, and let the surplus stay with that.",
        "A clear yes can take the extra fuel today. Put it there, not on a longer list.",
        "Spend the extra energy only where a clear yes is loud.",
        "Let the clear yes use today's extra energy, then leave a margin.",
        "The extra energy belongs to one clear yes. Give it room and stop there.",
        "Ride the clear yes while the energy is high, and do not open a second project.",
        "Put today's extra energy behind a clear yes you can feel right now.",
        "A strong clear yes gets the surplus. The rest of the list can wait.",
        "High energy still starts with a clear yes. Use it there and keep the edges open.",
        "Answer the clear yes with the extra energy, then stop before you add more work.",
        "Let the surplus serve one clear yes. Do not turn it into extra commitments.",
        "A clear yes plus extra energy is plenty. Finish that and leave space after it.",
        "Give the extra push to a clear yes, and keep the evening free.",
        "When energy runs high, follow the clear yes and leave the other ideas for later.",
    ),
    ("Manifesting Generator", "quiet"): (
        "Do one clear yes at a time, then pause. Tell anyone affected before you pivot.",
        "A clear yes comes first. Inform people before you switch to a second start.",
        "Slow the pace to one clear yes. Tell others before you accelerate or pivot.",
        "A clear yes, then inform, before any second start. Rest between bursts.",
        "One clear yes, then tell people before you pivot, and pause after that.",
        "Stay with the first clear yes. Inform before a second start replaces it.",
        "A clear yes sets the only start. Tell the people involved before you pivot.",
        "Pause after a clear yes. Inform before you accelerate into anything else.",
        "Begin with one clear yes. Inform before you open a second start.",
        "Let the body give a clear yes. Tell people before a pivot, then rest a moment.",
        "One clear yes is the whole quiet day. Inform before you pivot away from it.",
        "Wait for a clear yes, then tell people before you pivot, and stop there.",
        "A clear yes can be small today. Inform before you accelerate or pivot.",
        "A clear yes and a quick tell come before any pivot. Hold the next start.",
    ),
    ("Manifesting Generator", "steady"): (
        "Wait for a clear yes, tell the people it affects, then do one thing and stop.",
        "A clear yes leads. Tell people before you pivot to a second start.",
        "Respond to a clear yes, and inform before you accelerate past that response.",
        "One clear yes, then a tell, before you switch to a second start.",
        "Let a clear yes choose the work. Inform anyone a pivot would affect.",
        "Start only after a clear yes, and inform before you add a second start.",
        "A clear yes gets your effort. Tell people before you pivot the plan.",
        "Move with a clear yes. Inform before you accelerate or pivot.",
        "Give the clear yes your attention, and tell others before a second start.",
        "A steady day is one clear yes. Inform before you accelerate past it.",
        "Follow a clear yes, and tell people before the pivot happens.",
        "The clear yes comes first. Inform before a surprise second start.",
        "Answer a clear yes and tell the people it touches before you pivot.",
        "Keep one clear yes in motion. Inform before you jump to a second start.",
    ),
    ("Manifesting Generator", "charged"): (
        "Put the extra energy into one clear yes, then tell the people it affects.",
        "Put extra energy into a clear yes, and inform before you accelerate.",
        "A clear yes can take the surplus. Tell people before you pivot or open a second start.",
        "Use the extra energy on a clear yes. Inform before any faster second start.",
        "High energy still waits for a clear yes. Tell others before you accelerate.",
        "Spend the surplus on a clear yes, then inform before you pivot direction.",
        "A clear yes gets the extra fuel. Inform before you pivot into a second start.",
        "Let the extra energy follow a clear yes. Tell people before you accelerate.",
        "One clear yes absorbs the extra energy. Inform before a second start or a pivot.",
        "Ride one clear yes with the extra energy. Inform before you accelerate past it.",
        "The surplus belongs to a clear yes. Tell the people it affects before you pivot.",
        "Name the clear yes and inform people before you pivot with the extra energy.",
        "A loud clear yes can use the surplus. Inform before you open a second start.",
        "Channel the extra energy into a clear yes, and tell people before you accelerate.",
    ),
    ("Manifestor", "quiet"): (
        "Tell only the people who need to know, then rest. Protect quiet time.",
        "Inform the one person who must know, then protect a quiet stretch of rest.",
        "Give a short tell before you do anything, and keep the rest of the day quiet.",
        "Inform first, even on a low day, and then leave space to rest.",
        "Tell the people it touches before you move, and keep the move very small.",
        "A quiet day still starts with a tell. Inform, then rest.",
        "Inform who needs to know, and do not fill the day after that.",
        "Tell the relevant people, then guard the quiet hours that follow.",
        "Inform before any small step, and let the rest of the day stay empty.",
        "Start with a heads-up to the key person, then rest.",
        "Tell first. A low day is for rest after people know the plan.",
        "Inform the circle that matters, then step back and recover your quiet.",
        "Give the heads-up while energy is low, and leave the action for later.",
        "Tell people the day will be quiet, then actually keep it quiet.",
    ),
    ("Manifestor", "steady"): (
        "Tell the people it will affect, then start one clear thing.",
        "Inform before you begin, and keep the work to one clear start.",
        "A heads-up comes first. Then begin the one thing you already named.",
        "Tell the people involved, and let one clear start be the whole effort.",
        "Inform the key person, then move on a single clear piece of work.",
        "Start only after you tell the people it will affect.",
        "Give a heads-up, then do the one clear thing and leave the rest.",
        "Inform early so nobody is surprised, then take one clean step.",
        "Tell first, then use the steady energy on one clear start.",
        "The heads-up is the start. One clear thing follows, and then you stop.",
        "Inform the people who live with the result, then begin.",
        "Tell what you are about to do, and keep the day to that one start.",
        "A steady day still needs a tell before the first move.",
        "Inform, then act. One clear thing is enough once people know.",
    ),
    ("Manifestor", "charged"): (
        "Inform the key person first, then use today's extra fuel to push one clear thing across the line.",
        "Give a quick heads-up before you move. High energy lands cleaner when people aren't surprised.",
        "Inform first. Use the extra energy to start one thing you've already mentioned, then leave margin.",
        "Inform before you spend the extra fuel, and push one clear finish.",
        "Tell the key person, then put the high energy into one clear push.",
        "A heads-up first. Then use the extra energy on the thing you already named.",
        "Inform the people it will hit, and leave margin after the strong start.",
        "Tell them before the surge. One clear push, then space around it.",
        "Give the heads-up while energy is high, then drive one clear thing to done.",
        "Inform first so the extra fuel does not land as a surprise.",
        "Tell the key person what the extra energy is for, then use it there.",
        "High energy still waits for the tell. Inform, then push one clear line.",
        "A quick heads-up, then one strong finish, and real margin after it.",
        "Inform before the big push. Extra fuel works better when people already know.",
    ),
    ("Projector", "quiet"): (
        "Wait for an invitation before you spend a quiet day. Rest, and do not offer advice unless someone asks.",
        "An invitation can wait. Rest, and do not chase work that nobody asked for.",
        "Recognition is the start. Until it comes, rest and keep your advice to yourself.",
        "Wait until you are invited in. A quiet day is for rest, not for chasing.",
        "Let recognition find you. Do not offer advice while you are this tired.",
        "The invitation comes before any effort. Rest until someone truly asks you in.",
        "Hold for an invitation. Rest is the right use of a low day.",
        "Wait for recognition before you lean in. Do not chase, and do not advise.",
        "An invitation is the only reason to spend energy today. Rest until it is real.",
        "Stay with rest until you are invited. Unasked advice can wait.",
        "Recognition first, then rest. Do not go looking for work.",
        "A real invitation can arrive later. Rest now, and do not chase it.",
        "Wait for an invitation, and use the waiting itself as rest.",
        "You are invited to rest until someone asks. Do not chase a role today.",
    ),
    ("Projector", "steady"): (
        "Wait for the invitation. Wait until someone truly invites you in before you lean in.",
        "A clear invitation comes before you spend a steady day of effort.",
        "Wait until you are invited in, then give that one request your attention.",
        "Recognition is the green light. Until then, keep your effort in reserve.",
        "Lean in only after a real invitation, and keep the help specific.",
        "The invitation sets the work. Do the thing you were asked, and then stop.",
        "Wait for recognition before you offer the sharp read you are holding.",
        "An invitation is the start, or you wait. A steady day does not need a chase.",
        "Hold your read until the invitation is clear, then answer only that.",
        "Wait to be invited before you take on the steady work in front of you.",
        "Recognition first. Then one piece of help, and a clean stop.",
        "A true invitation gets a full response. Everything unasked can wait.",
        "Do not begin until the invitation is real and specific.",
        "Stay available, and move only when the invitation actually arrives.",
    ),
    ("Projector", "charged"): (
        "Wait for the clear invitation before spending today's extra fuel. Save your sharpest read for who asks.",
        "Hold your advice until you're invited in. Use the spare energy for one quiet task, then rest.",
        "Wait for the invitation, and help only where you've been asked. Don't take on more just because you have energy.",
        "Extra fuel waits for a clear invitation. Then your sharpest read has a place.",
        "You are invited, so the extra energy can go to that one request, and then you can rest.",
        "Recognition before surplus. Use the extra energy only for the person who asked.",
        "A clear invitation can take today's extra fuel. Keep the rest of it unspent.",
        "Wait until you are invited before you spend the high energy on anyone's problem.",
        "The invitation decides where the extra energy goes. Do not invent more work.",
        "Hold the surplus until recognition arrives, then give one precise help.",
        "Wait for the invitation first. High energy is not a reason to jump in.",
        "Save the extra fuel for the invitation that is specific and welcome.",
        "An invitation lets you use the spare energy once, and then you rest.",
        "Wait for recognition before the extra energy becomes extra work.",
    ),
    ("Reflector", "quiet"): (
        "Sample the day slowly, and let a lunar cycle hold any big decision.",
        "Do not lock a choice while energy is low. Give it time to decide.",
        "Notice the room, and give major choices time to turn before you answer.",
        "Wait with the big calls. A lunar cycle can carry what a tired day cannot.",
        "Change nothing final today. Leave time to decide, and keep the day light.",
        "Sample a calmer spot without locking a plan. Big decisions can wait.",
        "Let the lunar cycle hold the question. Today is for sampling, not a final yes.",
        "Do not rush a decision. Give it time to turn, and rest where the place feels right.",
        "A low day is for noticing. Major choices get time to decide, not a fast answer.",
        "Sample without locking anything in. The lunar cycle can keep the big calls.",
        "Stay with what you sample today. Do not lock big decisions on a quiet day.",
        "Give the choice time to turn. A quiet day is the wrong moment to lock it.",
        "Let time carry the big decisions. Sample the room, and leave the answer open.",
        "Without locking a plan, rest and sample. Big decisions wait for more time.",
    ),
    ("Reflector", "steady"): (
        "Spend time in a place that feels right. Don't lock big decisions today.",
        "Sample the steady hours without locking a direction. Let the lunar cycle hold the rest.",
        "A full lunar cycle can hold the big call. Today, stay where the room feels right.",
        "Do not lock the plan. Give major choices time, and keep sampling.",
        "Notice what the place does to you. Big decisions get time to turn.",
        "Wait before a yes that would be hard to undo. Give big decisions time to turn.",
        "Sample two rooms if you need to, without rushing a decision.",
        "The lunar cycle keeps the major choice. You only notice how today feels.",
        "Don't lock a big decision just because the day feels even. Give it time.",
        "Stay with sampling. Time to decide can be longer than one steady day.",
        "A place that feels right is enough. Leave big decisions time to turn.",
        "Without rushing a yes, spend the day where you feel most like yourself.",
        "Let the decision sit. A lunar cycle is the right length for a big call.",
        "Sample, then wait. Do not lock big decisions while the day is only steady.",
    ),
    ("Reflector", "charged"): (
        "Sample today's extra buzz without locking anything in. Let a full lunar cycle hold the big calls.",
        "Notice the extra charge in the room without rushing a yes. Give major choices time to turn.",
        "Extra buzz is for sampling, not a final yes. Let the lunar cycle hold the big calls.",
        "Feel the high energy without locking a plan. Major choices get time to turn.",
        "The extra charge can be tasted. Do not lock big decisions while it is loud.",
        "Sample the bright mood, and give major choices time to decide.",
        "Without rushing a yes, let the extra energy stay in the room you are sampling.",
        "A lunar cycle still holds the big call, even when today feels full of fuel.",
        "High energy is a sample, not a signature. Leave time to decide the large things.",
        "Notice the charge, and do not lock anything the lunar cycle should carry.",
        "Use the extra buzz to sample more than one place, without locking the choice.",
        "Give major choices time to turn, even when the day feels ready to sprint.",
        "The surplus is information. Let a lunar cycle decide, and do not lock it today.",
        "Sample the extra charge without rushing a decision. Big calls can wait for time to turn.",
    ),
}
HISTORY_WINDOW_DAYS = 14
# Prefer a sibling when primary completion rate is below this and sibling is above.
DOWNRANK_PRIMARY_MAX = 0.30
DOWNRANK_SIBLING_MIN = 0.45


def _as_set(values: Any) -> set[str]:
    if not values:
        return set()
    return {str(v) for v in values}


def pick_dominant_moment(
    *,
    hd_type: str,
    natal_defined: set[str],
    newly: set[str],
    bridges: list[dict[str, Any]],
    energy_level: int,
) -> Moment:
    """Same priority order as `_energy_band` first-match — never maps to a drug."""
    from ..hd.channels import MOTORS

    motor_new = newly & MOTORS
    sacral_borrowed = "Sacral" in newly
    root_borrowed = "Root" in newly
    sp_borrowed = "Solar_Plexus" in newly
    heart_borrowed = "Heart" in newly
    sacral_natal = "Sacral" in natal_defined
    projector_like = hd_type in ("Projector", "Reflector")
    quiet = (not newly) and (not bridges)
    motor_bridges = [
        b for b in bridges if _as_set(b.get("centers")) & MOTORS
    ]

    # 1. Hyper / Root-without-Sacral
    if len(motor_new) >= 2 and "Root" in motor_new:
        return "surplus"
    if sacral_borrowed and root_borrowed:
        return "surplus"
    if sp_borrowed and root_borrowed:
        return "surplus"
    if sacral_borrowed and heart_borrowed:
        return "surplus"
    if len(motor_bridges) >= 3:
        return "surplus"
    # 2. Borrowed motor (must precede root_borrowed to match _energy_band)
    if sacral_borrowed or heart_borrowed:
        return "borrowed_fuel"
    if len(motor_bridges) >= 2:
        return "borrowed_fuel"
    if root_borrowed and not sacral_borrowed and (not sacral_natal or projector_like):
        return "recover"
    if hd_type in ("Generator", "Manifesting Generator") and sacral_natal:
        for b in bridges:
            if "Sacral" in _as_set(b.get("centers")):
                return "borrowed_fuel"

    # Emotional wave (Solar Plexus borrow) — after motors, before mind-only
    if sp_borrowed:
        return "emotional_wave"

    # 3. Mind-only overlay
    if newly and newly <= {"Head", "Ajna"}:
        return "mental_pressure"

    # Quiet sky
    if projector_like and quiet:
        return "quiet_sky"
    if quiet and energy_level <= 3:
        return "quiet_sky"

    # 4. Else energy / Sun-theme band (moment still from the six)
    if energy_level >= 5:
        return "surplus"
    if energy_level == 4:
        return "surplus" if not sacral_borrowed else "borrowed_fuel"
    if energy_level <= 2:
        return "recover"
    return "quiet_sky"


def _cap_words(text: str) -> str:
    t = text.strip().rstrip(".") + "."
    if _word_count(t) <= MAIN_ACTION_MAX_WORDS:
        return t
    words = t.replace("—", " ").split()
    return " ".join(words[:MAIN_ACTION_MAX_WORDS]).rstrip(".,;") + "."


def _history_rates(
    history: list[dict[str, Any]] | None,
    *,
    day_key: str | None = None,
) -> dict[str, tuple[int, int]]:
    """moment → (done_count, seen_count) from prior today-move:* completions."""
    cutoff: str | None = None
    if day_key:
        try:
            anchor = date.fromisoformat(day_key)
            cutoff = (anchor - timedelta(days=HISTORY_WINDOW_DAYS)).isoformat()
        except ValueError:
            cutoff = None
    rates: dict[str, list[int]] = {}
    for row in history or []:
        row_day = str(row.get("day") or "")
        if day_key and row_day and row_day >= day_key:
            continue
        if cutoff and row_day and row_day < cutoff:
            continue
        item_id = str(row.get("item_id") or "")
        if not item_id.startswith("today-move:"):
            continue
        parts = item_id.split(":")
        if len(parts) < 2:
            continue
        moment = parts[1]
        if moment not in MOMENTS:
            continue
        bucket = rates.setdefault(moment, [0, 0])
        bucket[1] += 1
        if row.get("done"):
            bucket[0] += 1
    return {k: (v[0], v[1]) for k, v in rates.items()}


def _completion_rate(done: int, seen: int) -> float:
    if seen <= 0:
        return 0.5  # neutral — no penalty for never offered
    return done / seen


def select_moment_with_history(
    primary: Moment,
    *,
    history: list[dict[str, Any]] | None,
    pro: bool,
    day_key: str,
) -> Moment:
    """Pro adaptive ranking after ~14 days; Free always keeps primary."""
    if not pro:
        return primary
    rates = _history_rates(history, day_key=day_key)
    total_seen = sum(seen for _, seen in rates.values())
    if total_seen < HISTORY_WINDOW_DAYS:
        return primary
    siblings = MOMENT_SIBLINGS.get(primary, (primary,))
    primary_rate = _completion_rate(*rates.get(primary, (0, 0)))
    best = primary
    best_rate = primary_rate
    for sib in siblings:
        rate = _completion_rate(*rates.get(sib, (0, 0)))
        if rate > best_rate + 1e-9:
            best = sib
            best_rate = rate
        elif abs(rate - best_rate) < 1e-9 and sib != best:
            # Stable tie-break on day_key
            import hashlib

            digest = hashlib.sha256(f"{day_key}|moment|{sib}|{best}".encode()).hexdigest()
            if int(digest[:8], 16) % 2 == 0:
                best = sib
    if best != primary:
        if primary_rate <= DOWNRANK_PRIMARY_MAX and best_rate >= DOWNRANK_SIBLING_MIN:
            return best
        if primary_rate < best_rate - 0.25:
            return best
    return primary


def _norm_move_text(text: str) -> str:
    return " ".join(_cap_words(text).lower().split())


def prior_move_texts(
    history: list[dict[str, Any]] | None,
    day_key: str,
) -> list[str]:
    """Earlier-day offered Move labels for this person (from completion history)."""
    out: list[str] = []
    for row in history or []:
        if not str(row.get("item_id") or "").startswith("today-move:"):
            continue
        day = str(row.get("day") or "")
        if day and day >= day_key:
            continue
        label = str(row.get("label") or "").strip()
        if label:
            out.append(label)
    return out


def sky_changed_from_payload(payload: dict[str, Any] | None) -> bool:
    """True when vs-yesterday / the daily signal shows the sky itself moved."""
    if not payload:
        return True
    sky_fields = {"moon", "sun", "earth", "hanging_pressure", "bridge", "newly_defined", "hanging", "centers"}
    vs = payload.get("vs_yesterday") or []
    if any(isinstance(d, dict) and str(d.get("field") or "") in sky_fields for d in vs):
        return True
    daily = payload.get("daily_signal") or {}
    if isinstance(daily, dict):
        source = str(daily.get("source") or "")
        quiet = bool(daily.get("quiet")) or source == "quiet"
        if source and source != "continuity" and not quiet:
            return True
    return False


RECENT_MOVE_WINDOW_DAYS = 7
# Move headlines only. Kit avoidance and the cross-account Move fetch stay on
# RECENT_MOVE_WINDOW_DAYS. Fact selection stays on its own seven day window.
# Rule: never yesterday's headline while another line in the bucket is free.
MOVE_HEADLINE_WINDOW_DAYS = 14


def _served_move_days(
    history: list[dict[str, Any]] | None,
    day_key: str,
    *,
    window_days: int = RECENT_MOVE_WINDOW_DAYS,
) -> dict[str, str]:
    """Normalized Move headline -> most recent earlier day this person was served it."""
    try:
        floor = (date.fromisoformat(day_key) - timedelta(days=window_days)).isoformat()
    except ValueError:
        floor = ""
    out: dict[str, str] = {}
    for row in history or []:
        if not str(row.get("item_id") or "").startswith("today-move:"):
            continue
        day = str(row.get("day") or "")
        if not day or day >= day_key or (floor and day < floor):
            continue
        label = str(row.get("label") or "").strip()
        if not label:
            continue
        norm = _norm_move_text(label)
        if day > out.get(norm, ""):
            out[norm] = day
    return out


def _served_today(
    history: list[dict[str, Any]] | None,
    day_key: str,
    moment: str,
) -> str | None:
    """Headline already served for this moment on the current novelty day (same-day stability)."""
    best_day = ""
    best: str | None = None
    for row in history or []:
        if str(row.get("item_id") or "") != f"today-move:{moment}":
            continue
        day = str(row.get("day") or "")
        label = str(row.get("label") or "").strip()
        if day and day >= day_key and label and day >= best_day:
            best_day, best = day, label
    return best



def energy_band_for_level(energy_level: int) -> str:
    """Map the existing 1-5 level. Do not change how that level is computed."""
    level = int(energy_level)
    if level <= 2:
        return "quiet"
    if level >= 4:
        return "charged"
    return "steady"


def move_pool_type(hd_type: str) -> str:
    """Official Type for the pool. A missing Type still uses one Strategy-first bucket."""
    if hd_type in OFFICIAL_MOVE_TYPES:
        return hd_type
    return "Generator"


def move_line_key(hd_type: str, band: str, index: int) -> str:
    slug = TYPE_SLUG.get(hd_type, "Generator")
    return f"today.move.{slug}.{band}.{index}"


def _moon_gate_token(moon_gate: int | str | None) -> str:
    """Stable empty token when the Moon gate is missing."""
    if moon_gate is None or moon_gate == "":
        return ""
    return str(moon_gate)


def select_move_text(
    moment: Moment,
    *,
    history: list[dict[str, Any]] | None,
    pro: bool,
    day_key: str,
    user_key: str | None = None,
    avoid_texts: list[str] | None = None,
    avoid_today_texts: list[str] | None = None,
    prior_texts: list[str] | None = None,
    sky_changed: bool = False,
    concrete: tuple[str, str] | None = None,
    chart_key: str | None = None,
    hd_type: str = "",
    energy_level: int = 3,
    moon_gate: int | str | None = None,
) -> tuple[str, str]:
    """Pick the Move from this Type and energy band. Returns (english_text, i18n_key).

    Salt, when a chart is present:
    f"{chart_key}|{iso_date}|{moon_gate}|{hd_type}|{energy_band}"
    No chart keeps the no-seed path: the first line of that Type x band bucket.
    Same-day reload returns the headline already stored for today-move:{moment}.
    The 14-day window drops any headline this chart was already served.
    Least-recent in this bucket is only for a bucket that is already exhausted.
    Cross-account avoid lists are a secondary filter inside this same pool.
    The Space micro is not a candidate, on a changed sky or an unchanged sky.
    pro, user_key, sky_changed, and concrete remain for callers and do not pick the pool.
    """
    import hashlib

    pool_type = move_pool_type(hd_type)
    band = energy_band_for_level(energy_level)
    options = MOMENT_MOVES[(pool_type, band)]
    if not chart_key:
        return _cap_words(options[0]), move_line_key(pool_type, band, 0)

    moon = _moon_gate_token(moon_gate)
    salt = f"{chart_key}|{day_key}|{moon}|{pool_type}|{band}"
    digest = int(hashlib.sha256(salt.encode()).hexdigest()[:8], 16)
    order = [(digest + i) % len(options) for i in range(len(options))]
    cands = [
        (_cap_words(options[i]), move_line_key(pool_type, band, i)) for i in order
    ]
    by_norm = {_norm_move_text(pair[0]): pair for pair in cands}

    today = _served_today(history, day_key, moment)
    if today and _norm_move_text(today) in by_norm:
        return by_norm[_norm_move_text(today)]

    served = _served_move_days(history, day_key, window_days=MOVE_HEADLINE_WINDOW_DAYS)
    if prior_texts is not None:
        for text in prior_texts:
            served.setdefault(_norm_move_text(text), "0000-00-00")

    fresh = [pair for pair in cands if _norm_move_text(pair[0]) not in served]
    other_blocked = {_norm_move_text(t) for t in (avoid_texts or []) if t}
    today_blocked = {_norm_move_text(t) for t in (avoid_today_texts or []) if t}
    blocked = other_blocked | today_blocked
    if fresh:
        open_lines = [pair for pair in fresh if _norm_move_text(pair[0]) not in blocked]
        # Personal window wins: a line this chart already had stays out while any
        # other line in this bucket is free, even if another account saw that line.
        return (open_lines or fresh)[0]

    return min(cands, key=lambda pair: served.get(_norm_move_text(pair[0]), ""))

def _slot_from_kit_when(when_text: str | None, fallback: WhenSlot) -> WhenSlot:
    raw = (when_text or "").lower()
    if any(w in raw for w in ("evening", "bed", "night", "wind-down", "wind down")):
        return "evening"
    if any(w in raw for w in ("midday", "afternoon", "lunch", "noon")):
        return "midday"
    if any(w in raw for w in ("morning", "breakfast", "am", "wake")):
        return "morning"
    return fallback


def _norm_name(s: str) -> str:
    return " ".join(str(s or "").lower().replace("_", " ").replace("-", " ").split())


def _name_in_usual(name: str, usual_norm: set[str]) -> bool:
    if not usual_norm or not name:
        return False
    n = _norm_name(name)
    if n in usual_norm:
        return True
    return any(u in n or n in u for u in usual_norm if len(u) >= 4)


def pick_kit_for_moment(
    *,
    moment: Moment,
    when: WhenSlot,
    owned_names: list[str],
    inventory_notes: dict[str, str] | None,
    energy_label: str,
    preferred_space: str,
    focus_centers: list[str] | None,
    day_key: str,
    avoid_supplement_ids: set[str] | None = None,
) -> dict[str, Any] | None:
    """One owned-kit item tagged to today's moment. Never invents a dose.

    Scores bank actions across the Move slot and other dayparts, then picks the
    best-fitting action — not the first hit in a morning-first fallback list.
    A weak morning exception must not beat a stronger evening-primary action.
    Callers that prefer ad-hoc should pass a non-usual owned_names subset.
    """
    if not owned_names:
        return None
    from ..biohack.kit_variety import pick_kit_lead

    # Salt day_key so Today kit rotation is offset from Protocols morning/midday/evening
    # leads that share the same HKT day (they still also avoid via kit_supplement_id).
    slot_order: list[WhenSlot] = [when]
    for fallback in ("morning", "evening", "midday"):
        if fallback != when and fallback not in slot_order:
            slot_order.append(fallback)  # type: ignore[arg-type]

    # Tie-break: Move slot first, then evening-primary banks over midday/morning.
    slot_rank = {when: 4, "evening": 3, "midday": 2, "morning": 1}

    candidates: list[tuple[int, int, WhenSlot, dict[str, Any]]] = []
    for slot in slot_order:
        hit_slot = pick_kit_lead(
            owned_names,
            slot=slot,
            energy_label=energy_label or "Steady",
            preferred_space=preferred_space or "focus",
            focus_centers=list(focus_centers or []),
            signal_source=None,
            day_key=f"{day_key}|today",
            avoid_supplement_ids=avoid_supplement_ids,
        )
        if not hit_slot:
            continue
        score = int(hit_slot.get("moment_score") or 0)
        candidates.append((score, int(slot_rank.get(slot, 0)), slot, hit_slot))

    if not candidates:
        return None

    # Prefer any positive moment fit across slots over zero-score slot-legal leftovers.
    scored = [c for c in candidates if c[0] > 0]
    pool = scored if scored else candidates
    _score, _rank, _slot, hit = max(pool, key=lambda c: (c[0], c[1]))
    matched = str(hit.get("matched_as") or hit.get("item") or "")
    item_name = str(hit.get("item") or "")
    notes_map = {
        k.strip().lower(): str(v).strip()
        for k, v in (inventory_notes or {}).items()
        if k and k.strip() and v and str(v).strip()
    }
    targets = [t for t in (matched.strip().lower(), item_name.strip().lower()) if t]
    dose = ""
    # Pass 1: exact normalized match
    for target in targets:
        if target in notes_map:
            dose = notes_map[target]
            break
    # Pass 2: whole-word boundary match, longest key first, minimum 3 chars
    if not dose:
        for key, val in sorted(notes_map.items(), key=lambda kv: len(kv[0]), reverse=True):
            if len(key) < 3:
                continue
            key_pat = re.compile(rf"\b{re.escape(key)}\b")
            for target in targets:
                if key_pat.search(target) or (
                    len(target) >= 3 and re.search(rf"\b{re.escape(target)}\b", key)
                ):
                    dose = val
                    break
            if dose:
                break
    slot = _slot_from_kit_when(str(hit.get("when") or ""), when)
    return {
        "name": str(hit.get("item") or matched),
        "matched_as": matched,
        "dose": dose,  # empty unless kit row notes already carry it
        "kit_supplement_id": str(hit.get("kit_supplement_id") or ""),
        "kit_action_id": str(hit.get("kit_action_id") or ""),
        "when": slot,
        "moment_chip": hit.get("moment_chip"),
        "why": str(hit.get("why") or ""),
    }


def _usual_norm_set(usual_names: list[str] | None) -> set[str]:
    return {_norm_name(n) for n in (usual_names or []) if str(n).strip()}


def _split_adhoc_owned(
    owned: list[str], usual_norm: set[str]
) -> tuple[list[str], list[str]]:
    """Return (adhoc_owned, usual_owned) preserving order."""
    if not usual_norm:
        return owned, []
    adhoc: list[str] = []
    usual: list[str] = []
    for n in owned:
        if _name_in_usual(n, usual_norm):
            usual.append(n)
        else:
            adhoc.append(n)
    return adhoc, usual


def _build_usual_delta(
    *,
    natal: dict[str, Any],
    energy_label: str,
    usual_owned: list[str],
    usual_when_by_name: dict[str, str] | None,
    moment_when: WhenSlot,
) -> dict[str, Any] | None:
    """Quiet ease / time-shift note against usual. Never shame; never invent doses."""
    if not usual_owned:
        return None
    usual_norm = _usual_norm_set(usual_owned)
    when_map = {
        _norm_name(k): v
        for k, v in (usual_when_by_name or {}).items()
        if v in ("morning", "midday", "evening")
    }

    # Ease: Natal decrease_or_pause that names a usual compound, or Low/Drained weather.
    try:
        from ..biohack.rules import build_natal_baseline
    except Exception:
        build_natal_baseline = None  # type: ignore[assignment]
    if build_natal_baseline is not None:
        baseline = build_natal_baseline(natal, inventory_names=usual_owned)
        for row in baseline.get("decrease_or_pause") or []:
            if not isinstance(row, dict):
                continue
            name = str(row.get("name") or "")
            note = str(row.get("note") or "")
            if not _name_in_usual(f"{name} {note}", usual_norm):
                continue
            # Pick a matching usual display name for the note.
            display = next(
                (u for u in usual_owned if _name_in_usual(u, {_norm_name(name)}) or _name_in_usual(name, {_norm_name(u)})),
                usual_owned[0],
            )
            return {
                "kind": "ease",
                "name": display,
                "text": "Quiet day for this usual item: ease if it fits. Not medical advice.",
            }

    if energy_label in ("Low", "Drained") and usual_owned:
        return {
            "kind": "ease",
            "name": usual_owned[0],
            "text": "Sky is quieter: easing a usual item is fine today.",
        }

    # Time-shift: usual_when set and today's Move slot differs, and bank allows the new slot.
    for u in usual_owned:
        uw = when_map.get(_norm_name(u))
        if not uw or uw == moment_when:
            continue
        # Confirm bank has a legal action in moment_when for this item.
        from ..biohack.kit_variety import pick_kit_lead

        hit = pick_kit_lead(
            [u],
            slot=moment_when,
            energy_label=energy_label or "Steady",
            preferred_space="focus",
            focus_centers=[],
            signal_source=None,
            day_key="usual-shift-probe",
        )
        if not hit:
            continue
        return {
            "kind": "time_shift",
            "name": u,
            "from_when": uw,
            "to_when": moment_when,
            "text": f"Usual is {uw}; today a {moment_when} window also fits.",
        }
    return None


def _kit_item_id(kit_item: dict[str, Any]) -> str:
    return f"today-kit:{kit_item.get('kit_supplement_id') or kit_item['name']}"


def _kit_avoid_token(kit_item: dict[str, Any]) -> str:
    return str(kit_item.get("kit_supplement_id") or kit_item.get("name") or "")


def _served_kit_days(
    history: list[dict[str, Any]] | None,
    day_key: str,
    *,
    window_days: int = RECENT_MOVE_WINDOW_DAYS,
) -> dict[str, str]:
    """Supplement id (or name) -> most recent earlier novelty day it was served."""
    try:
        floor = (date.fromisoformat(day_key) - timedelta(days=window_days)).isoformat()
    except ValueError:
        floor = ""
    out: dict[str, str] = {}
    for row in history or []:
        item = str(row.get("item_id") or "")
        if not item.startswith("today-kit:"):
            continue
        day = str(row.get("day") or "")
        if not day or day >= day_key or (floor and day < floor):
            continue
        sid = item.split(":", 1)[1].strip()
        if sid and day > out.get(sid, ""):
            out[sid] = day
    return out


def _least_recent_legal_kit(
    *,
    moment: Moment,
    when: WhenSlot,
    owned_names: list[str],
    inventory_notes: dict[str, str] | None,
    energy_label: str,
    preferred_space: str,
    focus_centers: list[str] | None,
    day_key: str,
    history: list[dict[str, Any]] | None,
) -> dict[str, Any] | None:
    """Legal owned item served longest ago. One-item kits may repeat. Never invents a dose."""
    served = _served_kit_days(history, day_key)
    hits: list[dict[str, Any]] = []
    seen: set[str] = set()
    for name in owned_names:
        hit = pick_kit_for_moment(
            moment=moment,
            when=when,
            owned_names=[name],
            inventory_notes=inventory_notes,
            energy_label=energy_label,
            preferred_space=preferred_space,
            focus_centers=focus_centers,
            day_key=day_key,
        )
        if not hit:
            continue
        token = _kit_avoid_token(hit)
        if not token or token in seen:
            continue
        seen.add(token)
        hits.append(hit)
    if not hits:
        return None
    return min(hits, key=lambda hit: (served.get(_kit_avoid_token(hit), ""), _kit_avoid_token(hit)))


def build_prescription(
    *,
    natal: dict[str, Any] | None,
    transit: dict[str, Any] | None,
    overlay: dict[str, Any] | None,
    energy_level: int,
    energy_label: str,
    preferred_space: str,
    day_key: str,
    owned_names: list[str] | None = None,
    inventory_notes: dict[str, str] | None = None,
    biohacking_unlocked: bool = False,
    history: list[dict[str, Any]] | None = None,
    avoid_supplement_ids: set[str] | None = None,
    usual_names: list[str] | None = None,
    usual_when_by_name: dict[str, str] | None = None,
    user_key: str | None = None,
    chart_key: str | None = None,
    avoid_move_texts: list[str] | None = None,
    avoid_move_texts_today: list[str] | None = None,
    sky_changed: bool = False,
    concrete_action: tuple[str, str] | None = None,
    pinned_kit_item_ids: set[str] | None = None,
) -> dict[str, Any]:
    """
    Three-line Today prescription: Move + From your kit + When.

    Free / empty kit → kit line is a placeholder (never silently omitted).
    Pro + kit → live rotated item; dose only from inventory notes.
    When a usual list exists, prefer owned weather-fit items that are not usual.
    """
    from ..hd.chart import daily_overlay_weather

    natal = natal or {}
    overlay = overlay or {}
    hd_type = str(natal.get("type") or "")
    natal_defined = _as_set(natal.get("defined_centers"))
    newly = _as_set(overlay.get("newly_defined_centers"))
    daily_newly, daily_bridges, _has_seasonal = daily_overlay_weather(overlay)

    primary = pick_dominant_moment(
        hd_type=hd_type,
        natal_defined=natal_defined,
        newly=daily_newly,
        bridges=daily_bridges,
        energy_level=energy_level,
    )
    moment = select_moment_with_history(
        primary,
        history=history,
        pro=bool(biohacking_unlocked),
        day_key=day_key,
    )
    from .novelty import gate_line

    moon, _moon_line = gate_line(transit, "Moon")
    move_text, move_key = select_move_text(
        moment,
        history=history,
        pro=bool(biohacking_unlocked),
        day_key=day_key,
        user_key=user_key,
        avoid_texts=avoid_move_texts,
        avoid_today_texts=avoid_move_texts_today,
        sky_changed=sky_changed,
        concrete=concrete_action,
        chart_key=chart_key,
        hd_type=hd_type,
        energy_level=energy_level,
        moon_gate="" if moon is None else moon,
    )
    when: WhenSlot = MOMENT_WHEN[moment]
    noun = MOMENT_NOUN[moment]
    owned = [str(n).strip() for n in (owned_names or []) if str(n).strip()]
    usual_norm = _usual_norm_set(usual_names)
    has_usual = bool(usual_norm)
    adhoc_owned, usual_owned = _split_adhoc_owned(owned, usual_norm)

    kit_item: dict[str, Any] | None = None
    kit_usual_applies = False
    show_live_kit = bool(biohacking_unlocked) and bool(owned)
    focus = sorted(daily_newly) or sorted(newly) or sorted(natal_defined)[:2]
    if show_live_kit:
        # Prefer ad-hoc (not usual) when a usual list exists.
        pick_pool = adhoc_owned if has_usual else owned
        # Today's pick is pinned once ticked (while it is still on the shelf), so a later
        # add or remove cannot swap a completed pick out of view.
        if pinned_kit_item_ids:
            for name in owned:
                hit = pick_kit_for_moment(
                    moment=moment,
                    when=when,
                    owned_names=[name],
                    inventory_notes=inventory_notes,
                    energy_label=energy_label,
                    preferred_space=preferred_space,
                    focus_centers=focus,
                    day_key=day_key,
                )
                if hit and _kit_item_id(hit) in pinned_kit_item_ids:
                    kit_item = hit
                    break
        if pick_pool and kit_item is None:
            kit_item = pick_kit_for_moment(
                moment=moment,
                when=when,
                owned_names=pick_pool,
                inventory_notes=inventory_notes,
                energy_label=energy_label,
                preferred_space=preferred_space,
                focus_centers=focus,
                day_key=day_key,
                avoid_supplement_ids=avoid_supplement_ids,
            )
        # The legal pool is smaller than the window, or every legal item was already
        # served: the least-recent legal item. One-item kits may legally repeat.
        if kit_item is None and pick_pool and avoid_supplement_ids:
            kit_item = _least_recent_legal_kit(
                moment=moment,
                when=when,
                owned_names=pick_pool,
                inventory_notes=inventory_notes,
                energy_label=energy_label,
                preferred_space=preferred_space,
                focus_centers=focus,
                day_key=day_key,
                history=history,
            )
        if kit_item is None and has_usual:
            # Do not re-pitch a usual-only cupboard as today's pick.
            kit_usual_applies = True
        elif kit_item is None and not has_usual:
            # Inventory-only path unchanged: try full owned pool (already did).
            pass
        if kit_item and kit_item.get("when") in ("morning", "midday", "evening"):
            when = kit_item["when"]  # type: ignore[assignment]

    placeholder = not show_live_kit or kit_item is None
    usual_delta = None
    if show_live_kit and has_usual:
        usual_delta = _build_usual_delta(
            natal=natal,
            energy_label=energy_label,
            usual_owned=usual_owned or [n for n in owned if _name_in_usual(n, usual_norm)],
            usual_when_by_name=usual_when_by_name,
            moment_when=when,
        )

    return {
        "moment": moment,
        "moment_primary": primary,
        "moment_noun": noun,
        "when": when,
        "move_text": move_text,
        "move_key": move_key,
        "move_item_id": f"today-move:{moment}",
        "kit_placeholder": placeholder,
        "kit_usual_applies": bool(kit_usual_applies),
        "usual_delta": usual_delta,
        "kit_item": None
        if placeholder or kit_item is None
        else {
            "name": kit_item["name"],
            "dose": kit_item.get("dose") or "",
            "kit_supplement_id": kit_item.get("kit_supplement_id") or "",
            "item_id": _kit_item_id(kit_item),
            "why": kit_item.get("why") or "",
            "when": kit_item["when"]
            if kit_item.get("when") in ("morning", "midday", "evening")
            else None,
        },
    }


def attach_prescription(
    indication: dict[str, Any],
    *,
    natal: dict[str, Any] | None,
    transit: dict[str, Any] | None,
    overlay: dict[str, Any] | None,
    day_key: str,
    owned_names: list[str] | None = None,
    inventory_notes: dict[str, str] | None = None,
    biohacking_unlocked: bool = False,
    history: list[dict[str, Any]] | None = None,
    avoid_supplement_ids: set[str] | None = None,
    usual_names: list[str] | None = None,
    usual_when_by_name: dict[str, str] | None = None,
    replace_main_action: bool = True,
    user_key: str | None = None,
    chart_key: str | None = None,
    avoid_move_texts: list[str] | None = None,
    avoid_move_texts_today: list[str] | None = None,
    sky_changed: bool | None = None,
    pinned_kit_item_ids: set[str] | None = None,
    fact_history: list[dict[str, Any]] | None = None,
    login_count: int | None = None,
) -> dict[str, Any]:
    """Merge prescription into an indication payload. Mutates a shallow copy."""
    out = dict(indication)
    changed = sky_changed_from_payload(out) if sky_changed is None else sky_changed
    rx = build_prescription(
        natal=natal,
        transit=transit,
        overlay=overlay,
        energy_level=int(out.get("energy_level") or 3),
        energy_label=str(out.get("energy_label") or "Steady"),
        preferred_space=str(out.get("preferred_space") or "focus"),
        day_key=day_key,
        owned_names=owned_names,
        inventory_notes=inventory_notes,
        biohacking_unlocked=biohacking_unlocked,
        history=history,
        avoid_supplement_ids=avoid_supplement_ids,
        usual_names=usual_names,
        usual_when_by_name=usual_when_by_name,
        user_key=user_key,
        chart_key=chart_key,
        avoid_move_texts=avoid_move_texts,
        avoid_move_texts_today=avoid_move_texts_today,
        sky_changed=changed,
        concrete_action=(
            (str(out.get("main_action_micro") or ""), str(out.get("main_action_micro_key") or ""))
            if out.get("main_action_micro")
            else None
        ),
        pinned_kit_item_ids=pinned_kit_item_ids,
    )
    from .hd_fact import select_hd_fact

    fact = select_hd_fact(
        day_key=day_key,
        vs_yesterday=out.get("vs_yesterday"),
        daily_signal=out.get("daily_signal"),
        history=fact_history if fact_history is not None else history,
        user_key=user_key,
        login_count=login_count,
        natal=natal,
    )
    out["hd_fact_key"] = fact["key"]
    if replace_main_action and rx.get("move_text"):
        out["main_action_text"] = rx["move_text"]
        if rx.get("move_key"):
            out["main_action_key"] = rx["move_key"]
            out["main_action_params"] = {}
    out["moment"] = rx["moment"]
    out["moment_noun"] = rx["moment_noun"]
    out["when_slot"] = rx["when"]
    out["move_item_id"] = rx["move_item_id"]
    out["kit_placeholder"] = rx["kit_placeholder"]
    out["kit_item"] = rx["kit_item"]
    out["kit_usual_applies"] = bool(rx.get("kit_usual_applies"))
    out["usual_delta"] = rx.get("usual_delta")
    return out
