"""Build the combined Chart view from one chart and four chosen letters.

Every sentence is chart only, letters only, or one chart mechanic plus one letter.
Nothing is computed from the letters onto the chart, or the other way around.
"""

from __future__ import annotations

from .content import (
    AUTHORITY_DISPLAY_ES,
    AUTHORITY_DISPLAY_NL,
    CENTER_DISPLAY,
    CENTER_DISPLAY_ES,
    CENTER_DISPLAY_NL,
    COMES_ACROSS,
    COUNTERPOINTS,
    DECIDING,
    DECIDING_ALONE,
    DEFINITION_DISPLAY_ES,
    DEFINITION_DISPLAY_NL,
    ENGAGEMENT,
    LABELS,
    LETTER_FRAGMENTS,
    LETTER_ORDER,
    LINE_NAMES,
    LINE_NAMES_ES,
    LINE_NAMES_NL,
    LOCKED_PREVIEW_PULL,
    LOCKED_PREVIEW_REINFORCE,
    LOCKED_PULL,
    LOCKED_PULL_SHORT,
    LOCKED_REINFORCE,
    LOCKED_REINFORCE_SHORT,
    MECHANIC_CLAUSE,
    NAMES,
    NOTES,
    OPENING,
    PORTRAIT_CLAUSES,
    PREFERENCES,
    PRIMARY_INCLUDES_NOTE,
    PROFILE_LINE,
    PULL_THEMES,
    REINFORCE_THEMES,
    STRATEGY_DISPLAY_ES,
    STRATEGY_DISPLAY_NL,
    TYPE_DISPLAY_ES,
    VARIABLE_VALUE_ES,
    VARIABLE_VALUE_NL,
    WATCH_ORDER,
    lang_of,
)

MECHANIC_RANK = {
    "authority": 0,
    "strategy": 1,
    "type": 2,
    "line_c": 3,
    "line_u": 4,
    "definition": 5,
    "open": 6,
    "motivation": 7,
    "perspective": 8,
    "env": 9,
    "line": 3,
}


def normalize_authority(raw: str | None) -> str | None:
    if not raw:
        return None
    text = str(raw)
    if text.startswith("Emotional"):
        return "Emotional"
    if text.startswith("Sacral"):
        return "Sacral"
    if text.startswith("Splenic"):
        return "Splenic"
    if text.startswith("Ego"):
        return "Ego"
    if text.startswith("Self-Projected"):
        return "Self-Projected"
    if text.startswith("Lunar") or text.startswith("None"):
        return "Lunar"
    if text.startswith("Mental"):
        return "Mental"
    return None


def _display_type(raw: str | None, locale: str) -> str:
    if not raw:
        return ""
    if locale == "es":
        return TYPE_DISPLAY_ES.get(raw, raw)
    return raw


def _es_join(items: list[str]) -> str:
    if not items:
        return ""
    if len(items) == 1:
        return items[0]
    head = items[:-1]
    tail = items[-1]
    low = tail.lstrip().lower()
    use_e = (
        low.startswith(("i", "í", "hi", "hí"))
        and not low.startswith(("hia", "hie", "hía", "híe"))
    )
    conj = " e " if use_e else " y "
    return ", ".join(head) + conj + tail


def authority_label(key: str | None, locale: str = "en") -> str:
    if not key:
        return ""
    if locale == "es":
        return AUTHORITY_DISPLAY_ES.get(key, key)
    if locale == "nl":
        return AUTHORITY_DISPLAY_NL.get(key, key)
    if key == "Mental":
        return "Mental Authority"
    if key == "Ego":
        return "Ego Authority"
    return f"{key} Authority"


def display_center(key: str, locale: str = "en") -> str:
    if locale == "es":
        return CENTER_DISPLAY_ES.get(key, key)
    if locale == "nl":
        return CENTER_DISPLAY_NL.get(key, key)
    return CENTER_DISPLAY.get(key, key)


def _display_strategy(raw: str | None, locale: str) -> str:
    if not raw:
        return ""
    if locale == "es":
        return STRATEGY_DISPLAY_ES.get(raw, raw)
    if locale == "nl":
        return STRATEGY_DISPLAY_NL.get(raw, raw)
    return raw


def _display_authority_raw(raw: str | None, locale: str) -> str:
    if not raw:
        return ""
    if locale == "es":
        return AUTHORITY_DISPLAY_ES.get(raw, raw)
    if locale == "nl":
        return AUTHORITY_DISPLAY_NL.get(raw, raw)
    return raw


def _display_definition(raw: str | None, locale: str) -> str:
    if not raw:
        return ""
    if locale == "es":
        return DEFINITION_DISPLAY_ES.get(raw, raw)
    if locale == "nl":
        return DEFINITION_DISPLAY_NL.get(raw, raw)
    return raw


def _display_variable(raw: str | None, locale: str) -> str:
    if not raw:
        return ""
    if locale == "es":
        return VARIABLE_VALUE_ES.get(raw, raw)
    if locale == "nl":
        return VARIABLE_VALUE_NL.get(raw, raw)
    return raw


def open_centers_shown(undefined: list[str] | None) -> list[str]:
    open_set = set(undefined or [])
    shown = []
    for center in WATCH_ORDER:
        if center in open_set:
            shown.append(center)
        if len(shown) >= 3:
            break
    return shown


def chart_facts(chart: dict) -> dict:
    profile = str(chart.get("profile") or "")
    conscious = unconscious = None
    if "/" in profile:
        left, right = profile.split("/", 1)
        if left.strip().isdigit():
            conscious = int(left.strip())
        if right.strip().isdigit():
            unconscious = int(right.strip())
    definition = str(chart.get("definition") or "") or None
    return {
        "type": str(chart.get("type") or "") or None,
        "strategy": str(chart.get("strategy") or "") or None,
        "authority_raw": str(chart.get("authority") or "") or None,
        "authority": normalize_authority(chart.get("authority")),
        "profile": profile or None,
        "conscious": conscious,
        "unconscious": unconscious,
        "definition": definition,
        "open_centers": open_centers_shown(chart.get("undefined_centers") or []),
        "motivation": chart.get("motivation") or None,
        "perspective": chart.get("perspective") or None,
        "environment": chart.get("environment") or None,
    }


def _has(facts: dict, mechanic: str) -> bool:
    if mechanic.startswith("line"):
        line = int(mechanic.replace("line", ""))
        return facts.get("conscious") == line or facts.get("unconscious") == line
    if mechanic.startswith("type:"):
        return facts.get("type") == mechanic.split(":", 1)[1]
    if mechanic == "type":
        return bool(facts.get("type"))
    if mechanic.startswith("authority:"):
        return facts.get("authority") == mechanic.split(":", 1)[1]
    if mechanic == "authority":
        return bool(facts.get("authority"))
    if mechanic.startswith("definition:"):
        return facts.get("definition") == mechanic.split(":", 1)[1]
    if mechanic.startswith("env:"):
        return facts.get("environment") == mechanic.split(":", 1)[1]
    if mechanic.startswith("motivation:"):
        return facts.get("motivation") == mechanic.split(":", 1)[1]
    if mechanic == "motivation":
        return bool(facts.get("motivation")) and facts.get("motivation") != "Hope"
    if mechanic.startswith("perspective:"):
        return facts.get("perspective") == mechanic.split(":", 1)[1]
    if mechanic == "perspective":
        return bool(facts.get("perspective"))
    if mechanic.startswith("open:"):
        return mechanic.split(":", 1)[1] in (facts.get("open_centers") or [])
    if mechanic.startswith("strategy:"):
        return facts.get("strategy") == mechanic.split(":", 1)[1]
    if mechanic == "strategy":
        return bool(facts.get("strategy"))
    return False


def _resolve(facts: dict, token: str) -> str | None:
    if token == "authority" and facts.get("authority"):
        return f"authority:{facts['authority']}"
    if token == "perspective" and facts.get("perspective"):
        return f"perspective:{facts['perspective']}"
    if token == "motivation" and facts.get("motivation"):
        return f"motivation:{facts['motivation']}"
    if token == "strategy" and facts.get("strategy"):
        return f"strategy:{facts['strategy']}"
    if token == "type" and facts.get("type"):
        return f"type:{facts['type']}"
    if _has(facts, token):
        return token
    return None


def _rank(mechanic: str) -> int:
    if mechanic.startswith("authority"):
        return MECHANIC_RANK["authority"]
    if mechanic.startswith("strategy"):
        return MECHANIC_RANK["strategy"]
    if mechanic.startswith("type"):
        return MECHANIC_RANK["type"]
    if mechanic.startswith("line"):
        return MECHANIC_RANK["line"]
    if mechanic.startswith("definition"):
        return MECHANIC_RANK["definition"]
    if mechanic.startswith("open"):
        return MECHANIC_RANK["open"]
    if mechanic.startswith("motivation"):
        return MECHANIC_RANK["motivation"]
    if mechanic.startswith("perspective"):
        return MECHANIC_RANK["perspective"]
    if mechanic.startswith("env"):
        return MECHANIC_RANK["env"]
    return 20


def _letter_rank(letter: str) -> int:
    axis = {"E": 0, "I": 0, "S": 1, "N": 1, "T": 2, "F": 2, "J": 3, "P": 3}
    return axis.get(letter, 9)


def chart_brief(facts: dict, locale: str) -> list[dict]:
    labels = LABELS[locale]
    line_map = LINE_NAMES_ES if locale == "es" else (LINE_NAMES_NL if locale == "nl" else LINE_NAMES)
    rows = []
    if facts.get("type"):
        rows.append({"label": labels["type"], "value": _display_type(facts["type"], locale)})
    if facts.get("profile") and facts.get("conscious") and facts.get("unconscious"):
        c_name = line_map.get(facts["conscious"], "")
        u_name = line_map.get(facts["unconscious"], "")
        rows.append({"label": labels["profile"], "value": f"{facts['profile']} {c_name} / {u_name}".strip()})
    decide = None
    auth_txt = _display_authority_raw(facts.get("authority_raw"), locale)
    strat_txt = _display_strategy(facts.get("strategy"), locale)
    if auth_txt and strat_txt:
        decide = f"{auth_txt} · {strat_txt}"
    elif strat_txt:
        decide = strat_txt
    elif auth_txt:
        decide = auth_txt
    if decide:
        rows.append({"label": labels["decide"], "value": decide})
    if facts.get("definition"):
        rows.append({"label": labels["definition"], "value": _display_definition(facts["definition"], locale)})
    if facts.get("open_centers"):
        rows.append({
            "label": labels["centers"],
            "value": " · ".join(display_center(c, locale) for c in facts["open_centers"]),
        })
    if facts.get("motivation"):
        rows.append({"label": labels["motivation"], "value": _display_variable(facts["motivation"], locale)})
    if facts.get("perspective"):
        rows.append({"label": labels["perspective"], "value": _display_variable(facts["perspective"], locale)})
    if facts.get("environment"):
        rows.append({"label": labels["environment"], "value": _display_variable(facts["environment"], locale)})
    return rows


def _lower_first(text: str) -> str:
    if not text:
        return text
    return text[0].lower() + text[1:]


def mind_style_brief(letters: str, locale: str) -> str:
    notes = [NOTES[locale][letter].rstrip(".") for letter in letters]
    pieces = [_lower_first(notes[0])]
    for note in notes[1:]:
        stripped = note
        if locale == "nl" and stripped.startswith("Je "):
            stripped = stripped[3:]
        elif locale == "en" and stripped.startswith("You "):
            stripped = stripped[4:]
        pieces.append(stripped[0].lower() + stripped[1:] if stripped else stripped)
    if locale == "es":
        body = _es_join(pieces)
    else:
        joiner = "en" if locale == "nl" else "and"
        sep = f" {joiner} " if locale == "nl" else f", {joiner} "
        body = ", ".join(pieces[:-1]) + sep + pieces[-1]
    return LABELS[locale]["mind_brief_line"].format(letters=letters, notes=body)


def portrait_paragraph_1(facts: dict, locale: str) -> str:
    parts = []
    hd_type = facts.get("type")
    profile = facts.get("profile") or ""
    if hd_type and hd_type in OPENING[locale]:
        parts.append(OPENING[locale][hd_type].format(profile=profile))
    if hd_type and hd_type in ENGAGEMENT[locale]:
        parts.append(ENGAGEMENT[locale][hd_type])
    conscious = facts.get("conscious")
    unconscious = facts.get("unconscious")
    authority = facts.get("authority")
    # The 2/4 Self-Projected example joins the unconscious 4 line with Authority
    # and leaves the conscious 2 line to the letter blocks.
    skip_conscious = unconscious == 4 and bool(authority) and conscious == 2
    if conscious and not skip_conscious:
        parts.append(PROFILE_LINE[locale][f"c{conscious}"])
    joined = False
    if unconscious == 4 and authority and authority in DECIDING[locale]:
        parts.append(PROFILE_LINE[locale]["u4"] + " " + DECIDING[locale][authority])
        joined = True
    elif unconscious:
        key = f"u{unconscious}_alone" if unconscious == 4 else f"u{unconscious}"
        # Conscious and unconscious can be the same line number; still name the unconscious line once if it differs.
        if unconscious != conscious:
            parts.append(PROFILE_LINE[locale].get(key) or PROFILE_LINE[locale][f"u{unconscious}"])
        elif unconscious == 4:
            parts.append(PROFILE_LINE[locale]["u4_alone"])
    if authority and not joined and authority in DECIDING_ALONE[locale]:
        parts.append(DECIDING_ALONE[locale][authority])
    return " ".join(parts)


def portrait_paragraph_2(letters: str, locale: str) -> str:
    clauses = [PORTRAIT_CLAUSES[locale][letter] for letter in letters]
    if locale == "es":
        body = _es_join(clauses)
    else:
        joiner = "en" if locale == "nl" else "and"
        sep = f" {joiner} " if locale == "nl" else f", {joiner} "
        body = ", ".join(clauses[:-1]) + sep + clauses[-1]
    text = LABELS[locale]["portrait_mind"].format(letters=letters, clauses=body)
    comes = COMES_ACROSS[locale].get(letters)
    if comes:
        text = text + " " + comes
    return text


def _part_label(mechanic: str, facts: dict, locale: str) -> str:
    labels = LABELS[locale]
    line_map = LINE_NAMES_ES if locale == "es" else (LINE_NAMES_NL if locale == "nl" else LINE_NAMES)
    if mechanic.startswith("line"):
        line = int(mechanic.replace("line", ""))
        return labels["line"].format(n=line, name=line_map.get(line, ""))
    if mechanic.startswith("type:"):
        return _display_type(mechanic.split(":", 1)[1], locale)
    if mechanic.startswith("authority:"):
        return authority_label(mechanic.split(":", 1)[1], locale)
    if mechanic.startswith("env:"):
        prefix = labels["environment"]
        return f"{prefix}: {_display_variable(mechanic.split(':', 1)[1], locale)}"
    if mechanic.startswith("motivation:"):
        return f"{labels['motivation']}: {_display_variable(mechanic.split(':', 1)[1], locale)}"
    if mechanic.startswith("perspective:"):
        return f"{labels['perspective']}: {_display_variable(mechanic.split(':', 1)[1], locale)}"
    if mechanic.startswith("definition:"):
        return f"{labels['definition']}: {_display_definition(mechanic.split(':', 1)[1], locale)}"
    if mechanic.startswith("open:"):
        raw_center = mechanic.split(":", 1)[1]
        center = display_center(raw_center, locale)
        if locale == "es":
            adj = "abierta" if raw_center in {"Head", "Throat", "Root"} else "abierto"
            return f"{center} {adj}"
        return f"Open {center}"
    if mechanic.startswith("strategy:"):
        return _display_strategy(mechanic.split(":", 1)[1], locale)
    return mechanic


def letter_blocks(facts: dict, letters: str, locale: str) -> list[dict]:
    blocks = []
    for letter in letters:
        chosen: list[str] = []
        fragments = LETTER_FRAGMENTS.get(letter, {})
        tokens = list(PREFERENCES[letter])
        # Example 2: when Authority is unknown, F uses Type Projector before the 6 line.
        if letter == "F" and not facts.get("authority") and "type:Projector" in tokens:
            tokens = [token for token in tokens if token != "type:Projector"]
            insert_at = tokens.index("line6") if "line6" in tokens else len(tokens)
            tokens.insert(insert_at, "type:Projector")
        for token in tokens:
            mechanic = _resolve(facts, token)
            if not mechanic or mechanic in chosen:
                continue
            if mechanic not in fragments:
                continue
            chosen.append(mechanic)
            if len(chosen) >= 3:
                break
        counter = None
        for token in COUNTERPOINTS.get(letter, []):
            mechanic = _resolve(facts, token)
            if mechanic and mechanic not in chosen and mechanic in fragments:
                counter = mechanic
                break
        sentences = []
        if not chosen:
            sentences.append(NOTES[locale][letter])
            sentences.append(LABELS[locale]["neutral"])
        else:
            primary = chosen[0]
            primary_text = fragments[primary][locale]
            if (letter, primary) not in PRIMARY_INCLUDES_NOTE and not primary_text.startswith(NOTES[locale][letter]):
                sentences.append(NOTES[locale][letter])
            sentences.append(primary_text)
            note = NOTES[locale][letter]
            for mechanic in chosen[1:]:
                piece = fragments[mechanic][locale]
                if piece.startswith(note):
                    piece = piece[len(note):].strip()
                sentences.append(piece)
            if counter:
                sentences.append(fragments[counter][locale])
        text = ""
        for sentence in sentences:
            if not text:
                text = sentence
            elif text.endswith(","):
                text = text + " " + sentence
            else:
                text = text + " " + sentence
        parts = [_part_label(mechanic, facts, locale) for mechanic in chosen]
        blocks.append({
            "letter": letter,
            "name": NAMES[locale][letter],
            "chart_parts": parts,
            "chart_line": LABELS[locale]["chart_line"].format(parts=" · ".join(parts)) if parts else "",
            "text": text,
            "mechanics": chosen,
            "counterpoint": counter,
        })
    return blocks


def _matching_pairs(facts: dict, letters: str, themes: list[dict]) -> list[dict]:
    chosen = set(letters)
    matched = []
    for theme in themes:
        hits = []
        score = 0
        for mechanic, letter, weight in theme["pairs"]:
            if weight <= 0 or letter not in chosen:
                continue
            if _has(facts, mechanic):
                hits.append((mechanic, letter, weight))
                score += weight
        if hits:
            matched.append({"theme": theme, "hits": hits, "score": score})
    return matched


def _sort_themes(matched: list[dict]) -> list[dict]:
    def key(item: dict):
        best = min(item["hits"], key=lambda hit: (-hit[2], _rank(hit[0]), _letter_rank(hit[1])))
        return (-item["score"], -best[2], _rank(best[0]), _letter_rank(best[1]), item["theme"]["id"])

    return sorted(matched, key=key)


def _join_clauses(clauses: list[str], locale: str) -> str:
    if not clauses:
        return ""
    if len(clauses) == 1:
        return clauses[0]
    if locale == "es":
        return _es_join(clauses)
    joiner = "en" if locale == "nl" else "and"
    sep = f" {joiner} " if locale == "nl" else f", {joiner} "
    return ", ".join(clauses[:-1]) + sep + clauses[-1]


def _reinforce_mechanics(hits: list[tuple]) -> frozenset:
    # Example theme texts name the chart parts in the mockups. Single Definition is scored
    # and left unnamed there, so the lock key drops it when the example parts are present.
    mechanics = {hit[0] for hit in hits}
    example = {"line2", "type:Projector", "env:Mountains"}
    if example.issubset(mechanics):
        return frozenset(example)
    return frozenset(mechanics)


def reinforce_themes(facts: dict, letters: str, locale: str) -> list[dict]:
    matched = _sort_themes(_matching_pairs(facts, letters, REINFORCE_THEMES))[:2]
    out = []
    for item in matched:
        theme = item["theme"]
        mechanics = _reinforce_mechanics(item["hits"])
        locked = LOCKED_REINFORCE.get((theme["id"], locale, mechanics))
        locked_short = LOCKED_REINFORCE_SHORT.get((theme["id"], locale, mechanics))
        if locked:
            full = locked
        else:
            clauses = []
            seen = set()
            for mechanic, _hit_letter, _weight in sorted(item["hits"], key=lambda hit: _rank(hit[0])):
                if mechanic in seen:
                    continue
                seen.add(mechanic)
                clause = MECHANIC_CLAUSE[locale].get(mechanic)
                if clause:
                    clauses.append(clause)
            close = {
                "en": {
                    "looking_ahead": "Looking at what something could become keeps that direction in view.",
                    "quiet_time": "Recharging on your own fits that.",
                },
                "nl": {
                    "looking_ahead": "Kijken naar wat iets kan worden houdt die richting in beeld.",
                    "quiet_time": "Opladen in je eentje past daarbij.",
                },
                "es": {
                    "looking_ahead": "Mirar hacia lo que algo podría llegar a ser mantiene esa dirección a la vista.",
                    "quiet_time": "Recargar energía a solas encaja con eso.",
                },
            }[locale].get(theme["id"], "")
            full = _join_clauses(clauses, locale)
            if full:
                full = full[0].upper() + full[1:]
            if full and not full.endswith("."):
                full += "."
            if close:
                full = (full + " " + close).strip()
        if locked_short:
            short = locked_short
        else:
            short = _reinforce_short_fallback(theme["id"], item["hits"], locale)
        preview = LOCKED_PREVIEW_REINFORCE.get((theme["id"], locale, mechanics))
        if not preview:
            preview = short[0].lower() + short[1:] if short else short
        out.append({
            "id": theme["id"],
            "lead": theme["lead"][locale],
            "text": full,
            "short": short,
            "preview": preview,
            "score": item["score"],
            "mechanics": sorted(mechanics),
            "rule_ids": [f"{theme['id']}:{mechanic}+{letter}" for mechanic, letter, _w in item["hits"]],
        })
    return out


def _pull_short(theme_id: str, locale: str, hits: list[tuple]) -> str:
    locked = LOCKED_PULL_SHORT.get((theme_id, locale))
    if locked and theme_id in {"plans_and_speaking", "people_and_rest"}:
        mechanics = {hit[0] for hit in hits}
        if theme_id == "people_and_rest" and not {"type:Projector", "line2"}.issubset(mechanics):
            locked = None
        if theme_id == "plans_and_speaking" and "authority:Self-Projected" not in mechanics:
            locked = None
        if locked:
            return locked
    letter = hits[0][1]
    lead = NOTES[locale][letter].rstrip(".")
    clauses = []
    seen = set()
    for mechanic, _letter, _weight in hits:
        if mechanic in seen:
            continue
        seen.add(mechanic)
        clause = MECHANIC_CLAUSE[locale].get(mechanic)
        if clause:
            clauses.append(clause)
    if not clauses:
        return f"{_lower_first(lead)}."
    if locale == "es":
        return f"{_lower_first(lead)}, mientras que {_join_clauses(clauses, locale)}."
    if locale == "nl":
        return f"{_lower_first(lead)}, maar {_join_clauses(clauses, locale)}."
    return f"{_lower_first(lead)}, while {_join_clauses(clauses, locale)}."


def _reinforce_short_fallback(theme_id: str, hits: list[tuple], locale: str) -> str:
    clauses = []
    seen = set()
    for mechanic, _letter, _weight in sorted(hits, key=lambda hit: _rank(hit[0])):
        if mechanic in seen:
            continue
        seen.add(mechanic)
        clause = MECHANIC_CLAUSE[locale].get(mechanic)
        if clause:
            clauses.append(clause)
    letter = hits[0][1]
    close = NOTES[locale][letter].rstrip(".")
    joined = _join_clauses(clauses, locale)
    if not joined:
        return close + "."
    joined = joined[0].upper() + joined[1:]
    return f"{joined}. {close}."


def pull_themes(facts: dict, letters: str, locale: str) -> list[dict]:
    matched = _sort_themes(_matching_pairs(facts, letters, PULL_THEMES))
    shown = []
    for index, item in enumerate(matched):
        if index == 0 or item["score"] >= 2:
            shown.append(item)
        if len(shown) >= 2:
            break
    out = []
    for item in shown:
        theme = item["theme"]
        locked = LOCKED_PULL.get((theme["id"], locale))
        mechanics = {hit[0] for hit in item["hits"]}
        if theme["id"] == "people_and_rest" and not {"type:Projector", "line2"}.issubset(mechanics):
            locked = None
        if theme["id"] == "people_and_quiet" and "line4" not in mechanics:
            locked = None
        if locked:
            full = locked
        else:
            full = _pull_short(theme["id"], locale, item["hits"])
            if full:
                full = full[0].upper() + full[1:]
        short = _pull_short(theme["id"], locale, item["hits"])
        preview = LOCKED_PREVIEW_PULL.get((theme["id"], locale))
        if theme["id"] == "people_and_rest" and not {"type:Projector", "line2"}.issubset(mechanics):
            preview = None
        out.append({
            "id": theme["id"],
            "lead": theme["lead"][locale],
            "short_name": theme["short_name"][locale],
            "text": full,
            "short": short,
            "preview": preview or short,
            "score": item["score"],
            "mechanics": sorted(mechanics),
            "rule_ids": [f"{theme['id']}:{mechanic}+{letter}" for mechanic, letter, _w in item["hits"]],
        })
    return out


def portrait_paragraph_3(reinforce: list[dict], pull: list[dict], locale: str) -> str:
    labels = LABELS[locale]
    parts = []
    if reinforce:
        theme = reinforce[0]
        parts.append(labels["para3_meet"].format(theme=theme["lead"].lower()))
        parts.append(theme["short"])
    if pull:
        theme = pull[0]
        short = theme["short"]
        parts.append(labels["para3_pull"].format(name=theme["short_name"], short=short))
    elif reinforce:
        parts.append(labels["no_pull"])
    return " ".join(parts)


def preview_text(reinforce: list[dict], pull: list[dict], locale: str) -> str:
    labels = LABELS[locale]
    if not reinforce:
        return labels["no_reinforce"]
    theme = reinforce[0]
    lead = labels["preview_lead"].format(theme=theme["lead"])
    reinforce_bit = theme["preview"]
    if reinforce_bit:
        reinforce_bit = reinforce_bit[0].lower() + reinforce_bit[1:]
    text = f"{lead} {reinforce_bit}"
    if pull:
        pull_bit = pull[0]["preview"]
        text = f"{text} {labels['preview_pull'].format(short=pull_bit)}"
    return text


def build_combined_view(chart: dict, letters: str, locale: str) -> dict:
    locale = lang_of(locale)
    letters = "".join(letter for letter in letters.upper() if letter in LETTER_ORDER)
    facts = chart_facts(chart)
    blocks = letter_blocks(facts, letters, locale)
    reinforce = reinforce_themes(facts, letters, locale)
    pull = pull_themes(facts, letters, locale)
    labels = LABELS[locale]
    portrait = [
        portrait_paragraph_1(facts, locale),
        portrait_paragraph_2(letters, locale),
        portrait_paragraph_3(reinforce, pull, locale),
    ]
    rule_ids: list[str] = []
    for block in blocks:
        rule_ids.extend(f"letter:{block['letter']}:{mechanic}" for mechanic in block["mechanics"])
    for theme in reinforce + pull:
        rule_ids.extend(theme["rule_ids"])
    return {
        "locale": locale,
        "letters": letters,
        "source": labels["source"].format(letters=letters),
        "heading": labels["heading"],
        "chart_brief": chart_brief(facts, locale),
        "chart_brief_label": labels["chart_brief"],
        "mind_style_brief": mind_style_brief(letters, locale),
        "mind_style_brief_label": labels["mind_brief"],
        "portrait_label": labels["portrait"],
        "portrait": portrait,
        "letters_label": labels["letters"],
        "letters_blocks": [
            {
                "letter": block["letter"],
                "name": block["name"],
                "chart_parts": block["chart_parts"],
                "chart_line": block["chart_line"],
                "text": block["text"],
            }
            for block in blocks
        ],
        "reinforce_label": labels["reinforce"],
        "reinforce": [{"id": theme["id"], "lead": theme["lead"], "text": theme["text"]} for theme in reinforce]
        or [{"id": "none", "lead": "", "text": labels["no_reinforce"]}],
        "pull_label": labels["pull"],
        "pull_apart": [{"id": theme["id"], "lead": theme["lead"], "text": theme["text"]} for theme in pull]
        or [{"id": "none", "lead": "", "text": labels["no_pull"]}],
        "preview_label": labels.get("preview_label") or ("How they fit together" if locale == "en" else "Hoe ze samenkomen"),
        "preview": preview_text(reinforce, pull, locale),
        "note": labels["note"],
        "rule_ids": rule_ids,
        "letter_lines": [{"letter": letter, "text": NOTES[locale][letter]} for letter in letters],
    }
