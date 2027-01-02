"""Spectrum cards for Path B. Copy is served so it can change without an app release."""

from __future__ import annotations

CARDS = {
    "en": [
        {
            "axis": "ei",
            "scenario": "After a full day with people, what helps you recover?",
            "left": "Time with people",
            "right": "Time on my own",
        },
        {
            "axis": "sn",
            "scenario": "When you hear a new idea, what do you look at first?",
            "left": "The facts and details",
            "right": "The possibilities",
        },
        {
            "axis": "tf",
            "scenario": "When you weigh a choice, what do you trust first?",
            "left": "Logic and fairness",
            "right": "People and values",
        },
        {
            "axis": "jp",
            "scenario": "When something is coming up this week, how do you like it planned?",
            "left": "Settled early",
            "right": "Open until needed",
        },
    ],
    "nl": [
        {
            "axis": "ei",
            "scenario": "Wat helpt je bijkomen na een volle dag met mensen?",
            "left": "Tijd met mensen",
            "right": "Tijd in mijn eentje",
        },
        {
            "axis": "sn",
            "scenario": "Als je een nieuw idee hoort, waar kijk je dan eerst naar?",
            "left": "De feiten en details",
            "right": "De mogelijkheden",
        },
        {
            "axis": "tf",
            "scenario": "Als je een keuze afweegt, waar vertrouw je dan eerst op?",
            "left": "Logica en eerlijkheid",
            "right": "Mensen en waarden",
        },
        {
            "axis": "jp",
            "scenario": "Als er deze week iets aankomt, hoe heb je het dan graag gepland?",
            "left": "Vroeg vastgelegd",
            "right": "Open tot het nodig is",
        },
    ],
    "es": [
        {
            "axis": "ei",
            "scenario": "Después de un día entero con gente, ¿qué te ayuda a recuperar energía?",
            "left": "Tiempo con gente",
            "right": "Tiempo a solas",
        },
        {
            "axis": "sn",
            "scenario": "Cuando escuchas una idea nueva, ¿en qué te fijas primero?",
            "left": "Los hechos y detalles",
            "right": "Las posibilidades",
        },
        {
            "axis": "tf",
            "scenario": "Al evaluar una decisión, ¿en qué confías primero?",
            "left": "Lógica y justicia",
            "right": "Personas y valores",
        },
        {
            "axis": "jp",
            "scenario": "Cuando tienes un compromiso esta semana, ¿cómo prefieres planificarlo?",
            "left": "Definido desde antes",
            "right": "Abierto hasta el momento",
        },
    ],
}

SCALE_LABELS = {
    "en": [
        "Strongly: {pole}",
        "Leans: {pole}",
        "Middle: no leaning",
        "Leans: {pole}",
        "Strongly: {pole}",
    ],
    "nl": [
        "Sterk: {pole}",
        "Neigt naar: {pole}",
        "Midden: geen voorkeur",
        "Neigt naar: {pole}",
        "Sterk: {pole}",
    ],
    "es": [
        "Muy cerca de: {pole}",
        "Más cerca de: {pole}",
        "Punto medio: sin preferencia",
        "Más cerca de: {pole}",
        "Muy cerca de: {pole}",
    ],
}


def spectrum_payload(locale: str) -> dict:
    lang = locale if locale in CARDS else "en"
    cards = []
    for card in CARDS[lang]:
        labels = []
        for index, template in enumerate(SCALE_LABELS[lang]):
            pole = card["left"] if index < 2 else card["right"]
            labels.append(template.format(pole=pole) if "{pole}" in template else template)
        cards.append({**card, "scale_labels": labels})
    return {"locale": lang, "cards": cards}
