"""Combined view fragments, English and Dutch.

Strings that appear in the v4 proposal examples are kept as written, including the
6/2 ENFP copy fix "points the same way" / "wijst dezelfde kant op". Other fragments
follow that voice. The review list of newly written strings is written_strings.json.
"""

from __future__ import annotations

from typing import Any

LINE_NAMES = {
    1: "Investigator",
    2: "Hermit",
    3: "Martyr",
    4: "Opportunist",
    5: "Heretic",
    6: "Role Model",
}

CENTER_DISPLAY = {
    "Solar_Plexus": "Solar Plexus",
    "Heart": "Ego / Heart",
    "G": "G / Identity",
}

LINE_NAMES_NL = {
    1: "Onderzoeker",
    2: "Kluizenaar",
    3: "Martelaar",
    4: "Opportunist",
    5: "Ketter",
    6: "Rolmodel",
}

CENTER_DISPLAY_NL = {
    "Head": "Hoofd",
    "Ajna": "Ajna",
    "Throat": "Keel",
    "G": "G-centrum",
    "Heart": "Hart",
    "Solar_Plexus": "Solar Plexus",
    "Sacral": "Sacraal",
    "Spleen": "Milt",
    "Root": "Wortel",
}

STRATEGY_DISPLAY_NL = {
    "Wait for the Invitation": "Wachten op de uitnodiging",
    "Wait for Invitation": "Wachten op de uitnodiging",
    "To Respond": "Wachten om te reageren",
    "Respond": "Wachten om te reageren",
    "Respond, then inform": "Reageren en informeren",
    "To Respond (then inform)": "Reageren en informeren",
    "To Inform": "Informeren",
    "Inform": "Informeren",
    "Wait a Lunar Cycle": "Wachten op een maancyclus",
}

AUTHORITY_DISPLAY_NL = {
    "Emotional": "Emotionele autoriteit (Solar Plexus)",
    "Emotional Authority": "Emotionele autoriteit (Solar Plexus)",
    "Emotional (Solar Plexus)": "Emotionele autoriteit (Solar Plexus)",
    "Sacral": "Sacrale autoriteit",
    "Sacral Authority": "Sacrale autoriteit",
    "Splenic": "Milt-autoriteit",
    "Splenic Authority": "Milt-autoriteit",
    "Ego": "Ego-autoriteit (Hart)",
    "Ego Authority": "Ego-autoriteit (Hart)",
    "Ego / Heart": "Ego-autoriteit (Hart)",
    "Self-Projected": "Zelf-geprojecteerde autoriteit",
    "Self-Projected Authority": "Zelf-geprojecteerde autoriteit",
    "Mental": "Mentale autoriteit (Omgeving)",
    "Mental Authority": "Mentale autoriteit (Omgeving)",
    "Environment": "Mentale autoriteit (Omgeving)",
    "Lunar": "Maan-autoriteit (Maancyclus)",
    "Lunar Authority": "Maan-autoriteit (Maancyclus)",
    "None (Lunar Cycle)": "Maan-autoriteit (Maancyclus)",
}

DEFINITION_DISPLAY_NL = {
    "Single": "Enkelvoudige definitie",
    "Single Definition": "Enkelvoudige definitie",
    "Split": "Gespleten definitie",
    "Split Definition": "Gespleten definitie",
    "Triple Split": "Drievoudig gespleten definitie",
    "Triple Split Definition": "Drievoudig gespleten definitie",
    "Quadruple Split": "Viervoudig gespleten definitie",
    "Quadruple Split Definition": "Viervoudig gespleten definitie",
    "None (Reflector)": "Geen definitie (Reflector)",
    "No Definition": "Geen definitie (Reflector)",
    "None": "Geen definitie (Reflector)",
}

VARIABLE_VALUE_NL = {
    "Appetite": "Eetlust",
    "Taste": "Smaak",
    "Thirst": "Dorst",
    "Touch": "Aanraking",
    "Sound": "Geluid",
    "Light": "Licht",
    "Caves": "Grotten",
    "Markets": "Markten",
    "Workshops": "Werkplaatsen",
    "Mountains": "Bergen",
    "Valleys": "Valleien",
    "Shores": "Kusten",
    "Personal": "Persoonlijk",
    "Possibility": "Mogelijkheid",
    "Power": "Kracht",
    "Wanting": "Verlangen",
    "Probability": "Waarschijnlijkheid",
    "Communion": "Verbinding",
    "Fear": "Angst",
    "Hope": "Hoop",
    "Desire": "Verlangen",
    "Need": "Behoefte",
    "Guilt": "Schuldgevoel",
    "Innocence": "Onschuld",
}


WATCH_ORDER = ["Root", "Solar_Plexus", "Head", "Ajna", "Sacral", "Heart", "G", "Throat", "Spleen"]

LETTER_ORDER = ["E", "I", "S", "N", "T", "F", "J", "P"]

# Preference lists from proposal 5.5 F. First present mechanic with a fragment is primary.
PREFERENCES = {
    "I": ["line2", "type:Projector", "type:Reflector", "env:Mountains", "env:Caves", "env:Valleys", "env:Shores", "env:Workshops", "env:Markets", "definition:Single", "authority", "line4", "line6"],
    "E": ["line4", "type:Generator", "type:Manifesting Generator", "line2", "type:Projector", "type:Reflector", "definition:Split"],
    "S": ["line1", "line3", "authority:Sacral", "authority:Splenic", "line5", "type:Generator", "open:Head"],
    "N": ["motivation:Hope", "line6", "perspective", "line1", "open:Head", "motivation"],
    "T": ["authority", "perspective", "definition:Single", "line1", "open:Solar_Plexus"],
    "F": ["authority", "line4", "perspective", "open:Solar_Plexus", "line6", "type:Projector"],
    "J": ["authority", "line1", "open:Root", "strategy", "line3", "line6"],
    "P": ["authority", "line3", "line2", "type", "line1", "open:Root", "line5", "line6"],
}

COUNTERPOINTS = {
    "I": ["line4"],
    "E": ["line2"],
    "J": ["authority:Self-Projected"],
    "P": ["line1"],
}


def _notes():
    return {
        "en": {
            "E": "You tend to recharge with people.",
            "I": "You tend to recharge on your own.",
            "S": "You start from what is real now.",
            "N": "You look at what something could become.",
            "T": "You weigh choices by logic and fairness.",
            "F": "You weigh choices by people and values.",
            "J": "You like a clear plan.",
            "P": "You like to keep options open.",
        },
        "nl": {
            "E": "Je laadt meestal op met mensen.",
            "I": "Je laadt meestal in je eentje op.",
            "S": "Je begint bij wat er nu is.",
            "N": "Je kijkt naar wat iets kan worden.",
            "T": "Je weegt keuzes af op logica en eerlijkheid.",
            "F": "Je weegt keuzes af op mensen en waarden.",
            "J": "Je houdt van een duidelijk plan.",
            "P": "Je houdt graag opties open.",
        },
    }


NOTES = _notes()

NAMES = {
    "en": {
        "E": "With people",
        "I": "On your own",
        "S": "What is real now",
        "N": "What something could become",
        "T": "Logic and fairness",
        "F": "People and values",
        "J": "A clear plan",
        "P": "Options open",
    },
    "nl": {
        "E": "Met mensen",
        "I": "In je eentje",
        "S": "Wat er nu is",
        "N": "Wat iets kan worden",
        "T": "Logica en eerlijkheid",
        "F": "Mensen en waarden",
        "J": "Een duidelijk plan",
        "P": "Opties open",
    },
}

PORTRAIT_CLAUSES = {
    "en": {
        "E": "with people",
        "I": "on your own",
        "S": "from what is real now",
        "N": "toward what something could become",
        "T": "by logic",
        "F": "by people and values",
        "J": "with a clear plan",
        "P": "with options open",
    },
    "nl": {
        "E": "met mensen",
        "I": "in je eentje",
        "S": "vanuit wat er nu is",
        "N": "gericht op wat iets kan worden",
        "T": "op basis van logica",
        "F": "op basis van mensen en waarden",
        "J": "met een duidelijk plan",
        "P": "met opties open",
    },
}

LABELS: dict[str, dict[str, Any]] = {
    "en": {
        "source": "Your chart + Mind style {letters}, chosen by you",
        "heading": "How your chart and Mind style fit together",
        "chart_brief": "Your chart, in brief",
        "mind_brief": "Your Mind style, in brief",
        "portrait": "Your portrait",
        "letters": "Each letter with your chart",
        "chart_line": "Your chart: {parts}",
        "reinforce": "Where they reinforce",
        "pull": "Where they pull apart",
        "no_reinforce": "Your chart and your Mind style describe different parts of you, and the letter blocks above show how they sit together.",
        "no_pull": "No clear pull stands out between your chart and your Mind style. The letter blocks above show how they sit together.",
        "note": "Your chart describes your energy. Your Mind style is how you describe the way you think. Each part above pairs one piece of your chart with one of your letters.",
        "preview_lead": "{theme} is where your chart and your Mind style sit closest:",
        "preview_pull": "They pull apart where {short}",
        "para3_meet": "The two meet most in {theme}.",
        "para3_pull": "They pull apart most around {name}: {short}",
        "mind_brief_line": "{letters}: {notes}.",
        "portrait_mind": "Your Mind style, {letters}, adds how you like to think: {clauses}.",
        "neutral": "Your chart and this part of your Mind style sit side by side, each describing a different part of you.",
        "type": "Type",
        "profile": "Profile",
        "decide": "How you decide",
        "definition": "Definition",
        "centers": "Open centers",
        "motivation": "Motivation",
        "perspective": "Perspective",
        "environment": "Environment",
        "line": "{n} line: {name}",
        "line_nl": None,
    },
    "nl": {
        "source": "Je chart + Denkstijl {letters}, zelf gekozen",
        "heading": "Hoe je chart en je Denkstijl samenkomen",
        "chart_brief": "Je chart, in het kort",
        "mind_brief": "Je Denkstijl, in het kort",
        "portrait": "Jouw portret",
        "letters": "Elke letter naast je chart",
        "chart_line": "Je chart: {parts}",
        "reinforce": "Waar ze elkaar versterken",
        "pull": "Waar ze schuren",
        "no_reinforce": "Je chart en je Denkstijl beschrijven verschillende delen van jou, en de letterblokken hierboven laten zien hoe ze samenkomen.",
        "no_pull": "Er valt geen duidelijke spanning op tussen je chart en je Denkstijl. De letterblokken hierboven laten zien hoe ze samenkomen.",
        "note": "Je chart beschrijft je energie. Je Denkstijl is hoe je zelf beschrijft hoe je denkt. Elk deel hierboven zet één stuk van je chart naast één van je letters.",
        "preview_lead": "{theme} is waar je chart en je Denkstijl het dichtst bij elkaar komen:",
        "preview_pull": "Ze schuren waar {short}",
        "para3_meet": "De twee komen het meest samen in {theme}.",
        "para3_pull": "Ze schuren het meest rond {name}: {short}",
        "mind_brief_line": "{letters}: {notes}.",
        "portrait_mind": "Je Denkstijl, {letters}, voegt toe hoe je graag denkt: {clauses}.",
        "neutral": "Je chart en dit deel van je Denkstijl staan naast elkaar, en elk beschrijft een ander deel van jou.",
        "type": "Type",
        "profile": "Profiel",
        "decide": "Hoe je besluit",
        "definition": "Definitie",
        "centers": "Open centra",
        "motivation": "Motivatie",
        "perspective": "Perspectief",
        "environment": "Omgeving",
        "line": "{n}e lijn: {name}",
    },
}

OPENING = {
    "en": {
        "Projector": "You are a Projector with a {profile} Profile.",
        "Generator": "You are a Generator with a {profile} Profile.",
        "Manifesting Generator": "You are a Manifesting Generator with a {profile} Profile.",
        "Manifestor": "You are a Manifestor with a {profile} Profile.",
        "Reflector": "You are a Reflector with a {profile} Profile.",
    },
    "nl": {
        "Projector": "Je bent een Projector met een {profile} profiel.",
        "Generator": "Je bent een Generator met een {profile} profiel.",
        "Manifesting Generator": "Je bent een Manifesting Generator met een {profile} profiel.",
        "Manifestor": "Je bent een Manifestor met een {profile} profiel.",
        "Reflector": "Je bent een Reflector met een {profile} profiel.",
    },
}

ENGAGEMENT = {
    "en": {
        "Projector": "Your gifts tend to show when someone invites you, and you do your best thinking with some space around you.",
        "Generator": "Your energy builds when you respond to what life puts in front of you.",
        "Manifesting Generator": "Your energy builds when you respond, and then you move quickly and try more than one path.",
        "Manifestor": "You start things, and telling people before you act keeps the way clear.",
        "Reflector": "You reflect the people and places around you, and big choices get clearer over a lunar cycle.",
    },
    "nl": {
        "Projector": "Je gaven laten zich meestal zien als iemand je uitnodigt, en je denkt het best met wat ruimte om je heen.",
        "Generator": "Je energie bouwt op als je reageert op wat het leven je voorlegt.",
        "Manifesting Generator": "Je energie bouwt op als je reageert, en daarna schakel je snel en probeer je meer dan één weg.",
        "Manifestor": "Jij zet dingen in gang, en mensen vooraf informeren houdt de weg vrij.",
        "Reflector": "Je weerspiegelt de mensen en plekken om je heen, en grote keuzes worden helderder in de loop van een maancyclus.",
    },
}

# Conscious and unconscious profile lines. Line 4 unconscious is a joining clause in the examples.
PROFILE_LINE = {
    "en": {
        "c1": "Your 1 line likes a solid base before you trust the ground.",
        "c2": "Your 2 line needs time alone, and it does better when invited.",
        "c3": "Your 3 line learns by trying, and what happens next can revise the plan.",
        "c4": "Your 4 line finds doors through people you already know.",
        "c5": "Your 5 line is often asked for a practical fix.",
        "c6": "Your 6 line grows in chapters, trying things early, stepping back to look at them, and later living what it learned.",
        "u1": "Your 1 line likes a solid base before you trust the ground.",
        "u2": "Your 2 line needs time alone, and it does better when invited.",
        "u3": "Your 3 line learns by trying, and what happens next can revise the plan.",
        "u4": "Your 4 line finds doors through people you already know,",
        "u4_alone": "Your 4 line finds doors through people you already know.",
        "u5": "Your 5 line is often asked for a practical fix.",
        "u6": "Your 6 line grows in chapters, trying things early, stepping back to look at them, and later living what it learned.",
    },
    "nl": {
        "c1": "Je 1e lijn houdt van een stevige basis voordat je de grond vertrouwt.",
        "c2": "Je 2e lijn heeft tijd voor jezelf nodig, en het gaat beter als die wordt uitgenodigd.",
        "c3": "Je 3e lijn leert door te proberen, en wat daarna gebeurt kan het plan bijstellen.",
        "c4": "Je 4e lijn vindt deuren via mensen die je al kent.",
        "c5": "Je 5e lijn wordt vaak gevraagd om een praktische oplossing.",
        "c6": "Je 6e lijn groeit in hoofdstukken: vroeg dingen proberen, een stap terug doen om ernaar te kijken, en later leven wat die leerde.",
        "u1": "Je 1e lijn houdt van een stevige basis voordat je de grond vertrouwt.",
        "u2": "Je 2e lijn heeft tijd voor jezelf nodig, en het gaat beter als die wordt uitgenodigd.",
        "u3": "Je 3e lijn leert door te proberen, en wat daarna gebeurt kan het plan bijstellen.",
        "u4": "De deuren van je 4e lijn gaan open via mensen die je al kent,",
        "u4_alone": "De deuren van je 4e lijn gaan open via mensen die je al kent.",
        "u5": "Je 5e lijn wordt vaak gevraagd om een praktische oplossing.",
        "u6": "Je 6e lijn groeit in hoofdstukken: vroeg dingen proberen, een stap terug doen om ernaar te kijken, en later leven wat die leerde.",
    },
}

DECIDING = {
    "en": {
        "Self-Projected": "and with Self-Projected Authority your direction gets clear when you hear yourself say it out loud.",
        "Emotional": "and with Emotional Authority your clarity comes after your feelings have settled.",
        "Sacral": "and with Sacral Authority your gut gives a yes or no in the moment.",
        "Splenic": "and with Splenic Authority your first quiet sense is your guide.",
        "Ego": "and with Ego Authority you decide by what you can honestly promise.",
        "Lunar": "and with Lunar Authority big choices get clear over a month.",
        "Mental": "and with Mental Authority you find clarity by talking choices through with people you trust.",
    },
    "nl": {
        "Self-Projected": "en met Zelf-geprojecteerde autoriteit wordt je richting helder als je jezelf die hardop hoort uitspreken.",
        "Emotional": "en met Emotionele autoriteit komt je helderheid nadat je gevoel tot rust is gekomen.",
        "Sacral": "en met Sacrale autoriteit geeft je onderbuik een ja of nee in het moment.",
        "Splenic": "en met Milt-autoriteit is je eerste stille ingeving je gids.",
        "Ego": "en met Ego-autoriteit beslis je op basis van wat je eerlijk kunt beloven.",
        "Lunar": "en met Maan-autoriteit worden grote keuzes helder in de loop van een maand.",
        "Mental": "en met Mentale autoriteit vind je helderheid door keuzes te bespreken met mensen die je vertrouwt.",
    },
}

DECIDING_ALONE = {
    "en": {
        "Self-Projected": "With Self-Projected Authority your direction gets clear when you hear yourself say it out loud.",
        "Emotional": "With Emotional Authority your clarity comes after your feelings have settled.",
        "Sacral": "With Sacral Authority your gut gives a yes or no in the moment.",
        "Splenic": "With Splenic Authority your first quiet sense is your guide.",
        "Ego": "With Ego Authority you decide by what you can honestly promise.",
        "Lunar": "With Lunar Authority big choices get clear over a month.",
        "Mental": "With Mental Authority you find clarity by talking choices through with people you trust.",
    },
    "nl": {
        "Self-Projected": "Met Zelf-geprojecteerde autoriteit wordt je richting helder als je jezelf die hardop hoort uitspreken.",
        "Emotional": "Met Emotionele autoriteit komt je helderheid nadat je gevoel tot rust is gekomen.",
        "Sacral": "Met Sacrale autoriteit geeft je onderbuik een ja of nee in het moment.",
        "Splenic": "Met Milt-autoriteit is je eerste stille ingeving je gids.",
        "Ego": "Met Ego-autoriteit beslis je op basis van wat je eerlijk kunt beloven.",
        "Lunar": "Met Maan-autoriteit worden grote keuzes helder in de loop van een maand.",
        "Mental": "Met Mentale autoriteit vind je helderheid door keuzes te bespreken met mensen die je vertrouwt.",
    },
}

COMES_ACROSS = {
    "en": {
        "INTJ": "Put together, you come across as someone who sees where things could go, works it out carefully in quiet, and waits for the right moment and the right people before sharing it.",
        "INTP": "Put together, you come across as someone who thinks things through in quiet, follows an idea where it leads, and keeps room to revise.",
        "ENTJ": "Put together, you come across as someone who sees the longer path, weighs it by logic, and likes a clear plan others can follow.",
        "ENTP": "Put together, you come across as someone who brings ideas into the room, tests what could be, and likes options to stay open.",
        "INFJ": "Put together, you come across as someone who looks ahead with care for people, works it out in quiet, and shares it when the moment is right.",
        "INFP": "Put together, you come across as someone who holds to what matters, pictures what could be, and needs quiet before sharing it.",
        "ENFJ": "Put together, you come across as someone who gathers people around a direction, cares how they feel, and likes a clear next step.",
        "ENFP": "Put together, you come across as someone who brings energy to people, sees what could be, and cares how the people involved feel about it.",
        "ISTJ": "Put together, you come across as someone who starts from what is real, checks it carefully, and likes a plan that holds.",
        "ISFJ": "Put together, you come across as someone who notices what is needed now, cares for the people involved, and likes things settled with care.",
        "ESTJ": "Put together, you come across as someone who works from the facts, decides by what is fair, and likes a clear plan.",
        "ESFJ": "Put together, you come across as someone who stays close to people, notices what is needed now, and likes arrangements that care for everyone.",
        "ISTP": "Put together, you come across as someone who watches what is real, works it out alone, and keeps options open until the moment asks.",
        "ISFP": "Put together, you come across as someone who stays close to what is real, weighs it by what matters, and keeps room to choose.",
        "ESTP": "Put together, you come across as someone who meets what is happening now, thinks on their feet with people, and keeps options open.",
        "ESFP": "Put together, you come across as someone who brings warmth to the moment, notices what people need, and likes room to respond.",
    },
    "nl": {
        "INTJ": "Alles bij elkaar kom je over als iemand die ziet waar iets naartoe kan gaan, het in alle rust zorgvuldig uitwerkt en wacht op het juiste moment en de juiste mensen voordat je het deelt.",
        "INTP": "Alles bij elkaar kom je over als iemand die dingen in alle rust uitdenkt, een idee volgt waar het heen gaat en ruimte houdt om bij te stellen.",
        "ENTJ": "Alles bij elkaar kom je over als iemand die de langere weg ziet, die op logica weegt en een duidelijk plan wil dat anderen kunnen volgen.",
        "ENTP": "Alles bij elkaar kom je over als iemand die ideeën de ruimte in brengt, toetst wat kan en opties graag openhoudt.",
        "INFJ": "Alles bij elkaar kom je over als iemand die vooruitkijkt met zorg voor mensen, het in alle rust uitwerkt en het deelt als het moment goed is.",
        "INFP": "Alles bij elkaar kom je over als iemand die vasthoudt aan wat belangrijk is, zich voorstelt wat kan en rust nodig heeft voordat je het deelt.",
        "ENFJ": "Alles bij elkaar kom je over als iemand die mensen rond een richting verzamelt, let op hoe zij zich voelen en een duidelijke volgende stap wil.",
        "ENFP": "Alles bij elkaar kom je over als iemand die energie brengt bij mensen, ziet wat er mogelijk is en het belangrijk vindt hoe de betrokkenen zich erbij voelen.",
        "ISTJ": "Alles bij elkaar kom je over als iemand die begint bij wat echt is, het zorgvuldig nagaat en een plan wil dat standhoudt.",
        "ISFJ": "Alles bij elkaar kom je over als iemand die merkt wat er nu nodig is, zorgt voor de betrokkenen en dingen met zorg wil vastleggen.",
        "ESTJ": "Alles bij elkaar kom je over als iemand die vanuit de feiten werkt, beslist op wat eerlijk is en een duidelijk plan wil.",
        "ESFJ": "Alles bij elkaar kom je over als iemand die dicht bij mensen blijft, merkt wat er nu nodig is en afspraken wil die voor iedereen zorgen.",
        "ISTP": "Alles bij elkaar kom je over als iemand die kijkt naar wat echt is, het alleen uitwerkt en opties openhoudt tot het moment erom vraagt.",
        "ISFP": "Alles bij elkaar kom je over als iemand die dicht bij wat echt is blijft, het weegt op wat belangrijk is en ruimte houdt om te kiezen.",
        "ESTP": "Alles bij elkaar kom je over als iemand die ingaat op wat er nu gebeurt, met mensen snel schakelt en opties openhoudt.",
        "ESFP": "Alles bij elkaar kom je over als iemand die warmte brengt in het moment, merkt wat mensen nodig hebben en ruimte wil om te reageren.",
    },
}


def _frag(en: str, nl: str) -> dict:
    return {"en": en, "nl": nl}


# Letter block fragments keyed by letter and mechanic. Role is chosen by the engine.
# Primary fragments include the letter note as the first sentence, matching the examples.
LETTER_FRAGMENTS: dict[str, dict[str, dict]] = {
    "I": {
        "line2": _frag(
            "You tend to recharge on your own, and much of your chart values the same quiet. Your 2 line needs time alone,",
            "Je laadt meestal in je eentje op, en veel van je chart hecht aan dezelfde rust. Je 2e lijn heeft tijd voor jezelf nodig,",
        ),
        "type:Projector": _frag(
            "and as a Projector you do your best work where you are recognised and invited, so waiting for the right invitation leaves room for that quiet.",
            "en als Projector doe je je beste werk waar je wordt erkend en uitgenodigd, dus wachten op de juiste uitnodiging laat ruimte voor die rust.",
        ),
        "type:Reflector": _frag(
            "As a Reflector, time away from the room lets you feel what is yours, which sits well with recharging on your own.",
            "Als Reflector laat tijd weg uit de drukte je voelen wat van jou is, en dat past bij opladen in je eentje.",
        ),
        "env:Mountains": _frag(
            "Mountains, your Environment, adds height and distance from the crowd.",
            "Bergen, je omgeving, geeft je hoogte en afstand tot de menigte.",
        ),
        "env:Caves": _frag(
            "Caves, your Environment, adds a closed, quiet place away from the crowd.",
            "Grotten, je omgeving, geeft een afgesloten, rustige plek weg van de menigte.",
        ),
        "env:Valleys": _frag(
            "Valleys, your Environment, adds a sheltered place with some distance from the bustle.",
            "Valleien, je omgeving, geeft een beschutte plek met wat afstand tot de drukte.",
        ),
        "env:Shores": _frag(
            "Shores, your Environment, adds a place at the edge, with room to step back from the crowd.",
            "Kusten, je omgeving, geeft een plek aan de rand, met ruimte om een stap terug te doen van de menigte.",
        ),
        "env:Workshops": _frag(
            "Workshops, your Environment, is a place to work with focus, which can sit beside quiet time on your own.",
            "Werkplaatsen, je omgeving, is een plek om gericht te werken, en dat kan naast rustige tijd in je eentje staan.",
        ),
        "env:Markets": _frag(
            "Markets, your Environment, brings movement and people, so quiet time on your own is worth protecting around that.",
            "Markten, je omgeving, brengt beweging en mensen, dus rustige tijd in je eentje is het waard om daaromheen te beschermen.",
        ),
        "definition:Single": _frag(
            "With Single Definition, you can work things out in your own company, which fits recharging on your own.",
            "Met Enkelvoudige definitie kun je dingen in je eigen gezelschap uitwerken, en dat past bij opladen in je eentje.",
        ),
        "authority:Self-Projected": _frag(
            "With Self-Projected Authority, clarity comes from hearing yourself speak, so a short talk with someone you trust can sit alongside your quiet time.",
            "Met Zelf-geprojecteerde autoriteit komt helderheid als je jezelf hardop hoort praten, dus een kort gesprek met iemand die je vertrouwt kan naast je rustige tijd staan.",
        ),
        "authority:Emotional": _frag(
            "With Emotional Authority, your feelings settle over time, and quiet on your own can give that settling room.",
            "Met Emotionele autoriteit komt je gevoel met de tijd tot rust, en rust in je eentje kan die rust ruimte geven.",
        ),
        "authority:Sacral": _frag(
            "With Sacral Authority, your gut answers in the moment, and quiet on your own can make that answer easier to hear.",
            "Met Sacrale autoriteit reageert je onderbuik in het moment, en rust in je eentje kan die reactie makkelijker hoorbaar maken.",
        ),
        "authority:Splenic": _frag(
            "With Splenic Authority, your first quiet sense is quick, and time on your own can help you notice it.",
            "Met Milt-autoriteit is je eerste stille ingeving snel, en tijd in je eentje kan helpen om die op te merken.",
        ),
        "authority:Ego": _frag(
            "With Ego Authority, you decide by what you can honestly promise, and quiet on your own can help you hear that promise.",
            "Met Ego-autoriteit beslis je op wat je eerlijk kunt beloven, en rust in je eentje kan helpen om die belofte te horen.",
        ),
        "authority:Lunar": _frag(
            "With Lunar Authority, big choices get clear over a month, and quiet on your own gives that sampling room.",
            "Met Maan-autoriteit worden grote keuzes helder in de loop van een maand, en rust in je eentje geeft dat uitproberen ruimte.",
        ),
        "authority:Mental": _frag(
            "With Mental Authority, talking choices through with people you trust sits beside the quiet you need on your own.",
            "Met Mentale autoriteit staat keuzes bespreken met mensen die je vertrouwt naast de rust die je in je eentje nodig hebt.",
        ),
        "line4": _frag(
            "Your 4 line leans the other way a little, because its doors open through people you know, so time with them belongs in the picture too.",
            "Je 4e lijn gaat een beetje de andere kant op, omdat de deuren van die lijn opengaan via mensen die je kent, dus tijd met hen hoort er ook bij.",
        ),
        "line6": _frag(
            "Your 6 line grows in chapters, and quiet on your own can be part of the step back where a chapter settles.",
            "Je 6e lijn groeit in hoofdstukken, en rust in je eentje kan deel zijn van de stap terug waarin een hoofdstuk bezinkt.",
        ),
    },
    "E": {
        "line4": _frag(
            "You tend to recharge with people. Your 4 line finds doors through people you already know, so time with them can also be where your energy comes back.",
            "Je laadt meestal op met mensen. Je 4e lijn vindt deuren via mensen die je al kent, dus tijd met hen kan ook de plek zijn waar je energie terugkomt.",
        ),
        "type:Generator": _frag(
            "As a Generator, your energy builds when you respond, and time with people can be part of what you respond to.",
            "Als Generator bouwt je energie op als je reageert, en tijd met mensen kan deel zijn van waar je op reageert.",
        ),
        "type:Manifesting Generator": _frag(
            "As a Manifesting Generator, you move quickly once you respond, and time with people can sit inside that pace if you also leave room to recover.",
            "Als Manifesting Generator schakel je snel zodra je reageert, en tijd met mensen kan in dat tempo passen als je ook ruimte laat om bij te komen.",
        ),
        "line2": _frag(
            "You tend to recharge with people. Your 2 line needs unscheduled time alone, where its gifts settle, so time with people and time on your own both belong in your week.",
            "Je laadt meestal op met mensen. Je 2e lijn heeft ongeplande tijd voor jezelf nodig, waarin de gaven van die lijn bezinken, dus tijd met mensen en tijd voor jezelf horen allebei in je week.",
        ),
        "type:Projector": _frag(
            "As a Projector, your energy comes back through rest, so notice how much rest you need after a lively day with people.",
            "Als Projector komt je energie terug door rust, dus let erop hoeveel rust je nodig hebt na een levendige dag met mensen.",
        ),
        "type:Reflector": _frag(
            "As a Reflector, the room colours your mood, so notice how you feel after time away from it.",
            "Als Reflector kleurt de ruimte je stemming, dus let erop hoe je je voelt nadat je er even weg bent geweest.",
        ),
        "definition:Split": _frag(
            "With Split Definition, other people can help link what feels separate in you, which can sit beside recharging with people.",
            "Met Gespleten definitie kunnen andere mensen helpen verbinden wat in jou gescheiden voelt, en dat kan naast opladen met mensen staan.",
        ),
    },
    "S": {
        "line1": _frag(
            "You start from what is real now. Your 1 line likes a solid base, so checking one fact in front of you can make the next step feel steady.",
            "Je begint bij wat er nu is. Je 1e lijn houdt van een stevige basis, dus één feit voor je controleren kan de volgende stap stevig laten voelen.",
        ),
        "line3": _frag(
            "You start from what is real now. Your 3 line learns by trying, so a real try can show what actually works.",
            "Je begint bij wat er nu is. Je 3e lijn leert door te proberen, dus een echte poging kan laten zien wat echt werkt.",
        ),
        "authority:Sacral": _frag(
            "With Sacral Authority, your gut yes or no in the moment is part of what is real now.",
            "Met Sacrale autoriteit is je ja of nee uit je onderbuik, in het moment, deel van wat er nu is.",
        ),
        "authority:Splenic": _frag(
            "With Splenic Authority, your first quiet sense is one of the facts worth noticing.",
            "Met Milt-autoriteit is je eerste stille ingeving een van de feiten die het opmerken waard zijn.",
        ),
        "authority:Emotional": _frag(
            "With Emotional Authority, what is real now includes how your feelings settle over the day.",
            "Met Emotionele autoriteit hoort bij wat er nu is ook hoe je gevoel in de loop van de dag tot rust komt.",
        ),
        "authority:Self-Projected": _frag(
            "With Self-Projected Authority, hearing yourself speak can show what is real for you now.",
            "Met Zelf-geprojecteerde autoriteit kan jezelf horen praten laten zien wat nu voor jou echt is.",
        ),
        "authority:Ego": _frag(
            "With Ego Authority, what you can honestly promise is part of what is real now.",
            "Met Ego-autoriteit is wat je eerlijk kunt beloven deel van wat er nu is.",
        ),
        "authority:Lunar": _frag(
            "With Lunar Authority, what is real now can change as you sample a choice across a month.",
            "Met Maan-autoriteit kan wat er nu is veranderen terwijl je een keuze een maand lang uitprobeert.",
        ),
        "authority:Mental": _frag(
            "With Mental Authority, talking with people you trust can show what is real now.",
            "Met Mentale autoriteit kan praten met mensen die je vertrouwt laten zien wat er nu is.",
        ),
        "line5": _frag(
            "Your 5 line is often asked for a practical fix, so what is real now can be the problem in front of you.",
            "Je 5e lijn wordt vaak gevraagd om een praktische oplossing, dus wat er nu is kan het probleem voor je zijn.",
        ),
        "type:Generator": _frag(
            "As a Generator, what is real now often arrives as something to respond to.",
            "Als Generator komt wat er nu is vaak als iets om op te reageren.",
        ),
        "open:Head": _frag(
            "Your open Head can soak up other people's questions, so it helps to notice which facts in front of you are yours.",
            "Je open Hoofd kan de vragen van andere mensen overnemen, dus het helpt om te merken welke feiten voor je van jou zijn.",
        ),
    },
    "N": {
        "motivation:Hope": _frag(
            "You look at what something could become. Hope, your Motivation, moves toward what could get better, so your eye for possibilities has a natural home in your chart.",
            "Je kijkt naar wat iets kan worden. Hoop, je motivatie, beweegt naar wat beter kan worden, dus je oog voor mogelijkheden heeft een natuurlijke plek in je chart.",
        ),
        "motivation:Fear": _frag(
            "You look at what something could become. Fear, your Motivation, watches what could go wrong, so it helps to let the possible future sit beside that watchfulness.",
            "Je kijkt naar wat iets kan worden. Angst, je motivatie, let op wat mis kan gaan, dus het helpt om de mogelijke toekomst naast die waakzaamheid te laten staan.",
        ),
        "motivation:Desire": _frag(
            "You look at what something could become. Desire, your Motivation, moves toward what you want, so the future you picture is worth checking against that want.",
            "Je kijkt naar wat iets kan worden. Verlangen, je motivatie, beweegt naar wat je wilt, dus de toekomst die je voor je ziet is het waard om aan dat verlangen te toetsen.",
        ),
        "motivation:Need": _frag(
            "You look at what something could become. Need, your Motivation, moves toward what is required, so a future picture can start from what is needed.",
            "Je kijkt naar wat iets kan worden. Behoefte, je motivatie, beweegt naar wat nodig is, dus een beeld van de toekomst kan beginnen bij wat nodig is.",
        ),
        "motivation:Guilt": _frag(
            "You look at what something could become. Guilt, your Motivation, notices what was missed, so looking ahead can include what you want to put right.",
            "Je kijkt naar wat iets kan worden. Schuldgevoel, je motivatie, merkt op wat gemist werd, dus vooruitkijken kan meenemen wat je recht wilt zetten.",
        ),
        "motivation:Innocence": _frag(
            "You look at what something could become. Innocence, your Motivation, meets things freshly, so a future picture can stay open rather than fixed.",
            "Je kijkt naar wat iets kan worden. Onschuld, je motivatie, ontmoet dingen fris, dus een beeld van de toekomst mag open blijven in plaats van vast te liggen.",
        ),
        "line6": _frag(
            "You look at what something could become. Your 6 line grows in chapters, trying things early, stepping back to look at them, and later living what it learned, so your eye for what could be has time to mature.",
            "Je kijkt naar wat iets kan worden. Je 6e lijn groeit in hoofdstukken: vroeg dingen proberen, een stap terug doen om ernaar te kijken, en later leven wat die leerde. Zo krijgt je oog voor wat kan worden de tijd om te rijpen.",
        ),
        "perspective:Wanting": _frag(
            "Wanting, your Perspective, looks at what you and others want, which gives the future you picture a second thing to weigh.",
            "Verlangen, je perspectief, kijkt naar wat jij en anderen willen, en dat geeft de toekomst die je voor je ziet iets extra's om te wegen.",
        ),
        "perspective:Personal": _frag(
            "Personal, your Perspective, looks from your own standpoint, so the future you picture is worth checking as yours.",
            "Persoonlijk, je perspectief, kijkt vanuit je eigen standpunt, dus de toekomst die je voor je ziet is het waard om als de jouwe te toetsen.",
        ),
        "perspective:Possibility": _frag(
            "Possibility, your Perspective, already looks at what could open, which sits close to looking at what something could become.",
            "Mogelijkheid, je perspectief, kijkt al naar wat open kan gaan, en dat ligt dicht bij kijken naar wat iets kan worden.",
        ),
        "perspective:Power": _frag(
            "Power, your Perspective, looks at where influence sits, which gives the future you picture a practical edge.",
            "Kracht, je perspectief, kijkt waar invloed zit, en dat geeft de toekomst die je voor je ziet een praktische kant.",
        ),
        "perspective:Probability": _frag(
            "Probability, your Perspective, looks at what is likely, which can steady the future you picture.",
            "Waarschijnlijkheid, je perspectief, kijkt naar wat waarschijnlijk is, en dat kan de toekomst die je voor je ziet steviger maken.",
        ),
        "perspective:Communion": _frag(
            "Communion, your Perspective, looks through shared feeling, which colours the future you picture.",
            "Verbinding, je perspectief, kijkt via gedeeld gevoel, en dat kleurt de toekomst die je voor je ziet.",
        ),
        "line1": _frag(
            "Your 1 line likes a solid base, so the bigger picture gets steadier with one checked fact.",
            "Je 1e lijn houdt van een stevige basis, dus het grotere geheel wordt steviger met één gecontroleerd feit.",
        ),
        "open:Head": _frag(
            "Your open Head can soak up other people's questions, so it helps to notice which future you are picturing is yours.",
            "Je open Hoofd kan de vragen van andere mensen overnemen, dus het helpt om te merken welke toekomst je voor je ziet, en of die van jou is.",
        ),
    },
    "T": {
        "authority:Self-Projected": _frag(
            "You weigh choices by logic and fairness. With Self-Projected Authority, your yes shows up when you hear yourself talk it out in the right company, so explaining your reasoning out loud can show you whether it holds.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Zelf-geprojecteerde autoriteit verschijnt je ja als je jezelf hoort praten in het juiste gezelschap, dus je redenering hardop uitleggen kan je laten horen of die klopt.",
        ),
        "authority:Emotional": _frag(
            "You weigh choices by logic and fairness. With Emotional Authority, your feelings over the day add information that logic alone can miss.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Emotionele autoriteit voegt je gevoel in de loop van de dag informatie toe die logica alleen kan missen.",
        ),
        "authority:Sacral": _frag(
            "You weigh choices by logic and fairness. With Sacral Authority, your gut yes or no in the moment is worth hearing beside the reasoning.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Sacrale autoriteit is je ja of nee uit je onderbuik in het moment het waard om naast de redenering te horen.",
        ),
        "authority:Splenic": _frag(
            "You weigh choices by logic and fairness. With Splenic Authority, your first quiet sense can sit beside the logic you trust.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Milt-autoriteit kan je eerste stille ingeving naast de logica staan die je vertrouwt.",
        ),
        "authority:Ego": _frag(
            "You weigh choices by logic and fairness. With Ego Authority, what you can honestly promise is part of a fair decision.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Ego-autoriteit is wat je eerlijk kunt beloven deel van een eerlijk besluit.",
        ),
        "authority:Lunar": _frag(
            "You weigh choices by logic and fairness. With Lunar Authority, a big choice gets clearer over a month, so the logic can stay open while you sample.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Maan-autoriteit wordt een grote keuze helderder in de loop van een maand, dus de logica mag open blijven terwijl je uitprobeert.",
        ),
        "authority:Mental": _frag(
            "You weigh choices by logic and fairness. With Mental Authority, talking the reasoning through with people you trust can show whether it holds.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Mentale autoriteit kan de redenering bespreken met mensen die je vertrouwt laten zien of die klopt.",
        ),
        "perspective:Wanting": _frag(
            "Wanting, your Perspective, also sees what you and others want, which gives your logic a second thing to weigh.",
            "Verlangen, je perspectief, ziet ook wat jij en anderen willen, en dat is iets extra's wat je logica kan meewegen.",
        ),
        "perspective:Personal": _frag(
            "Personal, your Perspective, looks from your own standpoint, which gives your logic a clear place to start.",
            "Persoonlijk, je perspectief, kijkt vanuit je eigen standpunt, en dat geeft je logica een duidelijk beginpunt.",
        ),
        "perspective:Possibility": _frag(
            "Possibility, your Perspective, looks at what could open, which gives your logic more than one path to weigh.",
            "Mogelijkheid, je perspectief, kijkt naar wat open kan gaan, en dat geeft je logica meer dan één weg om te wegen.",
        ),
        "perspective:Power": _frag(
            "Power, your Perspective, looks at where influence sits, which gives your logic a practical check.",
            "Kracht, je perspectief, kijkt waar invloed zit, en dat geeft je logica een praktische toets.",
        ),
        "perspective:Probability": _frag(
            "Probability, your Perspective, looks at what is likely, which sits close to weighing by logic.",
            "Waarschijnlijkheid, je perspectief, kijkt naar wat waarschijnlijk is, en dat ligt dicht bij wegen op logica.",
        ),
        "perspective:Communion": _frag(
            "Communion, your Perspective, looks through shared feeling, which gives your logic something human to weigh.",
            "Verbinding, je perspectief, kijkt via gedeeld gevoel, en dat geeft je logica iets menselijks om mee te wegen.",
        ),
        "definition:Single": _frag(
            "With Single Definition, you can follow a line of reasoning in your own company.",
            "Met Enkelvoudige definitie kun je een redenering in je eigen gezelschap volgen.",
        ),
        "line1": _frag(
            "Your 1 line likes a solid base, so one checked fact can support the logic.",
            "Je 1e lijn houdt van een stevige basis, dus één gecontroleerd feit kan de logica steunen.",
        ),
        "open:Solar_Plexus": _frag(
            "Your open Solar Plexus picks up feelings around you, so it helps to notice which feeling is yours before you weigh the choice.",
            "Je open Solar Plexus neemt gevoelens om je heen op, dus het helpt om te merken welk gevoel van jou is voordat je de keuze weegt.",
        ),
    },
    "F": {
        "authority:Self-Projected": _frag(
            "You weigh choices by people and values. With Self-Projected Authority, hearing yourself say what matters can show whether the choice fits.",
            "Je weegt keuzes af op mensen en waarden. Met Zelf-geprojecteerde autoriteit kan jezelf horen zeggen wat belangrijk is laten zien of de keuze past.",
        ),
        "authority:Emotional": _frag(
            "You weigh choices by people and values. With Emotional Authority, how you feel about the people involved settles over time.",
            "Je weegt keuzes af op mensen en waarden. Met Emotionele autoriteit komt hoe je je voelt over de betrokkenen met de tijd tot rust.",
        ),
        "authority:Sacral": _frag(
            "You weigh choices by people and values. With Sacral Authority, your gut response is part of whether the choice fits what matters.",
            "Je weegt keuzes af op mensen en waarden. Met Sacrale autoriteit is je reactie uit je onderbuik mede bepalend voor of de keuze past bij wat belangrijk is.",
        ),
        "authority:Splenic": _frag(
            "You weigh choices by people and values. With Splenic Authority, your first quiet sense can show whether a choice sits well with what you value.",
            "Je weegt keuzes af op mensen en waarden. Met Milt-autoriteit kan je eerste stille ingeving laten zien of een keuze past bij wat je waardeert.",
        ),
        "authority:Ego": _frag(
            "You weigh choices by people and values. With Ego Authority, what you can honestly promise to the people involved is part of the choice.",
            "Je weegt keuzes af op mensen en waarden. Met Ego-autoriteit is wat je de betrokkenen eerlijk kunt beloven deel van de keuze.",
        ),
        "authority:Lunar": _frag(
            "You weigh choices by people and values. With Lunar Authority, a big choice involving people gets clearer over a month.",
            "Je weegt keuzes af op mensen en waarden. Met Maan-autoriteit wordt een grote keuze die mensen raakt helderder in de loop van een maand.",
        ),
        "authority:Mental": _frag(
            "You weigh choices by people and values. With Mental Authority, talking it through with people you trust is already part of how you decide.",
            "Je weegt keuzes af op mensen en waarden. Met Mentale autoriteit is het bespreken met mensen die je vertrouwt al deel van hoe je besluit.",
        ),
        "line4": _frag(
            "Your 4 line finds doors through people you know, so notice who among them is part of the choice.",
            "Je 4e lijn vindt deuren via mensen die je kent, dus let erop wie van hen deel is van de keuze.",
        ),
        "perspective:Wanting": _frag(
            "Wanting, your Perspective, sees what you and others want, which sits close to weighing by people and values.",
            "Verlangen, je perspectief, ziet wat jij en anderen willen, en dat ligt dicht bij wegen op mensen en waarden.",
        ),
        "perspective:Personal": _frag(
            "Personal, your Perspective, starts from your own standpoint, so it helps to also ask what the people involved need.",
            "Persoonlijk, je perspectief, begint bij je eigen standpunt, dus het helpt om ook te vragen wat de betrokkenen nodig hebben.",
        ),
        "perspective:Possibility": _frag(
            "Possibility, your Perspective, looks at what could open for the people involved.",
            "Mogelijkheid, je perspectief, kijkt naar wat open kan gaan voor de betrokkenen.",
        ),
        "perspective:Power": _frag(
            "Power, your Perspective, looks at where influence sits among the people involved.",
            "Kracht, je perspectief, kijkt waar invloed zit bij de betrokkenen.",
        ),
        "perspective:Probability": _frag(
            "Probability, your Perspective, looks at what is likely for the people involved.",
            "Waarschijnlijkheid, je perspectief, kijkt naar wat waarschijnlijk is voor de betrokkenen.",
        ),
        "perspective:Communion": _frag(
            "Communion, your Perspective, looks through shared feeling, which sits close to weighing by people and values.",
            "Verbinding, je perspectief, kijkt via gedeeld gevoel, en dat ligt dicht bij wegen op mensen en waarden.",
        ),
        "open:Solar_Plexus": _frag(
            "Your open Solar Plexus picks up feelings around you, so it helps to notice which feeling is yours when you weigh people and values.",
            "Je open Solar Plexus neemt gevoelens om je heen op, dus het helpt om te merken welk gevoel van jou is als je mensen en waarden weegt.",
        ),
        "line6": _frag(
            "Your 6 line grows in chapters, so the people who stay with you across those chapters show you a lot about what you value.",
            "Je 6e lijn groeit in hoofdstukken, dus de mensen die door die hoofdstukken heen bij je blijven, laten je veel zien over wat je waardeert.",
        ),
        "type:Projector": _frag(
            "You weigh choices by people and values. As a Projector, your view lands best where someone asks for it, so it helps to notice whether the people involved have asked, and whether the choice matches what matters to you.",
            "Je weegt keuzes af op mensen en waarden. Als Projector komt je blik het best aan waar iemand erom vraagt, dus het helpt om te merken of de betrokkenen erom hebben gevraagd, en of de keuze past bij wat voor jou belangrijk is.",
        ),
    },
    "J": {
        "authority:Self-Projected": _frag(
            "You like a clear plan. With Self-Projected Authority, your direction becomes clear when you hear it out loud, so a plan you settle in your head is worth saying to someone you trust before you commit to it.",
            "Je houdt van een duidelijk plan. Met Zelf-geprojecteerde autoriteit wordt je richting helder als je die hardop hoort, dus een plan dat je in je hoofd vastlegt, spreek je beter eerst uit tegen iemand die je vertrouwt, voordat je je eraan verbindt.",
        ),
        "authority:Emotional": _frag(
            "You like a clear plan. With Emotional Authority, a plan is worth checking again once your feelings about it have settled.",
            "Je houdt van een duidelijk plan. Met Emotionele autoriteit is een plan het waard om opnieuw te bekijken zodra je gevoel erover tot rust is gekomen.",
        ),
        "authority:Sacral": _frag(
            "You like a clear plan. With Sacral Authority, your gut yes or no in the moment can confirm or loosen a plan you settled.",
            "Je houdt van een duidelijk plan. Met Sacrale autoriteit kan je ja of nee uit je onderbuik in het moment een vastgelegd plan bevestigen of losser maken.",
        ),
        "authority:Splenic": _frag(
            "You like a clear plan. With Splenic Authority, your first quiet sense still counts, even when the plan says otherwise.",
            "Je houdt van een duidelijk plan. Met Milt-autoriteit telt je eerste stille ingeving nog steeds, ook als het plan iets anders zegt.",
        ),
        "authority:Ego": _frag(
            "You like a clear plan. With Ego Authority, a plan is sound when it matches what you can honestly promise.",
            "Je houdt van een duidelijk plan. Met Ego-autoriteit is een plan stevig als het past bij wat je eerlijk kunt beloven.",
        ),
        "authority:Lunar": _frag(
            "You like a clear plan. With Lunar Authority, a big decision gets clearer over a month, so a plan can stay a draft.",
            "Je houdt van een duidelijk plan. Met Maan-autoriteit wordt een grote beslissing in een maand helderder, dus een plan mag een concept blijven.",
        ),
        "authority:Mental": _frag(
            "You like a clear plan. With Mental Authority, saying the plan to people you trust can show whether it holds.",
            "Je houdt van een duidelijk plan. Met Mentale autoriteit kan het plan uitspreken tegen mensen die je vertrouwt laten zien of het klopt.",
        ),
        "line1": _frag(
            "Your 1 line likes a solid base, so a clear plan can rest on one checked fact.",
            "Je 1e lijn houdt van een stevige basis, dus een duidelijk plan kan rusten op één gecontroleerd feit.",
        ),
        "open:Root": _frag(
            "Your open Root amplifies hurry, so a plan made under someone else's deadline deserves a second look.",
            "Je open Wortel versterkt haast, dus een plan dat je maakt onder de deadline van iemand anders verdient een tweede blik.",
        ),
        "strategy:Wait for the Invitation": _frag(
            "Your Strategy is to wait for the invitation, so a clear plan can wait until the right invitation arrives.",
            "Je Strategie is wachten op de uitnodiging, dus een duidelijk plan kan wachten tot de juiste uitnodiging komt.",
        ),
        "strategy:To Respond": _frag(
            "Your Strategy is to respond, so a clear plan can follow a real response rather than lead it.",
            "Je Strategie is reageren, dus een duidelijk plan kan een echte reactie volgen in plaats van die voor te zijn.",
        ),
        "strategy:To Respond (then inform)": _frag(
            "Your Strategy is to respond and then inform, so a clear plan can include telling the people it affects.",
            "Je Strategie is reageren en daarna informeren, dus een duidelijk plan kan meenemen dat je de betrokkenen informeert.",
        ),
        "strategy:To Inform": _frag(
            "Your Strategy is to inform, so a clear plan includes telling people before you act.",
            "Je Strategie is informeren, dus een duidelijk plan houdt in dat je mensen informeert voordat je handelt.",
        ),
        "strategy:Wait a Lunar Cycle": _frag(
            "Your Strategy is to wait a lunar cycle, so a clear plan for a big choice can stay open across that month.",
            "Je Strategie is een maancyclus wachten, dus een duidelijk plan voor een grote keuze mag die maand open blijven.",
        ),
        "line3": _frag(
            "Your 3 line learns by trying, so what a try shows you can update the plan.",
            "Je 3e lijn leert door te proberen, dus wat een poging je laat zien kan het plan bijwerken.",
        ),
        "line6": _frag(
            "Your 6 line grows in chapters, so a clear plan can belong to the chapter you are in.",
            "Je 6e lijn groeit in hoofdstukken, dus een duidelijk plan kan horen bij het hoofdstuk waarin je zit.",
        ),
    },
    "P": {
        "authority:Self-Projected": _frag(
            "You like to keep options open. With Self-Projected Authority, hearing the options out loud can show which one feels like yours.",
            "Je houdt graag opties open. Met Zelf-geprojecteerde autoriteit kan de opties hardop horen laten zien welke als de jouwe voelt.",
        ),
        "authority:Emotional": _frag(
            "You like to keep options open. With Emotional Authority, keeping options open gives your feelings time to settle.",
            "Je houdt graag opties open. Met Emotionele autoriteit geeft opties openhouden je gevoel de tijd om tot rust te komen.",
        ),
        "authority:Sacral": _frag(
            "You like to keep options open. With Sacral Authority, your gut can answer each option in the moment.",
            "Je houdt graag opties open. Met Sacrale autoriteit kan je onderbuik elke optie in het moment beantwoorden.",
        ),
        "authority:Splenic": _frag(
            "You like to keep options open. With Splenic Authority, your first quiet sense can show which open option to take.",
            "Je houdt graag opties open. Met Milt-autoriteit kan je eerste stille ingeving laten zien welke open optie je neemt.",
        ),
        "authority:Ego": _frag(
            "You like to keep options open. With Ego Authority, an option is ready when you can honestly promise it.",
            "Je houdt graag opties open. Met Ego-autoriteit is een optie klaar als je die eerlijk kunt beloven.",
        ),
        "authority:Lunar": _frag(
            "You like to keep options open. With Lunar Authority, keeping options open fits sampling a big choice across a month.",
            "Je houdt graag opties open. Met Maan-autoriteit past opties openhouden bij een grote keuze een maand lang uitproberen.",
        ),
        "authority:Mental": _frag(
            "You like to keep options open. With Mental Authority, talking the options through with people you trust can show which one holds.",
            "Je houdt graag opties open. Met Mentale autoriteit kan de opties bespreken met mensen die je vertrouwt laten zien welke standhoudt.",
        ),
        "line3": _frag(
            "Your 3 line learns by trying, so an open option can be the try that shows what works.",
            "Je 3e lijn leert door te proberen, dus een open optie kan de poging zijn die laat zien wat werkt.",
        ),
        "line2": _frag(
            "You like to keep options open. Your 2 line does better when it is invited, so the open option that comes to you as a real invitation is worth a closer look.",
            "Je houdt graag opties open. Je 2e lijn doet het beter als die wordt uitgenodigd, dus de open optie die als een echte uitnodiging naar je toe komt, is een nadere blik waard.",
        ),
        "type:Projector": _frag(
            "As a Projector, you do your best work where you are recognised and invited, so notice which open option comes with a real invitation.",
            "Als Projector doe je je beste werk waar je wordt erkend en uitgenodigd, dus let erop welke open optie met een echte uitnodiging komt.",
        ),
        "type:Generator": _frag(
            "As a Generator, an open option gets clearer when you notice your response to it.",
            "Als Generator wordt een open optie helderder als je je reactie erop opmerkt.",
        ),
        "type:Manifesting Generator": _frag(
            "As a Manifesting Generator, you may try more than one path, so open options can be useful if you still respond first.",
            "Als Manifesting Generator probeer je misschien meer dan één weg, dus open opties kunnen helpen als je nog steeds eerst reageert.",
        ),
        "type:Manifestor": _frag(
            "As a Manifestor, an open option becomes a start when you tell the people it will affect.",
            "Als Manifestor wordt een open optie een begin als je de mensen informeert die het raakt.",
        ),
        "type:Reflector": _frag(
            "As a Reflector, an open option can stay open while you sample it across a lunar cycle.",
            "Als Reflector mag een open optie open blijven terwijl je die in de loop van een maancyclus uitprobeert.",
        ),
        "line1": _frag(
            "Your 1 line likes a solid base, so one checked fact can be enough to take a step while other options stay open.",
            "Je 1e lijn houdt van een stevige basis, dus één gecontroleerd feit kan genoeg zijn om een stap te zetten terwijl andere opties open blijven.",
        ),
        "open:Root": _frag(
            "Your open Root amplifies hurry, so an option that feels urgent deserves a second look before you close the others.",
            "Je open Wortel versterkt haast, dus een optie die urgent voelt verdient een tweede blik voordat je de andere sluit.",
        ),
        "line5": _frag(
            "Your 5 line is often asked for a clear fix, so notice when a clear answer helps more than keeping the option open.",
            "Je 5e lijn wordt vaak gevraagd om een duidelijke oplossing, dus let erop wanneer een duidelijk antwoord meer helpt dan de optie openhouden.",
        ),
        "line6": _frag(
            "Your 6 line grows in chapters, so an option can stay open while you watch how it develops over time.",
            "Je 6e lijn groeit in hoofdstukken, dus een optie mag open blijven terwijl je kijkt hoe die zich in de loop van de tijd ontwikkelt.",
        ),
    },
}

# When a primary fragment does not already start with the letter note, the engine prepends it.
PRIMARY_INCLUDES_NOTE = {
    ("I", "line2"),
    ("E", "line2"),
    ("E", "line4"),
    ("S", "line1"),
    ("S", "line3"),
    ("N", "motivation:Hope"),
    ("N", "motivation:Fear"),
    ("N", "motivation:Desire"),
    ("N", "motivation:Need"),
    ("N", "motivation:Guilt"),
    ("N", "motivation:Innocence"),
    ("N", "line6"),
    ("T", "authority:Self-Projected"),
    ("T", "authority:Emotional"),
    ("T", "authority:Sacral"),
    ("T", "authority:Splenic"),
    ("T", "authority:Ego"),
    ("T", "authority:Lunar"),
    ("T", "authority:Mental"),
    ("F", "authority:Self-Projected"),
    ("F", "authority:Emotional"),
    ("F", "authority:Sacral"),
    ("F", "authority:Splenic"),
    ("F", "authority:Ego"),
    ("F", "authority:Lunar"),
    ("F", "authority:Mental"),
    ("F", "type:Projector"),
    ("J", "authority:Self-Projected"),
    ("J", "authority:Emotional"),
    ("J", "authority:Sacral"),
    ("J", "authority:Splenic"),
    ("J", "authority:Ego"),
    ("J", "authority:Lunar"),
    ("J", "authority:Mental"),
    ("P", "authority:Self-Projected"),
    ("P", "authority:Emotional"),
    ("P", "authority:Sacral"),
    ("P", "authority:Splenic"),
    ("P", "authority:Ego"),
    ("P", "authority:Lunar"),
    ("P", "authority:Mental"),
    ("P", "line2"),
}

# If I line2 is primary, the fragment ends with a comma and the next sentence continues.
# The engine joins primary and the first secondary with a space when primary ends with a comma.


REINFORCE_THEMES = [
    {
        "id": "quiet_time",
        "lead": {"en": "Quiet time", "nl": "Rustige tijd"},
        "pairs": [
            ("line2", "I", 3),
            ("type:Projector", "I", 2),
            ("type:Reflector", "I", 1),
            ("env:Mountains", "I", 1),
            ("definition:Single", "I", 1),
            ("line6", "I", 1),
        ],
    },
    {
        "id": "looking_ahead",
        "lead": {"en": "Looking ahead", "nl": "Vooruitkijken"},
        "pairs": [
            ("motivation:Hope", "N", 2),
            ("line6", "N", 2),
        ],
    },
    {
        "id": "people_you_know",
        "lead": {"en": "People you know", "nl": "Mensen die je kent"},
        "pairs": [
            ("line4", "E", 3),
            ("line4", "F", 1),
            ("authority:Self-Projected", "E", 1),
            ("authority:Mental", "E", 1),
        ],
    },
    {
        "id": "solid_ground",
        "lead": {"en": "Solid ground", "nl": "Stevige grond"},
        "pairs": [
            ("line1", "J", 2),
            ("line1", "S", 2),
            ("line5", "S", 1),
            ("type:Manifestor", "J", 1),
        ],
    },
    {
        "id": "learning_by_trying",
        "lead": {"en": "Learning by trying", "nl": "Leren door te proberen"},
        "pairs": [
            ("line3", "P", 2),
            ("line3", "S", 1),
            ("type:Manifesting Generator", "P", 1),
            ("authority:Emotional", "P", 1),
            ("authority:Lunar", "P", 1),
        ],
    },
    {
        "id": "in_the_moment",
        "lead": {"en": "In the moment", "nl": "In het moment"},
        "pairs": [
            ("authority:Sacral", "S", 1),
            ("authority:Splenic", "S", 1),
            ("type:Generator", "S", 1),
        ],
    },
]

PULL_THEMES = [
    {
        "id": "plans_and_speaking",
        "lead": {"en": "Plans and speaking", "nl": "Plannen en uitspreken"},
        "short_name": {"en": "decisions", "nl": "beslissingen"},
        "pairs": [("authority:Self-Projected", "J", 3)],
    },
    {
        "id": "plans_and_timing",
        "lead": {"en": "Plans and timing", "nl": "Plannen en timing"},
        "short_name": {"en": "decisions", "nl": "beslissingen"},
        "pairs": [
            ("authority:Emotional", "J", 3),
            ("authority:Splenic", "J", 2),
            ("authority:Lunar", "J", 3),
            ("authority:Sacral", "J", 1),
        ],
    },
    {
        "id": "plans_and_trying",
        "lead": {"en": "Plans and trying", "nl": "Plannen en proberen"},
        "short_name": {"en": "plans", "nl": "plannen"},
        "pairs": [
            ("line3", "J", 1),
            ("line6", "J", 1),
            ("open:Root", "J", 1),
        ],
    },
    {
        "id": "people_and_quiet",
        "lead": {"en": "People and quiet", "nl": "Mensen en rust"},
        "short_name": {"en": "time with people", "nl": "tijd met mensen"},
        "pairs": [
            ("line4", "I", 2),
            ("authority:Self-Projected", "I", 1),
            ("authority:Mental", "I", 1),
            ("strategy:To Inform", "I", 1),
        ],
    },
    {
        "id": "people_and_rest",
        "lead": {"en": "People and rest", "nl": "Mensen en rust"},
        "short_name": {"en": "time with people", "nl": "tijd met mensen"},
        "pairs": [
            ("type:Projector", "E", 3),
            ("type:Reflector", "E", 2),
            ("line2", "E", 3),
        ],
    },
    {
        "id": "open_options_and_ground",
        "lead": {"en": "Open options and ground", "nl": "Open opties en houvast"},
        "short_name": {"en": "choices", "nl": "keuzes"},
        "pairs": [
            ("line1", "P", 2),
            ("line5", "P", 1),
        ],
    },
    {
        "id": "logic_and_feeling",
        "lead": {"en": "Logic and feeling", "nl": "Logica en gevoel"},
        "short_name": {"en": "decisions", "nl": "beslissingen"},
        "pairs": [
            ("authority:Emotional", "T", 1),
            ("open:Solar_Plexus", "T", 1),
        ],
    },
    {
        "id": "possibilities_and_ground",
        "lead": {"en": "Possibilities and ground", "nl": "Mogelijkheden en houvast"},
        "short_name": {"en": "possibilities", "nl": "mogelijkheden"},
        "pairs": [
            ("line1", "N", 1),
            ("open:Head", "N", 1),
        ],
    },
    {
        "id": "feeling_and_values",
        "lead": {"en": "Feeling and values", "nl": "Gevoel en waarden"},
        "short_name": {"en": "decisions", "nl": "beslissingen"},
        "pairs": [("open:Solar_Plexus", "F", 1)],
    },
]

# Short clauses used to assemble theme text. Full form = clauses joined + letter close.
MECHANIC_CLAUSE = {
    "en": {
        "line2": "Your 2 line needs time alone",
        "line2_unscheduled": "your 2 line needs unscheduled time alone",
        "type:Projector": "your Projector energy comes back through rest",
        "type:Projector_invite": "as a Projector you do your best work where you are recognised and invited",
        "type:Reflector": "as a Reflector you need time away from the room",
        "env:Mountains": "Mountains gives you distance from the crowd",
        "definition:Single": "Single Definition lets you work things out in your own company",
        "line6": "Your 6 line grows in chapters",
        "motivation:Hope": "Hope moves toward what could get better",
        "line4": "Your 4 line finds doors through people you know",
        "line1": "Your 1 line likes a solid base",
        "line3": "Your 3 line learns by trying",
        "line5": "Your 5 line is often asked for a practical fix",
        "authority:Sacral": "Sacral Authority answers in the moment",
        "authority:Splenic": "Splenic Authority follows your first quiet sense",
        "authority:Emotional": "Emotional Authority waits for feelings to settle",
        "authority:Self-Projected": "Self-Projected Authority finds your direction when you hear yourself say it",
        "authority:Lunar": "Lunar Authority gives big choices a month",
        "authority:Mental": "Mental Authority uses trusted people as sounding boards",
        "authority:Ego": "Ego Authority decides by what you can honestly promise",
        "open:Root": "Your open Root amplifies hurry",
        "open:Head": "Your open Head can soak up other people's questions",
        "open:Solar_Plexus": "Your open Solar Plexus picks up feelings around you",
        "type:Generator": "as a Generator you respond to what shows up",
        "type:Manifesting Generator": "as a Manifesting Generator you respond and then move quickly",
        "type:Manifestor": "as a Manifestor you start things and tell people first",
        "strategy:To Inform": "your Strategy asks you to inform people before you act",
    },
    "nl": {
        "line2": "je 2e lijn heeft tijd voor jezelf nodig",
        "line2_unscheduled": "je 2e lijn heeft ongeplande tijd voor jezelf nodig",
        "type:Projector": "je energie als Projector komt terug door rust",
        "type:Projector_invite": "als Projector doe je je beste werk waar je wordt erkend en uitgenodigd",
        "type:Reflector": "als Reflector heb je tijd weg uit de drukte nodig",
        "env:Mountains": "Bergen geeft je afstand tot de menigte",
        "definition:Single": "Enkelvoudige definitie laat je dingen in je eigen gezelschap uitwerken",
        "line6": "je 6e lijn groeit in hoofdstukken",
        "motivation:Hope": "Hoop beweegt naar wat beter kan worden",
        "line4": "je 4e lijn vindt deuren via mensen die je kent",
        "line1": "je 1e lijn houdt van een stevige basis",
        "line3": "je 3e lijn leert door te proberen",
        "line5": "je 5e lijn wordt vaak gevraagd om een praktische oplossing",
        "authority:Sacral": "Sacrale autoriteit antwoordt in het moment",
        "authority:Splenic": "Milt-autoriteit volgt je eerste stille ingeving",
        "authority:Emotional": "Emotionele autoriteit wacht tot je gevoel tot rust komt",
        "authority:Self-Projected": "Zelf-geprojecteerde autoriteit vindt je richting als je jezelf hoort praten",
        "authority:Lunar": "Maan-autoriteit geeft grote keuzes een maand",
        "authority:Mental": "Mentale autoriteit gebruikt vertrouwde mensen als klankbord",
        "authority:Ego": "Ego-autoriteit beslist op basis van wat je eerlijk kunt beloven",
        "open:Root": "je open Wortel versterkt haast",
        "open:Head": "je open Hoofd kan de vragen van andere mensen overnemen",
        "open:Solar_Plexus": "je open Solar Plexus neemt gevoelens om je heen op",
        "type:Generator": "als Generator reageer je op wat zich aandient",
        "type:Manifesting Generator": "als Manifesting Generator reageer je en schakel je dan snel",
        "type:Manifestor": "als Manifestor zet je dingen in gang en informeer je mensen eerst",
        "strategy:To Inform": "je Strategie vraagt je om mensen te informeren voordat je handelt",
    },
}

LETTER_CLOSE = {
    "en": {
        "I": "Recharging on your own fits all three.",
        "N": "Looking at what something could become keeps that direction in view.",
        "E": "Recharging with people fits that.",
        "S": "Starting from what is real now fits that.",
        "T": "Weighing choices by logic fits that.",
        "F": "Weighing choices by people and values fits that.",
        "J": "A clear plan fits that.",
        "P": "Keeping options open fits that.",
    },
    "nl": {
        "I": "Opladen in je eentje past daarbij.",
        "N": "Kijken naar wat iets kan worden houdt die richting in beeld.",
        "E": "Opladen met mensen past daarbij.",
        "S": "Beginnen bij wat er nu is past daarbij.",
        "T": "Keuzes afwegen op logica past daarbij.",
        "F": "Keuzes afwegen op mensen en waarden past daarbij.",
        "J": "Een duidelijk plan past daarbij.",
        "P": "Opties openhouden past daarbij.",
    },
}

# Example-locked theme texts so the two worked charts match the mockups.
LOCKED_REINFORCE = {
    ("quiet_time", "en", frozenset({"line2", "type:Projector", "env:Mountains"})): (
        "Your 2 line needs time alone, your Projector energy comes back through rest, and Mountains gives you distance from the crowd. Recharging on your own fits all three."
    ),
    ("quiet_time", "nl", frozenset({"line2", "type:Projector", "env:Mountains"})): (
        "Je 2e lijn heeft tijd voor jezelf nodig, je energie als Projector komt terug door rust en Bergen geeft je afstand tot de menigte. Opladen in je eentje past bij alle drie."
    ),
    ("looking_ahead", "en", frozenset({"motivation:Hope"})): (
        "Hope moves toward what could get better, and looking at what something could become keeps that future in view."
    ),
    ("looking_ahead", "nl", frozenset({"motivation:Hope"})): (
        "Hoop beweegt naar wat beter kan worden, en kijken naar wat iets kan worden houdt die toekomst in beeld."
    ),
    ("looking_ahead", "en", frozenset({"line6"})): (
        "Your 6 line grows in chapters toward what it will later embody, and looking at what something could become keeps that direction in view."
    ),
    ("looking_ahead", "nl", frozenset({"line6"})): (
        "Je 6e lijn groeit in hoofdstukken naar wat die later belichaamt, en kijken naar wat iets kan worden houdt die richting in beeld."
    ),
}

LOCKED_REINFORCE_SHORT = {
    ("quiet_time", "en", frozenset({"line2", "type:Projector", "env:Mountains"})): (
        "Your 2 line, your Projector energy and Mountains all value space and distance, and so does recharging on your own."
    ),
    ("quiet_time", "nl", frozenset({"line2", "type:Projector", "env:Mountains"})): (
        "Je 2e lijn, je energie als Projector en Bergen hechten allemaal aan ruimte en afstand, en dat geldt ook voor opladen in je eentje."
    ),
    ("looking_ahead", "en", frozenset({"line6"})): (
        "Your 6 line grows in chapters, and looking at what something could become points the same way."
    ),
    ("looking_ahead", "nl", frozenset({"line6"})): (
        "Je 6e lijn groeit in hoofdstukken, en kijken naar wat iets kan worden wijst dezelfde kant op."
    ),
    ("looking_ahead", "en", frozenset({"motivation:Hope"})): (
        "Hope moves toward what could get better, and looking at what something could become keeps that future in view."
    ),
    ("looking_ahead", "nl", frozenset({"motivation:Hope"})): (
        "Hoop beweegt naar wat beter kan worden, en kijken naar wat iets kan worden houdt die toekomst in beeld."
    ),
}

LOCKED_PULL = {
    ("plans_and_speaking", "en"): (
        "You like a clear plan, while Self-Projected Authority finds your direction when you hear yourself say it. A plan settled in your head can come before that moment of hearing."
    ),
    ("plans_and_speaking", "nl"): (
        "Je houdt van een duidelijk plan, terwijl Zelf-geprojecteerde autoriteit je richting vindt als je jezelf hoort praten. Een plan dat in je hoofd vastligt, kan er al zijn voordat je het hardop uitspreekt."
    ),
    ("people_and_quiet", "en"): (
        "Your 4 line finds doors through people you know, while recharging on your own asks for time away from them. Both have a place, often at different moments of the day."
    ),
    ("people_and_quiet", "nl"): (
        "Je 4e lijn vindt deuren via mensen die je kent, terwijl opladen in je eentje vraagt om tijd weg van hen. Allebei hebben ze een plek, vaak op verschillende momenten van de dag."
    ),
    ("people_and_rest", "en"): (
        "You tend to recharge with people, while your 2 line needs unscheduled time alone and your Projector energy comes back through rest. Time with people can lift you, and quiet afterwards lets it settle."
    ),
    ("people_and_rest", "nl"): (
        "Je laadt meestal op met mensen, terwijl je 2e lijn ongeplande tijd voor jezelf nodig heeft en je energie als Projector terugkomt door rust. Tijd met mensen kan je energie geven en rust daarna laat alles bezinken."
    ),
}

LOCKED_PULL_SHORT = {
    ("plans_and_speaking", "en"): (
        "you like a clear plan, while Self-Projected Authority finds your direction in what you hear yourself say."
    ),
    ("plans_and_speaking", "nl"): (
        "je houdt van een duidelijk plan, terwijl Zelf-geprojecteerde autoriteit je richting vindt in wat je jezelf hoort zeggen."
    ),
    ("people_and_rest", "en"): (
        "you tend to recharge with people, while your 2 line and your Projector energy need quiet and rest."
    ),
    ("people_and_rest", "nl"): (
        "je laadt meestal op met mensen, terwijl je 2e lijn en je energie als Projector rust en stilte nodig hebben."
    ),
}

# Preview pull clauses from the mockups, used when the top pull theme matches.
LOCKED_PREVIEW_PULL = {
    ("plans_and_speaking", "en"): (
        "a plan settled early meets Self-Projected Authority, which finds your direction when you hear yourself speak."
    ),
    ("plans_and_speaking", "nl"): (
        "een plan dat vroeg vastligt samenkomt met Zelf-geprojecteerde autoriteit, die je richting vindt als je jezelf hoort praten."
    ),
    ("people_and_rest", "en"): (
        "recharging with people meets your 2 line and your Projector energy, which need quiet and rest."
    ),
    ("people_and_rest", "nl"): (
        "opladen met mensen samenkomt met je 2e lijn en je energie als Projector, die rust en stilte nodig hebben."
    ),
}

LOCKED_PREVIEW_REINFORCE = {
    ("quiet_time", "en", frozenset({"line2", "type:Projector"})): (
        "your 2 line, your Projector energy and recharging on your own all lean that way."
    ),
    ("quiet_time", "nl", frozenset({"line2", "type:Projector"})): (
        "je 2e lijn, je energie als Projector en opladen in je eentje gaan alle drie die kant op."
    ),
}


def lang_of(locale: str) -> str:
    return "nl" if locale == "nl" else "en"
