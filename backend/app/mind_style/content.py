"""Combined view fragments, English, Dutch, and Spanish.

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

TYPE_DISPLAY_ES = {
    "Generator": "Generador",
    "Manifesting Generator": "Generador Manifestante",
    "Projector": "Proyector",
    "Manifestor": "Manifestador",
    "Reflector": "Reflector",
}

LINE_NAMES_ES = {
    1: "Investigador",
    2: "Ermitaño",
    3: "Mártir",
    4: "Oportunista",
    5: "Hereje",
    6: "Modelo de Rol",
}

CENTER_DISPLAY_ES = {
    "Head": "Cabeza",
    "Ajna": "Ajna",
    "Throat": "Garganta",
    "G": "Centro G",
    "Heart": "Corazón",
    "Solar_Plexus": "Plexo Solar",
    "Sacral": "Sacral",
    "Spleen": "Bazo",
    "Root": "Raíz",
}

STRATEGY_DISPLAY_ES = {
    "Wait for the Invitation": "Esperar la invitación",
    "Wait for Invitation": "Esperar la invitación",
    "To Respond": "Esperar para responder",
    "Respond": "Esperar para responder",
    "Respond, then inform": "Responder y luego informar",
    "To Respond (then inform)": "Responder y luego informar",
    "To Inform": "Informar antes de actuar",
    "Inform": "Informar antes de actuar",
    "Wait a Lunar Cycle": "Esperar un ciclo lunar",
}

AUTHORITY_DISPLAY_ES = {
    "Emotional": "Autoridad Emocional (Plexo Solar)",
    "Emotional Authority": "Autoridad Emocional (Plexo Solar)",
    "Emotional (Solar Plexus)": "Autoridad Emocional (Plexo Solar)",
    "Sacral": "Autoridad Sacral",
    "Sacral Authority": "Autoridad Sacral",
    "Splenic": "Autoridad Esplénica (Bazo)",
    "Splenic Authority": "Autoridad Esplénica (Bazo)",
    "Ego": "Autoridad del Ego (Corazón)",
    "Ego Authority": "Autoridad del Ego (Corazón)",
    "Ego / Heart": "Autoridad del Ego (Corazón)",
    "Self-Projected": "Autoridad Autoproyectada",
    "Self-Projected Authority": "Autoridad Autoproyectada",
    "Mental": "Autoridad Mental (Entorno)",
    "Mental Authority": "Autoridad Mental (Entorno)",
    "Environment": "Autoridad Mental (Entorno)",
    "Lunar": "Autoridad Lunar (Ciclo lunar)",
    "Lunar Authority": "Autoridad Lunar (Ciclo lunar)",
    "None (Lunar Cycle)": "Autoridad Lunar (Ciclo lunar)",
}

DEFINITION_DISPLAY_ES = {
    "Single": "Definición simple",
    "Single Definition": "Definición simple",
    "Split": "Definición partida",
    "Split Definition": "Definición partida",
    "Triple Split": "Definición triple partida",
    "Triple Split Definition": "Definición triple partida",
    "Quadruple Split": "Definición cuádruple partida",
    "Quadruple Split Definition": "Definición cuádruple partida",
    "None (Reflector)": "Sin definición (Reflector)",
    "No Definition": "Sin definición (Reflector)",
    "None": "Sin definición (Reflector)",
}

VARIABLE_VALUE_ES = {
    "Appetite": "Apetito",
    "Taste": "Gusto",
    "Thirst": "Sed",
    "Touch": "Tacto",
    "Sound": "Sonido",
    "Light": "Luz",
    "Caves": "Cuevas",
    "Markets": "Mercados",
    "Workshops": "Talleres",
    "Mountains": "Montañas",
    "Valleys": "Valles",
    "Shores": "Costas",
    "Personal": "Personal",
    "Possibility": "Posibilidad",
    "Power": "Poder",
    "Wanting": "Deseo",
    "Probability": "Probabilidad",
    "Communion": "Comunión",
    "Fear": "Miedo",
    "Hope": "Esperanza",
    "Desire": "Deseo",
    "Need": "Necesidad",
    "Guilt": "Culpa",
    "Innocence": "Inocencia",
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
    "es": {
        "E": "Sueles recargar energía con personas.",
        "I": "Sueles recargar energía a solas.",
        "S": "Partes de lo que es real ahora.",
        "N": "Miras hacia lo que algo podría llegar a ser.",
        "T": "Sopesas las decisiones según la lógica y la equidad.",
        "F": "Sopesas las decisiones según las personas y los valores.",
        "J": "Te gusta tener un plan claro.",
        "P": "Te gusta mantener las opciones abiertas.",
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
    "es": {
        "E": "Con personas",
        "I": "A solas",
        "S": "Lo que es real ahora",
        "N": "Lo que algo podría llegar a ser",
        "T": "Lógica y equidad",
        "F": "Personas y valores",
        "J": "Un plan claro",
        "P": "Opciones abiertas",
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
    "es": {
        "E": "con personas",
        "I": "a solas",
        "S": "desde lo que es real ahora",
        "N": "hacia lo que algo podría llegar a ser",
        "T": "según la lógica",
        "F": "según las personas y los valores",
        "J": "con un plan claro",
        "P": "con las opciones abiertas",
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
    "es": {
        "source": "Tu carta + Estilo mental {letters}, elegido por ti",
        "heading": "Cómo encajan tu carta y tu Estilo mental",
        "chart_brief": "Tu carta, en resumen",
        "mind_brief": "Tu Estilo mental, en resumen",
        "portrait": "Tu retrato",
        "letters": "Cada letra con tu carta",
        "chart_line": "Tu carta: {parts}",
        "reinforce": "Dónde se refuerzan",
        "pull": "Dónde tiran en direcciones opuestas",
        "no_reinforce": "Tu carta y tu Estilo mental describen partes distintas de ti, y los bloques anteriores muestran cómo encajan.",
        "no_pull": "No destaca ninguna tensión clara entre tu carta y tu Estilo mental. Los bloques anteriores muestran cómo encajan.",
        "note": "Tu carta describe tu energía. Tu Estilo mental es cómo describes tu forma de pensar. Cada bloque anterior combina una pieza de tu carta con una de tus letras.",
        "preview_lead": "{theme} es donde tu carta y tu Estilo mental más coinciden:",
        "preview_pull": "Tiran en direcciones opuestas porque {short}",
        "para3_meet": "Ambos coinciden sobre todo en esto: {theme}.",
        "para3_pull": "Donde más tiran en direcciones opuestas es en {name}: {short}",
        "mind_brief_line": "{letters}: {notes}.",
        "portrait_mind": "Tu Estilo mental, {letters}, suma cómo te gusta pensar: {clauses}.",
        "neutral": "Tu carta y esta parte de tu Estilo mental conviven lado a lado, y cada una describe un aspecto diferente de ti.",
        "type": "Tipo",
        "profile": "Perfil",
        "decide": "Cómo decides",
        "definition": "Definición",
        "centers": "Centros abiertos",
        "motivation": "Motivación",
        "perspective": "Perspectiva",
        "environment": "Entorno",
        "line": "Línea {n}: {name}",
        "preview_label": "Cómo encajan",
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
    "es": {
        "Projector": "Tu tipo es Proyector, con un perfil {profile}.",
        "Generator": "Tu tipo es Generador, con un perfil {profile}.",
        "Manifesting Generator": "Tu tipo es Generador Manifestante, con un perfil {profile}.",
        "Manifestor": "Tu tipo es Manifestador, con un perfil {profile}.",
        "Reflector": "Tu tipo es Reflector, con un perfil {profile}.",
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
    "es": {
        "Projector": "Tus dones suelen mostrarse cuando alguien te invita, y piensas mejor con algo de espacio a tu alrededor.",
        "Generator": "Tu energía crece cuando respondes a lo que la vida pone frente a ti.",
        "Manifesting Generator": "Tu energía crece cuando respondes; después avanzas rápido y pruebas más de un camino.",
        "Manifestor": "Inicias cosas, e informar a las personas antes de actuar mantiene el camino despejado.",
        "Reflector": "Reflejas a las personas y los lugares que te rodean, y las grandes decisiones se aclaran a lo largo de un ciclo lunar.",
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
    "es": {
        "c1": "Tu línea 1 prefiere una base sólida antes de confiar en el terreno.",
        "c2": "Tu línea 2 necesita tiempo a solas y le va mejor cuando recibe una invitación.",
        "c3": "Tu línea 3 aprende probando, y lo que ocurre después puede ajustar el plan.",
        "c4": "Tu línea 4 abre puertas a través de personas que ya conoces.",
        "c5": "A tu línea 5 suelen pedirle una solución práctica.",
        "c6": "Tu línea 6 crece en capítulos, probando cosas al principio, dando un paso atrás para observarlas y viviendo después lo que aprendió.",
        "u1": "Tu línea 1 prefiere una base sólida antes de confiar en el terreno.",
        "u2": "Tu línea 2 necesita tiempo a solas y le va mejor cuando recibe una invitación.",
        "u3": "Tu línea 3 aprende probando, y lo que ocurre después puede ajustar el plan.",
        "u4": "Tu línea 4 abre puertas a través de personas que ya conoces,",
        "u4_alone": "Tu línea 4 abre puertas a través de personas que ya conoces.",
        "u5": "A tu línea 5 suelen pedirle una solución práctica.",
        "u6": "Tu línea 6 crece en capítulos, probando cosas al principio, dando un paso atrás para observarlas y viviendo después lo que aprendió.",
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
    "es": {
        "Self-Projected": "y con la Autoridad Autoproyectada tu dirección se aclara cuando te escuchas decirla en voz alta.",
        "Emotional": "y con la Autoridad Emocional tu claridad llega después de que tus emociones se han asentado.",
        "Sacral": "y con la Autoridad Sacral tu instinto da un sí o un no en el momento.",
        "Splenic": "y con la Autoridad Esplénica tu primera intuición sutil es tu guía.",
        "Ego": "y con la Autoridad del Ego decides según lo que puedes prometer con honestidad.",
        "Lunar": "y con la Autoridad Lunar las grandes decisiones se aclaran a lo largo de un mes.",
        "Mental": "y con la Autoridad Mental encuentras claridad conversando las decisiones con personas en quienes confías.",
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
    "es": {
        "Self-Projected": "Con la Autoridad Autoproyectada, tu dirección se aclara cuando te escuchas decirla en voz alta.",
        "Emotional": "Con la Autoridad Emocional, tu claridad llega después de que tus emociones se han asentado.",
        "Sacral": "Con la Autoridad Sacral, tu instinto da un sí o un no en el momento.",
        "Splenic": "Con la Autoridad Esplénica, tu primera intuición sutil es tu guía.",
        "Ego": "Con la Autoridad del Ego, decides según lo que puedes prometer con honestidad.",
        "Lunar": "Con la Autoridad Lunar, las grandes decisiones se aclaran a lo largo de un mes.",
        "Mental": "Con la Autoridad Mental, encuentras claridad conversando las decisiones con personas en quienes confías.",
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
    "es": {
        "INTJ": "En conjunto, te perciben como alguien que ve hacia dónde pueden ir las cosas, lo elabora con cuidado en silencio y espera el momento y las personas adecuadas antes de compartirlo.",
        "INTP": "En conjunto, te perciben como alguien que analiza las cosas en silencio, sigue una idea hasta donde lleve y deja margen para revisarla.",
        "ENTJ": "En conjunto, te perciben como alguien que ve el camino más largo, lo evalúa según la lógica y prefiere un plan claro que otras personas puedan seguir.",
        "ENTP": "En conjunto, te perciben como alguien que aporta ideas al grupo, pone a prueba lo que podría ser y prefiere mantener las opciones abiertas.",
        "INFJ": "En conjunto, te perciben como alguien que mira hacia adelante cuidando de las personas, lo elabora en silencio y lo comparte cuando llega el momento adecuado.",
        "INFP": "En conjunto, te perciben como alguien que se aferra a lo que importa, imagina lo que podría ser y necesita calma antes de compartirlo.",
        "ENFJ": "En conjunto, te perciben como alguien que reúne a las personas en torno a una dirección, atiende cómo se sienten y prefiere un siguiente paso claro.",
        "ENFP": "En conjunto, te perciben como alguien que aporta energía a las personas, ve lo que podría ser y se preocupa por cómo se sienten quienes participan.",
        "ISTJ": "En conjunto, te perciben como alguien que parte de lo que es real, lo comprueba con cuidado y prefiere un plan que se sostenga.",
        "ISFJ": "En conjunto, te perciben como alguien que nota lo que hace falta ahora, cuida de quienes participan y prefiere dejar las cosas acordadas con cuidado.",
        "ESTJ": "En conjunto, te perciben como alguien que trabaja a partir de los hechos, decide según lo que es justo y prefiere un plan claro.",
        "ESFJ": "En conjunto, te perciben como alguien que se mantiene cerca de las personas, nota lo que hace falta ahora y prefiere acuerdos que cuiden de todo el mundo.",
        "ISTP": "En conjunto, te perciben como alguien que observa lo que es real, lo resuelve a solas y mantiene las opciones abiertas hasta que el momento lo pide.",
        "ISFP": "En conjunto, te perciben como alguien que permanece cerca de lo que es real, lo sopesa según lo que importa y deja espacio para elegir.",
        "ESTP": "En conjunto, te perciben como alguien que responde a lo que ocurre ahora, piensa con agilidad junto a otras personas y mantiene las opciones abiertas.",
        "ESFP": "En conjunto, te perciben como alguien que aporta calidez al momento, percibe lo que necesitan las personas y disfruta teniendo espacio para responder.",
    },
}


def _frag(en: str, nl: str, es: str) -> dict:
    return {"en": en, "nl": nl, "es": es}


# Letter block fragments keyed by letter and mechanic. Role is chosen by the engine.
# Primary fragments include the letter note as the first sentence, matching the examples.
LETTER_FRAGMENTS: dict[str, dict[str, dict]] = {
    "I": {
        "line2": _frag(
            "You tend to recharge on your own, and much of your chart values the same quiet. Your 2 line needs time alone,",
            "Je laadt meestal in je eentje op, en veel van je chart hecht aan dezelfde rust. Je 2e lijn heeft tijd voor jezelf nodig,",
            "Sueles recargar energía a solas, y gran parte de tu carta valora esa misma calma. Tu línea 2 necesita tiempo a solas,"
        ),
        "type:Projector": _frag(
            "and as a Projector you do your best work where you are recognised and invited, so waiting for the right invitation leaves room for that quiet.",
            "en als Projector doe je je beste werk waar je wordt erkend en uitgenodigd, dus wachten op de juiste uitnodiging laat ruimte voor die rust.",
            "y con tu tipo Proyector trabajas mejor donde te reconocen e invitan, así que esperar la invitación adecuada deja espacio para esa calma."
        ),
        "type:Reflector": _frag(
            "As a Reflector, time away from the room lets you feel what is yours, which sits well with recharging on your own.",
            "Als Reflector laat tijd weg uit de drukte je voelen wat van jou is, en dat past bij opladen in je eentje.",
            "Con tu tipo Reflector, pasar tiempo lejos del ambiente te deja sentir qué es tuyo, lo que encaja bien con recargar energía a solas."
        ),
        "env:Mountains": _frag(
            "Mountains, your Environment, adds height and distance from the crowd.",
            "Bergen, je omgeving, geeft je hoogte en afstand tot de menigte.",
            "Montañas, tu Entorno, aporta altura y distancia de la multitud."
        ),
        "env:Caves": _frag(
            "Caves, your Environment, adds a closed, quiet place away from the crowd.",
            "Grotten, je omgeving, geeft een afgesloten, rustige plek weg van de menigte.",
            "Cuevas, tu Entorno, aporta un lugar cerrado y tranquilo, lejos de la multitud."
        ),
        "env:Valleys": _frag(
            "Valleys, your Environment, adds a sheltered place with some distance from the bustle.",
            "Valleien, je omgeving, geeft een beschutte plek met wat afstand tot de drukte.",
            "Valles, tu Entorno, aporta un lugar resguardado con algo de distancia del ajetreo."
        ),
        "env:Shores": _frag(
            "Shores, your Environment, adds a place at the edge, with room to step back from the crowd.",
            "Kusten, je omgeving, geeft een plek aan de rand, met ruimte om een stap terug te doen van de menigte.",
            "Costas, tu Entorno, aporta un lugar en la orilla, con espacio para tomar distancia de la multitud."
        ),
        "env:Workshops": _frag(
            "Workshops, your Environment, is a place to work with focus, which can sit beside quiet time on your own.",
            "Werkplaatsen, je omgeving, is een plek om gericht te werken, en dat kan naast rustige tijd in je eentje staan.",
            "Talleres, tu Entorno, es un espacio para trabajar con concentración, que puede convivir con tus momentos de calma a solas."
        ),
        "env:Markets": _frag(
            "Markets, your Environment, brings movement and people, so quiet time on your own is worth protecting around that.",
            "Markten, je omgeving, brengt beweging en mensen, dus rustige tijd in je eentje is het waard om daaromheen te beschermen.",
            "Mercados, tu Entorno, trae movimiento y personas, así que vale la pena proteger tus momentos de calma a solas alrededor de eso."
        ),
        "definition:Single": _frag(
            "With Single Definition, you can work things out in your own company, which fits recharging on your own.",
            "Met Enkelvoudige definitie kun je dingen in je eigen gezelschap uitwerken, en dat past bij opladen in je eentje.",
            "Con Definición simple, puedes resolver las cosas en tu propia compañía, lo que encaja con recargar energía a solas."
        ),
        "authority:Self-Projected": _frag(
            "With Self-Projected Authority, clarity comes from hearing yourself speak, so a short talk with someone you trust can sit alongside your quiet time.",
            "Met Zelf-geprojecteerde autoriteit komt helderheid als je jezelf hardop hoort praten, dus een kort gesprek met iemand die je vertrouwt kan naast je rustige tijd staan.",
            "Con la Autoridad Autoproyectada, la claridad llega al escucharte hablar, así que una charla breve con alguien en quien confías puede convivir con tus momentos de calma."
        ),
        "authority:Emotional": _frag(
            "With Emotional Authority, your feelings settle over time, and quiet on your own can give that settling room.",
            "Met Emotionele autoriteit komt je gevoel met de tijd tot rust, en rust in je eentje kan die rust ruimte geven.",
            "Con la Autoridad Emocional, tus emociones se asientan con el tiempo, y la calma a solas puede dar espacio a ese proceso."
        ),
        "authority:Sacral": _frag(
            "With Sacral Authority, your gut answers in the moment, and quiet on your own can make that answer easier to hear.",
            "Met Sacrale autoriteit reageert je onderbuik in het moment, en rust in je eentje kan die reactie makkelijker hoorbaar maken.",
            "Con la Autoridad Sacral, tu instinto responde en el momento, y la calma a solas puede hacer esa respuesta más fácil de escuchar."
        ),
        "authority:Splenic": _frag(
            "With Splenic Authority, your first quiet sense is quick, and time on your own can help you notice it.",
            "Met Milt-autoriteit is je eerste stille ingeving snel, en tijd in je eentje kan helpen om die op te merken.",
            "Con la Autoridad Esplénica, tu primera intuición sutil es rápida, y pasar tiempo a solas puede ayudarte a percibirla."
        ),
        "authority:Ego": _frag(
            "With Ego Authority, you decide by what you can honestly promise, and quiet on your own can help you hear that promise.",
            "Met Ego-autoriteit beslis je op wat je eerlijk kunt beloven, en rust in je eentje kan helpen om die belofte te horen.",
            "Con la Autoridad del Ego, decides según lo que puedes prometer con honestidad, y la calma a solas puede ayudarte a escuchar esa promesa."
        ),
        "authority:Lunar": _frag(
            "With Lunar Authority, big choices get clear over a month, and quiet on your own gives that sampling room.",
            "Met Maan-autoriteit worden grote keuzes helder in de loop van een maand, en rust in je eentje geeft dat uitproberen ruimte.",
            "Con la Autoridad Lunar, las grandes decisiones se aclaran a lo largo de un mes, y la calma a solas da espacio para ir probándolas."
        ),
        "authority:Mental": _frag(
            "With Mental Authority, talking choices through with people you trust sits beside the quiet you need on your own.",
            "Met Mentale autoriteit staat keuzes bespreken met mensen die je vertrouwt naast de rust die je in je eentje nodig hebt.",
            "Con la Autoridad Mental, conversar las decisiones con personas en quienes confías convive con la calma que necesitas a solas."
        ),
        "line4": _frag(
            "Your 4 line leans the other way a little, because its doors open through people you know, so time with them belongs in the picture too.",
            "Je 4e lijn gaat een beetje de andere kant op, omdat de deuren van die lijn opengaan via mensen die je kent, dus tijd met hen hoort er ook bij.",
            "Tu línea 4 se inclina un poco hacia el otro lado, porque sus puertas se abren a través de personas que conoces, así que pasar tiempo con ellas también tiene su lugar."
        ),
        "line6": _frag(
            "Your 6 line grows in chapters, and quiet on your own can be part of the step back where a chapter settles.",
            "Je 6e lijn groeit in hoofdstukken, en rust in je eentje kan deel zijn van de stap terug waarin een hoofdstuk bezinkt.",
            "Tu línea 6 crece en capítulos, y la calma a solas puede ser parte del paso atrás en el que una etapa se asienta."
        ),
    },
    "E": {
        "line4": _frag(
            "You tend to recharge with people. Your 4 line finds doors through people you already know, so time with them can also be where your energy comes back.",
            "Je laadt meestal op met mensen. Je 4e lijn vindt deuren via mensen die je al kent, dus tijd met hen kan ook de plek zijn waar je energie terugkomt.",
            "Sueles recargar energía con personas. Tu línea 4 abre puertas a través de personas que ya conoces, así que el tiempo con ellas también puede devolverte la energía."
        ),
        "type:Generator": _frag(
            "As a Generator, your energy builds when you respond, and time with people can be part of what you respond to.",
            "Als Generator bouwt je energie op als je reageert, en tijd met mensen kan deel zijn van waar je op reageert.",
            "Con tu tipo Generador, tu energía crece cuando respondes, y el tiempo con personas puede ser parte de aquello a lo que respondes."
        ),
        "type:Manifesting Generator": _frag(
            "As a Manifesting Generator, you move quickly once you respond, and time with people can sit inside that pace if you also leave room to recover.",
            "Als Manifesting Generator schakel je snel zodra je reageert, en tijd met mensen kan in dat tempo passen als je ook ruimte laat om bij te komen.",
            "Con tu tipo Generador Manifestante, avanzas rápido una vez que respondes, y el tiempo con personas puede encajar en ese ritmo si también dejas espacio para recuperarte."
        ),
        "line2": _frag(
            "You tend to recharge with people. Your 2 line needs unscheduled time alone, where its gifts settle, so time with people and time on your own both belong in your week.",
            "Je laadt meestal op met mensen. Je 2e lijn heeft ongeplande tijd voor jezelf nodig, waarin de gaven van die lijn bezinken, dus tijd met mensen en tijd voor jezelf horen allebei in je week.",
            "Sueles recargar energía con personas. Tu línea 2 necesita tiempo a solas sin planificar, donde sus dones se asientan, así que tanto el tiempo con personas como el tiempo a solas tienen cabida en tu semana."
        ),
        "type:Projector": _frag(
            "As a Projector, your energy comes back through rest, so notice how much rest you need after a lively day with people.",
            "Als Projector komt je energie terug door rust, dus let erop hoeveel rust je nodig hebt na een levendige dag met mensen.",
            "Con tu tipo Proyector, tu energía se recupera descansando, así que observa cuánto descanso necesitas tras un día animado con personas."
        ),
        "type:Reflector": _frag(
            "As a Reflector, the room colours your mood, so notice how you feel after time away from it.",
            "Als Reflector kleurt de ruimte je stemming, dus let erop hoe je je voelt nadat je er even weg bent geweest.",
            "Con tu tipo Reflector, el ambiente tiñe tu estado de ánimo, así que observa cómo te sientes después de alejarte un rato de él."
        ),
        "definition:Split": _frag(
            "With Split Definition, other people can help link what feels separate in you, which can sit beside recharging with people.",
            "Met Gespleten definitie kunnen andere mensen helpen verbinden wat in jou gescheiden voelt, en dat kan naast opladen met mensen staan.",
            "Con Definición partida, otras personas pueden ayudar a enlazar lo que sientes por separado en ti, lo que puede convivir con recargar energía con personas."
        ),
    },
    "S": {
        "line1": _frag(
            "You start from what is real now. Your 1 line likes a solid base, so checking one fact in front of you can make the next step feel steady.",
            "Je begint bij wat er nu is. Je 1e lijn houdt van een stevige basis, dus één feit voor je controleren kan de volgende stap stevig laten voelen.",
            "Partes de lo que es real ahora. Tu línea 1 prefiere una base sólida, así que comprobar un dato frente a ti puede dar firmeza al siguiente paso."
        ),
        "line3": _frag(
            "You start from what is real now. Your 3 line learns by trying, so a real try can show what actually works.",
            "Je begint bij wat er nu is. Je 3e lijn leert door te proberen, dus een echte poging kan laten zien wat echt werkt.",
            "Partes de lo que es real ahora. Tu línea 3 aprende probando, así que un intento real puede mostrar qué funciona de verdad."
        ),
        "authority:Sacral": _frag(
            "With Sacral Authority, your gut yes or no in the moment is part of what is real now.",
            "Met Sacrale autoriteit is je ja of nee uit je onderbuik, in het moment, deel van wat er nu is.",
            "Con la Autoridad Sacral, el sí o el no de tu instinto en el momento forma parte de lo que es real ahora."
        ),
        "authority:Splenic": _frag(
            "With Splenic Authority, your first quiet sense is one of the facts worth noticing.",
            "Met Milt-autoriteit is je eerste stille ingeving een van de feiten die het opmerken waard zijn.",
            "Con la Autoridad Esplénica, tu primera intuición sutil es uno de los datos que vale la pena notar."
        ),
        "authority:Emotional": _frag(
            "With Emotional Authority, what is real now includes how your feelings settle over the day.",
            "Met Emotionele autoriteit hoort bij wat er nu is ook hoe je gevoel in de loop van de dag tot rust komt.",
            "Con la Autoridad Emocional, lo que es real ahora incluye cómo se asientan tus emociones a lo largo del día."
        ),
        "authority:Self-Projected": _frag(
            "With Self-Projected Authority, hearing yourself speak can show what is real for you now.",
            "Met Zelf-geprojecteerde autoriteit kan jezelf horen praten laten zien wat nu voor jou echt is.",
            "Con la Autoridad Autoproyectada, escucharte hablar puede mostrar qué es real para ti ahora."
        ),
        "authority:Ego": _frag(
            "With Ego Authority, what you can honestly promise is part of what is real now.",
            "Met Ego-autoriteit is wat je eerlijk kunt beloven deel van wat er nu is.",
            "Con la Autoridad del Ego, lo que puedes prometer con honestidad forma parte de lo que es real ahora."
        ),
        "authority:Lunar": _frag(
            "With Lunar Authority, what is real now can change as you sample a choice across a month.",
            "Met Maan-autoriteit kan wat er nu is veranderen terwijl je een keuze een maand lang uitprobeert.",
            "Con la Autoridad Lunar, lo que es real ahora puede cambiar mientras vas probando una decisión a lo largo de un mes."
        ),
        "authority:Mental": _frag(
            "With Mental Authority, talking with people you trust can show what is real now.",
            "Met Mentale autoriteit kan praten met mensen die je vertrouwt laten zien wat er nu is.",
            "Con la Autoridad Mental, conversar con personas en quienes confías puede mostrar qué es real ahora."
        ),
        "line5": _frag(
            "Your 5 line is often asked for a practical fix, so what is real now can be the problem in front of you.",
            "Je 5e lijn wordt vaak gevraagd om een praktische oplossing, dus wat er nu is kan het probleem voor je zijn.",
            "A tu línea 5 suelen pedirle una solución práctica, así que lo que es real ahora puede ser el problema que tienes delante."
        ),
        "type:Generator": _frag(
            "As a Generator, what is real now often arrives as something to respond to.",
            "Als Generator komt wat er nu is vaak als iets om op te reageren.",
            "Con tu tipo Generador, lo que es real ahora suele llegar como algo a lo que responder."
        ),
        "open:Head": _frag(
            "Your open Head can soak up other people's questions, so it helps to notice which facts in front of you are yours.",
            "Je open Hoofd kan de vragen van andere mensen overnemen, dus het helpt om te merken welke feiten voor je van jou zijn.",
            "Tu Cabeza abierta puede absorber las preguntas de otras personas, así que ayuda observar cuáles de los datos frente a ti son realmente tuyos."
        ),
    },
    "N": {
        "motivation:Hope": _frag(
            "You look at what something could become. Hope, your Motivation, moves toward what could get better, so your eye for possibilities has a natural home in your chart.",
            "Je kijkt naar wat iets kan worden. Hoop, je motivatie, beweegt naar wat beter kan worden, dus je oog voor mogelijkheden heeft een natuurlijke plek in je chart.",
            "Miras hacia lo que algo podría llegar a ser. Esperanza, tu Motivación, avanza hacia lo que podría mejorar, así que tu facilidad para ver posibilidades tiene un lugar natural en tu carta."
        ),
        "motivation:Fear": _frag(
            "You look at what something could become. Fear, your Motivation, watches what could go wrong, so it helps to let the possible future sit beside that watchfulness.",
            "Je kijkt naar wat iets kan worden. Angst, je motivatie, let op wat mis kan gaan, dus het helpt om de mogelijke toekomst naast die waakzaamheid te laten staan.",
            "Miras hacia lo que algo podría llegar a ser. Miedo, tu Motivación, observa lo que podría salir mal, así que ayuda dejar que el futuro posible conviva con esa atención."
        ),
        "motivation:Desire": _frag(
            "You look at what something could become. Desire, your Motivation, moves toward what you want, so the future you picture is worth checking against that want.",
            "Je kijkt naar wat iets kan worden. Verlangen, je motivatie, beweegt naar wat je wilt, dus de toekomst die je voor je ziet is het waard om aan dat verlangen te toetsen.",
            "Miras hacia lo que algo podría llegar a ser. Deseo, tu Motivación, avanza hacia lo que quieres, así que conviene contrastar el futuro que imaginas con ese deseo."
        ),
        "motivation:Need": _frag(
            "You look at what something could become. Need, your Motivation, moves toward what is required, so a future picture can start from what is needed.",
            "Je kijkt naar wat iets kan worden. Behoefte, je motivatie, beweegt naar wat nodig is, dus een beeld van de toekomst kan beginnen bij wat nodig is.",
            "Miras hacia lo que algo podría llegar a ser. Necesidad, tu Motivación, avanza hacia lo que hace falta, así que imaginar el futuro puede partir de lo que se necesita."
        ),
        "motivation:Guilt": _frag(
            "You look at what something could become. Guilt, your Motivation, notices what was missed, so looking ahead can include what you want to put right.",
            "Je kijkt naar wat iets kan worden. Schuldgevoel, je motivatie, merkt op wat gemist werd, dus vooruitkijken kan meenemen wat je recht wilt zetten.",
            "Miras hacia lo que algo podría llegar a ser. Culpa, tu Motivación, percibe lo que se pasó por alto, así que mirar hacia adelante puede incluir lo que quieres corregir."
        ),
        "motivation:Innocence": _frag(
            "You look at what something could become. Innocence, your Motivation, meets things freshly, so a future picture can stay open rather than fixed.",
            "Je kijkt naar wat iets kan worden. Onschuld, je motivatie, ontmoet dingen fris, dus een beeld van de toekomst mag open blijven in plaats van vast te liggen.",
            "Miras hacia lo que algo podría llegar a ser. Inocencia, tu Motivación, se acerca a las cosas con frescura, así que la imagen del futuro puede mantenerse abierta en vez de rígida."
        ),
        "line6": _frag(
            "You look at what something could become. Your 6 line grows in chapters, trying things early, stepping back to look at them, and later living what it learned, so your eye for what could be has time to mature.",
            "Je kijkt naar wat iets kan worden. Je 6e lijn groeit in hoofdstukken: vroeg dingen proberen, een stap terug doen om ernaar te kijken, en later leven wat die leerde. Zo krijgt je oog voor wat kan worden de tijd om te rijpen.",
            "Miras hacia lo que algo podría llegar a ser. Tu línea 6 crece en capítulos, probando cosas al principio, dando un paso atrás para observarlas y viviendo después lo que aprendió, así que tu mirada hacia lo posible tiene tiempo de madurar."
        ),
        "perspective:Wanting": _frag(
            "Wanting, your Perspective, looks at what you and others want, which gives the future you picture a second thing to weigh.",
            "Verlangen, je perspectief, kijkt naar wat jij en anderen willen, en dat geeft de toekomst die je voor je ziet iets extra's om te wegen.",
            "Deseo, tu Perspectiva, se fija en lo que tú y otras personas quieren, lo que da un segundo elemento a sopesar en el futuro que imaginas."
        ),
        "perspective:Personal": _frag(
            "Personal, your Perspective, looks from your own standpoint, so the future you picture is worth checking as yours.",
            "Persoonlijk, je perspectief, kijkt vanuit je eigen standpunt, dus de toekomst die je voor je ziet is het waard om als de jouwe te toetsen.",
            "Personal, tu Perspectiva, mira desde tu propio punto de vista, así que vale la pena confirmar que el futuro que imaginas es realmente tuyo."
        ),
        "perspective:Possibility": _frag(
            "Possibility, your Perspective, already looks at what could open, which sits close to looking at what something could become.",
            "Mogelijkheid, je perspectief, kijkt al naar wat open kan gaan, en dat ligt dicht bij kijken naar wat iets kan worden.",
            "Posibilidad, tu Perspectiva, ya observa lo que podría abrirse, lo que está muy cerca de mirar hacia lo que algo podría llegar a ser."
        ),
        "perspective:Power": _frag(
            "Power, your Perspective, looks at where influence sits, which gives the future you picture a practical edge.",
            "Kracht, je perspectief, kijkt waar invloed zit, en dat geeft de toekomst die je voor je ziet een praktische kant.",
            "Poder, tu Perspectiva, observa dónde reside la influencia, lo que aporta un matiz práctico al futuro que imaginas."
        ),
        "perspective:Probability": _frag(
            "Probability, your Perspective, looks at what is likely, which can steady the future you picture.",
            "Waarschijnlijkheid, je perspectief, kijkt naar wat waarschijnlijk is, en dat kan de toekomst die je voor je ziet steviger maken.",
            "Probabilidad, tu Perspectiva, observa qué es más probable, lo que puede dar firmeza al futuro que imaginas."
        ),
        "perspective:Communion": _frag(
            "Communion, your Perspective, looks through shared feeling, which colours the future you picture.",
            "Verbinding, je perspectief, kijkt via gedeeld gevoel, en dat kleurt de toekomst die je voor je ziet.",
            "Comunión, tu Perspectiva, mira a través del sentir compartido, lo que tiñe el futuro que imaginas."
        ),
        "line1": _frag(
            "Your 1 line likes a solid base, so the bigger picture gets steadier with one checked fact.",
            "Je 1e lijn houdt van een stevige basis, dus het grotere geheel wordt steviger met één gecontroleerd feit.",
            "Tu línea 1 prefiere una base sólida, así que la visión más amplia gana firmeza con un dato comprobado."
        ),
        "open:Head": _frag(
            "Your open Head can soak up other people's questions, so it helps to notice which future you are picturing is yours.",
            "Je open Hoofd kan de vragen van andere mensen overnemen, dus het helpt om te merken welke toekomst je voor je ziet, en of die van jou is.",
            "Tu Cabeza abierta puede absorber las preguntas de otras personas, así que ayuda observar cuál de los futuros que imaginas es tuyo."
        ),
    },
    "T": {
        "authority:Self-Projected": _frag(
            "You weigh choices by logic and fairness. With Self-Projected Authority, your yes shows up when you hear yourself talk it out in the right company, so explaining your reasoning out loud can show you whether it holds.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Zelf-geprojecteerde autoriteit verschijnt je ja als je jezelf hoort praten in het juiste gezelschap, dus je redenering hardop uitleggen kan je laten horen of die klopt.",
            "Sopesas las decisiones según la lógica y la equidad. Con la Autoridad Autoproyectada, tu sí aparece cuando te escuchas expresarlo en la compañía adecuada, así que explicar tu razonamiento en voz alta te muestra si se sostiene."
        ),
        "authority:Emotional": _frag(
            "You weigh choices by logic and fairness. With Emotional Authority, your feelings over the day add information that logic alone can miss.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Emotionele autoriteit voegt je gevoel in de loop van de dag informatie toe die logica alleen kan missen.",
            "Sopesas las decisiones según la lógica y la equidad. Con la Autoridad Emocional, lo que sientes a lo largo del día añade información que la lógica por sí misma puede pasar por alto."
        ),
        "authority:Sacral": _frag(
            "You weigh choices by logic and fairness. With Sacral Authority, your gut yes or no in the moment is worth hearing beside the reasoning.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Sacrale autoriteit is je ja of nee uit je onderbuik in het moment het waard om naast de redenering te horen.",
            "Sopesas las decisiones según la lógica y la equidad. Con la Autoridad Sacral, vale la pena escuchar el sí o el no de tu instinto en el momento junto a tu razonamiento."
        ),
        "authority:Splenic": _frag(
            "You weigh choices by logic and fairness. With Splenic Authority, your first quiet sense can sit beside the logic you trust.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Milt-autoriteit kan je eerste stille ingeving naast de logica staan die je vertrouwt.",
            "Sopesas las decisiones según la lógica y la equidad. Con la Autoridad Esplénica, tu primera intuición sutil puede convivir con la lógica en la que confías."
        ),
        "authority:Ego": _frag(
            "You weigh choices by logic and fairness. With Ego Authority, what you can honestly promise is part of a fair decision.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Ego-autoriteit is wat je eerlijk kunt beloven deel van een eerlijk besluit.",
            "Sopesas las decisiones según la lógica y la equidad. Con la Autoridad del Ego, lo que puedes prometer con honestidad forma parte de una decisión justa."
        ),
        "authority:Lunar": _frag(
            "You weigh choices by logic and fairness. With Lunar Authority, a big choice gets clearer over a month, so the logic can stay open while you sample.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Maan-autoriteit wordt een grote keuze helderder in de loop van een maand, dus de logica mag open blijven terwijl je uitprobeert.",
            "Sopesas las decisiones según la lógica y la equidad. Con la Autoridad Lunar, una gran decisión se aclara a lo largo de un mes, así que la lógica puede permanecer abierta mientras vas probando."
        ),
        "authority:Mental": _frag(
            "You weigh choices by logic and fairness. With Mental Authority, talking the reasoning through with people you trust can show whether it holds.",
            "Je weegt keuzes af op logica en eerlijkheid. Met Mentale autoriteit kan de redenering bespreken met mensen die je vertrouwt laten zien of die klopt.",
            "Sopesas las decisiones según la lógica y la equidad. Con la Autoridad Mental, conversar tu razonamiento con personas en quienes confías puede mostrar si se sostiene."
        ),
        "perspective:Wanting": _frag(
            "Wanting, your Perspective, also sees what you and others want, which gives your logic a second thing to weigh.",
            "Verlangen, je perspectief, ziet ook wat jij en anderen willen, en dat is iets extra's wat je logica kan meewegen.",
            "Deseo, tu Perspectiva, también ve lo que tú y otras personas quieren, lo que da a tu lógica un segundo factor para sopesar."
        ),
        "perspective:Personal": _frag(
            "Personal, your Perspective, looks from your own standpoint, which gives your logic a clear place to start.",
            "Persoonlijk, je perspectief, kijkt vanuit je eigen standpunt, en dat geeft je logica een duidelijk beginpunt.",
            "Personal, tu Perspectiva, mira desde tu propio punto de vista, lo que ofrece a tu lógica un punto de partida claro."
        ),
        "perspective:Possibility": _frag(
            "Possibility, your Perspective, looks at what could open, which gives your logic more than one path to weigh.",
            "Mogelijkheid, je perspectief, kijkt naar wat open kan gaan, en dat geeft je logica meer dan één weg om te wegen.",
            "Posibilidad, tu Perspectiva, observa lo que podría abrirse, lo que da a tu lógica más de un camino para evaluar."
        ),
        "perspective:Power": _frag(
            "Power, your Perspective, looks at where influence sits, which gives your logic a practical check.",
            "Kracht, je perspectief, kijkt waar invloed zit, en dat geeft je logica een praktische toets.",
            "Poder, tu Perspectiva, observa dónde reside la influencia, lo que aporta a tu lógica una comprobación práctica."
        ),
        "perspective:Probability": _frag(
            "Probability, your Perspective, looks at what is likely, which sits close to weighing by logic.",
            "Waarschijnlijkheid, je perspectief, kijkt naar wat waarschijnlijk is, en dat ligt dicht bij wegen op logica.",
            "Probabilidad, tu Perspectiva, observa qué es más probable, lo que está muy cerca de sopesar según la lógica."
        ),
        "perspective:Communion": _frag(
            "Communion, your Perspective, looks through shared feeling, which gives your logic something human to weigh.",
            "Verbinding, je perspectief, kijkt via gedeeld gevoel, en dat geeft je logica iets menselijks om mee te wegen.",
            "Comunión, tu Perspectiva, mira a través del sentir compartido, lo que da a tu lógica un factor humano que considerar."
        ),
        "definition:Single": _frag(
            "With Single Definition, you can follow a line of reasoning in your own company.",
            "Met Enkelvoudige definitie kun je een redenering in je eigen gezelschap volgen.",
            "Con Definición simple, puedes seguir una línea de razonamiento en tu propia compañía."
        ),
        "line1": _frag(
            "Your 1 line likes a solid base, so one checked fact can support the logic.",
            "Je 1e lijn houdt van een stevige basis, dus één gecontroleerd feit kan de logica steunen.",
            "Tu línea 1 prefiere una base sólida, así que un dato comprobado puede respaldar la lógica."
        ),
        "open:Solar_Plexus": _frag(
            "Your open Solar Plexus picks up feelings around you, so it helps to notice which feeling is yours before you weigh the choice.",
            "Je open Solar Plexus neemt gevoelens om je heen op, dus het helpt om te merken welk gevoel van jou is voordat je de keuze weegt.",
            "Tu Plexo Solar abierto capta las emociones a tu alrededor, así que ayuda observar qué sentimiento es tuyo antes de sopesar la decisión."
        ),
    },
    "F": {
        "authority:Self-Projected": _frag(
            "You weigh choices by people and values. With Self-Projected Authority, hearing yourself say what matters can show whether the choice fits.",
            "Je weegt keuzes af op mensen en waarden. Met Zelf-geprojecteerde autoriteit kan jezelf horen zeggen wat belangrijk is laten zien of de keuze past.",
            "Sopesas las decisiones según las personas y los valores. Con la Autoridad Autoproyectada, escucharte decir lo que te importa puede mostrar si la decisión encaja."
        ),
        "authority:Emotional": _frag(
            "You weigh choices by people and values. With Emotional Authority, how you feel about the people involved settles over time.",
            "Je weegt keuzes af op mensen en waarden. Met Emotionele autoriteit komt hoe je je voelt over de betrokkenen met de tijd tot rust.",
            "Sopesas las decisiones según las personas y los valores. Con la Autoridad Emocional, lo que sientes hacia las personas implicadas se asienta con el tiempo."
        ),
        "authority:Sacral": _frag(
            "You weigh choices by people and values. With Sacral Authority, your gut response is part of whether the choice fits what matters.",
            "Je weegt keuzes af op mensen en waarden. Met Sacrale autoriteit is je reactie uit je onderbuik mede bepalend voor of de keuze past bij wat belangrijk is.",
            "Sopesas las decisiones según las personas y los valores. Con la Autoridad Sacral, la respuesta de tu instinto influye en si la decisión encaja con lo que te importa."
        ),
        "authority:Splenic": _frag(
            "You weigh choices by people and values. With Splenic Authority, your first quiet sense can show whether a choice sits well with what you value.",
            "Je weegt keuzes af op mensen en waarden. Met Milt-autoriteit kan je eerste stille ingeving laten zien of een keuze past bij wat je waardeert.",
            "Sopesas las decisiones según las personas y los valores. Con la Autoridad Esplénica, tu primera intuición sutil puede mostrar si una decisión armoniza con lo que valoras."
        ),
        "authority:Ego": _frag(
            "You weigh choices by people and values. With Ego Authority, what you can honestly promise to the people involved is part of the choice.",
            "Je weegt keuzes af op mensen en waarden. Met Ego-autoriteit is wat je de betrokkenen eerlijk kunt beloven deel van de keuze.",
            "Sopesas las decisiones según las personas y los valores. Con la Autoridad del Ego, lo que puedes prometer con honestidad a las personas implicadas forma parte de la decisión."
        ),
        "authority:Lunar": _frag(
            "You weigh choices by people and values. With Lunar Authority, a big choice involving people gets clearer over a month.",
            "Je weegt keuzes af op mensen en waarden. Met Maan-autoriteit wordt een grote keuze die mensen raakt helderder in de loop van een maand.",
            "Sopesas las decisiones según las personas y los valores. Con la Autoridad Lunar, una gran decisión que afecta a otras personas se aclara a lo largo de un mes."
        ),
        "authority:Mental": _frag(
            "You weigh choices by people and values. With Mental Authority, talking it through with people you trust is already part of how you decide.",
            "Je weegt keuzes af op mensen en waarden. Met Mentale autoriteit is het bespreken met mensen die je vertrouwt al deel van hoe je besluit.",
            "Sopesas las decisiones según las personas y los valores. Con la Autoridad Mental, conversarlo con personas en quienes confías ya forma parte de cómo decides."
        ),
        "line4": _frag(
            "Your 4 line finds doors through people you know, so notice who among them is part of the choice.",
            "Je 4e lijn vindt deuren via mensen die je kent, dus let erop wie van hen deel is van de keuze.",
            "Tu línea 4 abre puertas a través de personas que conoces, así que observa quiénes de ellas forman parte de la decisión."
        ),
        "perspective:Wanting": _frag(
            "Wanting, your Perspective, sees what you and others want, which sits close to weighing by people and values.",
            "Verlangen, je perspectief, ziet wat jij en anderen willen, en dat ligt dicht bij wegen op mensen en waarden.",
            "Deseo, tu Perspectiva, ve lo que tú y otras personas quieren, lo que está muy cerca de sopesar según las personas y los valores."
        ),
        "perspective:Personal": _frag(
            "Personal, your Perspective, starts from your own standpoint, so it helps to also ask what the people involved need.",
            "Persoonlijk, je perspectief, begint bij je eigen standpunt, dus het helpt om ook te vragen wat de betrokkenen nodig hebben.",
            "Personal, tu Perspectiva, parte de tu propio punto de vista, así que ayuda preguntar también qué necesitan las personas implicadas."
        ),
        "perspective:Possibility": _frag(
            "Possibility, your Perspective, looks at what could open for the people involved.",
            "Mogelijkheid, je perspectief, kijkt naar wat open kan gaan voor de betrokkenen.",
            "Posibilidad, tu Perspectiva, observa lo que podría abrirse para las personas implicadas."
        ),
        "perspective:Power": _frag(
            "Power, your Perspective, looks at where influence sits among the people involved.",
            "Kracht, je perspectief, kijkt waar invloed zit bij de betrokkenen.",
            "Poder, tu Perspectiva, observa dónde reside la influencia entre las personas implicadas."
        ),
        "perspective:Probability": _frag(
            "Probability, your Perspective, looks at what is likely for the people involved.",
            "Waarschijnlijkheid, je perspectief, kijkt naar wat waarschijnlijk is voor de betrokkenen.",
            "Probabilidad, tu Perspectiva, observa qué es más probable para las personas implicadas."
        ),
        "perspective:Communion": _frag(
            "Communion, your Perspective, looks through shared feeling, which sits close to weighing by people and values.",
            "Verbinding, je perspectief, kijkt via gedeeld gevoel, en dat ligt dicht bij wegen op mensen en waarden.",
            "Comunión, tu Perspectiva, mira a través del sentir compartido, lo que está muy cerca de sopesar según las personas y los valores."
        ),
        "open:Solar_Plexus": _frag(
            "Your open Solar Plexus picks up feelings around you, so it helps to notice which feeling is yours when you weigh people and values.",
            "Je open Solar Plexus neemt gevoelens om je heen op, dus het helpt om te merken welk gevoel van jou is als je mensen en waarden weegt.",
            "Tu Plexo Solar abierto capta las emociones a tu alrededor, así que ayuda observar qué sentimiento es tuyo cuando sopesas personas y valores."
        ),
        "line6": _frag(
            "Your 6 line grows in chapters, so the people who stay with you across those chapters show you a lot about what you value.",
            "Je 6e lijn groeit in hoofdstukken, dus de mensen die door die hoofdstukken heen bij je blijven, laten je veel zien over wat je waardeert.",
            "Tu línea 6 crece en capítulos, así que las personas que te acompañan a través de esas etapas te muestran mucho sobre lo que valoras."
        ),
        "type:Projector": _frag(
            "You weigh choices by people and values. As a Projector, your view lands best where someone asks for it, so it helps to notice whether the people involved have asked, and whether the choice matches what matters to you.",
            "Je weegt keuzes af op mensen en waarden. Als Projector komt je blik het best aan waar iemand erom vraagt, dus het helpt om te merken of de betrokkenen erom hebben gevraagd, en of de keuze past bij wat voor jou belangrijk is.",
            "Sopesas las decisiones según las personas y los valores. Con tu tipo Proyector, tu mirada llega mejor allí donde alguien la pide, así que ayuda observar si las personas implicadas la han pedido y si la decisión coincide con lo que te importa."
        ),
    },
    "J": {
        "authority:Self-Projected": _frag(
            "You like a clear plan. With Self-Projected Authority, your direction becomes clear when you hear it out loud, so a plan you settle in your head is worth saying to someone you trust before you commit to it.",
            "Je houdt van een duidelijk plan. Met Zelf-geprojecteerde autoriteit wordt je richting helder als je die hardop hoort, dus een plan dat je in je hoofd vastlegt, spreek je beter eerst uit tegen iemand die je vertrouwt, voordat je je eraan verbindt.",
            "Te gusta tener un plan claro. Con la Autoridad Autoproyectada, tu dirección se aclara cuando la escuchas en voz alta, así que conviene contarle a alguien en quien confías un plan que trazaste en tu mente antes de comprometerte con él."
        ),
        "authority:Emotional": _frag(
            "You like a clear plan. With Emotional Authority, a plan is worth checking again once your feelings about it have settled.",
            "Je houdt van een duidelijk plan. Met Emotionele autoriteit is een plan het waard om opnieuw te bekijken zodra je gevoel erover tot rust is gekomen.",
            "Te gusta tener un plan claro. Con la Autoridad Emocional, vale la pena volver a revisar el plan cuando tus emociones al respecto se hayan asentado."
        ),
        "authority:Sacral": _frag(
            "You like a clear plan. With Sacral Authority, your gut yes or no in the moment can confirm or loosen a plan you settled.",
            "Je houdt van een duidelijk plan. Met Sacrale autoriteit kan je ja of nee uit je onderbuik in het moment een vastgelegd plan bevestigen of losser maken.",
            "Te gusta tener un plan claro. Con la Autoridad Sacral, el sí o el no de tu instinto en el momento puede confirmar o flexibilizar un plan que ya habías trazado."
        ),
        "authority:Splenic": _frag(
            "You like a clear plan. With Splenic Authority, your first quiet sense still counts, even when the plan says otherwise.",
            "Je houdt van een duidelijk plan. Met Milt-autoriteit telt je eerste stille ingeving nog steeds, ook als het plan iets anders zegt.",
            "Te gusta tener un plan claro. Con la Autoridad Esplénica, tu primera intuición sutil sigue contando, incluso cuando el plan dice otra cosa."
        ),
        "authority:Ego": _frag(
            "You like a clear plan. With Ego Authority, a plan is sound when it matches what you can honestly promise.",
            "Je houdt van een duidelijk plan. Met Ego-autoriteit is een plan stevig als het past bij wat je eerlijk kunt beloven.",
            "Te gusta tener un plan claro. Con la Autoridad del Ego, un plan es sólido cuando coincide con lo que puedes prometer con honestidad."
        ),
        "authority:Lunar": _frag(
            "You like a clear plan. With Lunar Authority, a big decision gets clearer over a month, so a plan can stay a draft.",
            "Je houdt van een duidelijk plan. Met Maan-autoriteit wordt een grote beslissing in een maand helderder, dus een plan mag een concept blijven.",
            "Te gusta tener un plan claro. Con la Autoridad Lunar, una gran decisión se aclara a lo largo de un mes, así que el plan puede permanecer como borrador."
        ),
        "authority:Mental": _frag(
            "You like a clear plan. With Mental Authority, saying the plan to people you trust can show whether it holds.",
            "Je houdt van een duidelijk plan. Met Mentale autoriteit kan het plan uitspreken tegen mensen die je vertrouwt laten zien of het klopt.",
            "Te gusta tener un plan claro. Con la Autoridad Mental, contarle el plan a personas en quienes confías puede mostrar si se sostiene."
        ),
        "line1": _frag(
            "Your 1 line likes a solid base, so a clear plan can rest on one checked fact.",
            "Je 1e lijn houdt van een stevige basis, dus een duidelijk plan kan rusten op één gecontroleerd feit.",
            "Tu línea 1 prefiere una base sólida, así que un plan claro puede apoyarse en un dato comprobado."
        ),
        "open:Root": _frag(
            "Your open Root amplifies hurry, so a plan made under someone else's deadline deserves a second look.",
            "Je open Wortel versterkt haast, dus een plan dat je maakt onder de deadline van iemand anders verdient een tweede blik.",
            "Tu Raíz abierta amplifica la prisa, así que un plan hecho bajo el plazo de otra persona merece una segunda mirada."
        ),
        "strategy:Wait for the Invitation": _frag(
            "Your Strategy is to wait for the invitation, so a clear plan can wait until the right invitation arrives.",
            "Je Strategie is wachten op de uitnodiging, dus een duidelijk plan kan wachten tot de juiste uitnodiging komt.",
            "Tu Estrategia es esperar la invitación, así que un plan claro puede esperar hasta que llegue la invitación adecuada."
        ),
        "strategy:To Respond": _frag(
            "Your Strategy is to respond, so a clear plan can follow a real response rather than lead it.",
            "Je Strategie is reageren, dus een duidelijk plan kan een echte reactie volgen in plaats van die voor te zijn.",
            "Tu Estrategia es esperar para responder, así que un plan claro puede seguir a una respuesta real en lugar de adelantarse a ella."
        ),
        "strategy:To Respond (then inform)": _frag(
            "Your Strategy is to respond and then inform, so a clear plan can include telling the people it affects.",
            "Je Strategie is reageren en daarna informeren, dus een duidelijk plan kan meenemen dat je de betrokkenen informeert.",
            "Tu Estrategia es responder y luego informar, así que un plan claro puede incluir informar a las personas a las que afecta."
        ),
        "strategy:To Inform": _frag(
            "Your Strategy is to inform, so a clear plan includes telling people before you act.",
            "Je Strategie is informeren, dus een duidelijk plan houdt in dat je mensen informeert voordat je handelt.",
            "Tu Estrategia es informar antes de actuar, así que un plan claro incluye informar a las personas antes de dar el paso."
        ),
        "strategy:Wait a Lunar Cycle": _frag(
            "Your Strategy is to wait a lunar cycle, so a clear plan for a big choice can stay open across that month.",
            "Je Strategie is een maancyclus wachten, dus een duidelijk plan voor een grote keuze mag die maand open blijven.",
            "Tu Estrategia es esperar un ciclo lunar, así que un plan claro para una decisión importante puede permanecer abierto durante ese mes."
        ),
        "line3": _frag(
            "Your 3 line learns by trying, so what a try shows you can update the plan.",
            "Je 3e lijn leert door te proberen, dus wat een poging je laat zien kan het plan bijwerken.",
            "Tu línea 3 aprende probando, así que lo que un intento te muestre puede actualizar el plan."
        ),
        "line6": _frag(
            "Your 6 line grows in chapters, so a clear plan can belong to the chapter you are in.",
            "Je 6e lijn groeit in hoofdstukken, dus een duidelijk plan kan horen bij het hoofdstuk waarin je zit.",
            "Tu línea 6 crece en capítulos, así que un plan claro puede pertenecer a la etapa en la que te encuentras."
        ),
    },
    "P": {
        "authority:Self-Projected": _frag(
            "You like to keep options open. With Self-Projected Authority, hearing the options out loud can show which one feels like yours.",
            "Je houdt graag opties open. Met Zelf-geprojecteerde autoriteit kan de opties hardop horen laten zien welke als de jouwe voelt.",
            "Te gusta mantener las opciones abiertas. Con la Autoridad Autoproyectada, escuchar las opciones en voz alta puede mostrar cuál se siente realmente tuya."
        ),
        "authority:Emotional": _frag(
            "You like to keep options open. With Emotional Authority, keeping options open gives your feelings time to settle.",
            "Je houdt graag opties open. Met Emotionele autoriteit geeft opties openhouden je gevoel de tijd om tot rust te komen.",
            "Te gusta mantener las opciones abiertas. Con la Autoridad Emocional, mantener las opciones abiertas da tiempo a que tus emociones se asienten."
        ),
        "authority:Sacral": _frag(
            "You like to keep options open. With Sacral Authority, your gut can answer each option in the moment.",
            "Je houdt graag opties open. Met Sacrale autoriteit kan je onderbuik elke optie in het moment beantwoorden.",
            "Te gusta mantener las opciones abiertas. Con la Autoridad Sacral, tu instinto puede responder a cada opción en el momento."
        ),
        "authority:Splenic": _frag(
            "You like to keep options open. With Splenic Authority, your first quiet sense can show which open option to take.",
            "Je houdt graag opties open. Met Milt-autoriteit kan je eerste stille ingeving laten zien welke open optie je neemt.",
            "Te gusta mantener las opciones abiertas. Con la Autoridad Esplénica, tu primera intuición sutil puede mostrar qué opción abierta tomar."
        ),
        "authority:Ego": _frag(
            "You like to keep options open. With Ego Authority, an option is ready when you can honestly promise it.",
            "Je houdt graag opties open. Met Ego-autoriteit is een optie klaar als je die eerlijk kunt beloven.",
            "Te gusta mantener las opciones abiertas. Con la Autoridad del Ego, una opción está lista cuando puedes prometerla con honestidad."
        ),
        "authority:Lunar": _frag(
            "You like to keep options open. With Lunar Authority, keeping options open fits sampling a big choice across a month.",
            "Je houdt graag opties open. Met Maan-autoriteit past opties openhouden bij een grote keuze een maand lang uitproberen.",
            "Te gusta mantener las opciones abiertas. Con la Autoridad Lunar, mantener las opciones abiertas encaja con ir probando una gran decisión a lo largo de un mes."
        ),
        "authority:Mental": _frag(
            "You like to keep options open. With Mental Authority, talking the options through with people you trust can show which one holds.",
            "Je houdt graag opties open. Met Mentale autoriteit kan de opties bespreken met mensen die je vertrouwt laten zien welke standhoudt.",
            "Te gusta mantener las opciones abiertas. Con la Autoridad Mental, conversar las opciones con personas en quienes confías puede mostrar cuál se sostiene."
        ),
        "line3": _frag(
            "Your 3 line learns by trying, so an open option can be the try that shows what works.",
            "Je 3e lijn leert door te proberen, dus een open optie kan de poging zijn die laat zien wat werkt.",
            "Tu línea 3 aprende probando, así que una opción abierta puede ser el intento que muestre qué funciona."
        ),
        "line2": _frag(
            "You like to keep options open. Your 2 line does better when it is invited, so the open option that comes to you as a real invitation is worth a closer look.",
            "Je houdt graag opties open. Je 2e lijn doet het beter als die wordt uitgenodigd, dus de open optie die als een echte uitnodiging naar je toe komt, is een nadere blik waard.",
            "Te gusta mantener las opciones abiertas. A tu línea 2 le va mejor cuando recibe una invitación, así que la opción abierta que llega como una invitación real merece una mirada más cercana."
        ),
        "type:Projector": _frag(
            "As a Projector, you do your best work where you are recognised and invited, so notice which open option comes with a real invitation.",
            "Als Projector doe je je beste werk waar je wordt erkend en uitgenodigd, dus let erop welke open optie met een echte uitnodiging komt.",
            "Con tu tipo Proyector, trabajas mejor donde te reconocen e invitan, así que observa qué opción abierta llega con una invitación real."
        ),
        "type:Generator": _frag(
            "As a Generator, an open option gets clearer when you notice your response to it.",
            "Als Generator wordt een open optie helderder als je je reactie erop opmerkt.",
            "Con tu tipo Generador, una opción abierta se aclara cuando notas tu respuesta ante ella."
        ),
        "type:Manifesting Generator": _frag(
            "As a Manifesting Generator, you may try more than one path, so open options can be useful if you still respond first.",
            "Als Manifesting Generator probeer je misschien meer dan één weg, dus open opties kunnen helpen als je nog steeds eerst reageert.",
            "Con tu tipo Generador Manifestante, quizá pruebes más de un camino, así que las opciones abiertas pueden ser útiles si igualmente respondes primero."
        ),
        "type:Manifestor": _frag(
            "As a Manifestor, an open option becomes a start when you tell the people it will affect.",
            "Als Manifestor wordt een open optie een begin als je de mensen informeert die het raakt.",
            "Con tu tipo Manifestador, una opción abierta se convierte en un comienzo cuando informas a las personas a las que afectará."
        ),
        "type:Reflector": _frag(
            "As a Reflector, an open option can stay open while you sample it across a lunar cycle.",
            "Als Reflector mag een open optie open blijven terwijl je die in de loop van een maancyclus uitprobeert.",
            "Con tu tipo Reflector, una opción abierta puede seguir abierta mientras la vas probando a lo largo de un ciclo lunar."
        ),
        "line1": _frag(
            "Your 1 line likes a solid base, so one checked fact can be enough to take a step while other options stay open.",
            "Je 1e lijn houdt van een stevige basis, dus één gecontroleerd feit kan genoeg zijn om een stap te zetten terwijl andere opties open blijven.",
            "Tu línea 1 prefiere una base sólida, así que un dato comprobado puede bastar para dar un paso mientras otras opciones siguen abiertas."
        ),
        "open:Root": _frag(
            "Your open Root amplifies hurry, so an option that feels urgent deserves a second look before you close the others.",
            "Je open Wortel versterkt haast, dus een optie die urgent voelt verdient een tweede blik voordat je de andere sluit.",
            "Tu Raíz abierta amplifica la prisa, así que una opción que parece urgente merece una segunda mirada antes de cerrar las demás."
        ),
        "line5": _frag(
            "Your 5 line is often asked for a clear fix, so notice when a clear answer helps more than keeping the option open.",
            "Je 5e lijn wordt vaak gevraagd om een duidelijke oplossing, dus let erop wanneer een duidelijk antwoord meer helpt dan de optie openhouden.",
            "A tu línea 5 suelen pedirle una solución clara, así que observa cuándo una respuesta clara ayuda más que mantener la opción abierta."
        ),
        "line6": _frag(
            "Your 6 line grows in chapters, so an option can stay open while you watch how it develops over time.",
            "Je 6e lijn groeit in hoofdstukken, dus een optie mag open blijven terwijl je kijkt hoe die zich in de loop van de tijd ontwikkelt.",
            "Tu línea 6 crece en capítulos, así que una opción puede permanecer abierta mientras observas cómo evoluciona con el tiempo."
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
        "lead": {"en": "Quiet time", "nl": "Rustige tijd", "es": "Tiempo en calma"},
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
        "lead": {"en": "Looking ahead", "nl": "Vooruitkijken", "es": "Mirar hacia adelante"},
        "pairs": [
            ("motivation:Hope", "N", 2),
            ("line6", "N", 2),
        ],
    },
    {
        "id": "people_you_know",
        "lead": {"en": "People you know", "nl": "Mensen die je kent", "es": "La gente que conoces"},
        "pairs": [
            ("line4", "E", 3),
            ("line4", "F", 1),
            ("authority:Self-Projected", "E", 1),
            ("authority:Mental", "E", 1),
        ],
    },
    {
        "id": "solid_ground",
        "lead": {"en": "Solid ground", "nl": "Stevige grond", "es": "Terreno firme"},
        "pairs": [
            ("line1", "J", 2),
            ("line1", "S", 2),
            ("line5", "S", 1),
            ("type:Manifestor", "J", 1),
        ],
    },
    {
        "id": "learning_by_trying",
        "lead": {"en": "Learning by trying", "nl": "Leren door te proberen", "es": "Aprender probando"},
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
        "lead": {"en": "In the moment", "nl": "In het moment", "es": "El momento presente"},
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
        "lead": {"en": "Plans and speaking", "nl": "Plannen en uitspreken", "es": "Planes y voz propia"},
        "short_name": {"en": "decisions", "nl": "beslissingen", "es": "las decisiones"},
        "pairs": [("authority:Self-Projected", "J", 3)],
    },
    {
        "id": "plans_and_timing",
        "lead": {"en": "Plans and timing", "nl": "Plannen en timing", "es": "Planes y momento"},
        "short_name": {"en": "decisions", "nl": "beslissingen", "es": "las decisiones"},
        "pairs": [
            ("authority:Emotional", "J", 3),
            ("authority:Splenic", "J", 2),
            ("authority:Lunar", "J", 3),
            ("authority:Sacral", "J", 1),
        ],
    },
    {
        "id": "plans_and_trying",
        "lead": {"en": "Plans and trying", "nl": "Plannen en proberen", "es": "Planes y prueba"},
        "short_name": {"en": "plans", "nl": "plannen", "es": "los planes"},
        "pairs": [
            ("line3", "J", 1),
            ("line6", "J", 1),
            ("open:Root", "J", 1),
        ],
    },
    {
        "id": "people_and_quiet",
        "lead": {"en": "People and quiet", "nl": "Mensen en rust", "es": "Personas y calma"},
        "short_name": {"en": "time with people", "nl": "tijd met mensen", "es": "el tiempo con personas"},
        "pairs": [
            ("line4", "I", 2),
            ("authority:Self-Projected", "I", 1),
            ("authority:Mental", "I", 1),
            ("strategy:To Inform", "I", 1),
        ],
    },
    {
        "id": "people_and_rest",
        "lead": {"en": "People and rest", "nl": "Mensen en rust", "es": "Personas y descanso"},
        "short_name": {"en": "time with people", "nl": "tijd met mensen", "es": "el tiempo con personas"},
        "pairs": [
            ("type:Projector", "E", 3),
            ("type:Reflector", "E", 2),
            ("line2", "E", 3),
        ],
    },
    {
        "id": "open_options_and_ground",
        "lead": {"en": "Open options and ground", "nl": "Open opties en houvast", "es": "Opciones abiertas y base firme"},
        "short_name": {"en": "choices", "nl": "keuzes", "es": "las elecciones"},
        "pairs": [
            ("line1", "P", 2),
            ("line5", "P", 1),
        ],
    },
    {
        "id": "logic_and_feeling",
        "lead": {"en": "Logic and feeling", "nl": "Logica en gevoel", "es": "Lógica y emoción"},
        "short_name": {"en": "decisions", "nl": "beslissingen", "es": "las decisiones"},
        "pairs": [
            ("authority:Emotional", "T", 1),
            ("open:Solar_Plexus", "T", 1),
        ],
    },
    {
        "id": "possibilities_and_ground",
        "lead": {"en": "Possibilities and ground", "nl": "Mogelijkheden en houvast", "es": "Posibilidades y base firme"},
        "short_name": {"en": "possibilities", "nl": "mogelijkheden", "es": "las posibilidades"},
        "pairs": [
            ("line1", "N", 1),
            ("open:Head", "N", 1),
        ],
    },
    {
        "id": "feeling_and_values",
        "lead": {"en": "Feeling and values", "nl": "Gevoel en waarden", "es": "Emoción y valores"},
        "short_name": {"en": "decisions", "nl": "beslissingen", "es": "las decisiones"},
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
    "es": {
        "line2": "tu línea 2 necesita tiempo a solas",
        "line2_unscheduled": "tu línea 2 necesita tiempo a solas sin planificar",
        "type:Projector": "tu energía de Proyector se recupera descansando",
        "type:Projector_invite": "con tu tipo Proyector trabajas mejor donde te reconocen e invitan",
        "type:Reflector": "con tu tipo Reflector necesitas tiempo lejos del ambiente",
        "env:Mountains": "tu Entorno Montañas te da distancia de la multitud",
        "definition:Single": "la Definición simple te permite resolver las cosas en tu propia compañía",
        "line6": "tu línea 6 crece en capítulos",
        "motivation:Hope": "Esperanza avanza hacia lo que podría mejorar",
        "line4": "tu línea 4 abre puertas a través de personas que conoces",
        "line1": "tu línea 1 prefiere una base sólida",
        "line3": "tu línea 3 aprende probando",
        "line5": "a tu línea 5 suelen pedirle una solución práctica",
        "authority:Sacral": "la Autoridad Sacral responde en el momento",
        "authority:Splenic": "la Autoridad Esplénica sigue tu primera intuición sutil",
        "authority:Emotional": "la Autoridad Emocional espera a que tus emociones se asienten",
        "authority:Self-Projected": "la Autoridad Autoproyectada encuentra tu dirección cuando te escuchas decirla",
        "authority:Lunar": "la Autoridad Lunar da un mes a las grandes decisiones",
        "authority:Mental": "la Autoridad Mental se apoya en personas de confianza para contrastar ideas",
        "authority:Ego": "la Autoridad del Ego decide según lo que puedes prometer con honestidad",
        "open:Root": "tu Raíz abierta amplifica la prisa",
        "open:Head": "tu Cabeza abierta puede absorber las preguntas de otras personas",
        "open:Solar_Plexus": "tu Plexo Solar abierto capta las emociones a tu alrededor",
        "type:Generator": "con tu tipo Generador respondes a lo que aparece",
        "type:Manifesting Generator": "con tu tipo Generador Manifestante respondes y luego avanzas rápido",
        "type:Manifestor": "con tu tipo Manifestador inicias cosas e informas primero",
        "strategy:To Inform": "tu Estrategia te pide informar antes de actuar",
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
    "es": {
        "I": "Recargar energía a solas encaja con las tres cosas.",
        "N": "Mirar hacia lo que algo podría llegar a ser mantiene esa dirección a la vista.",
        "E": "Recargar energía con personas encaja con eso.",
        "S": "Partir de lo que es real ahora encaja con eso.",
        "T": "Sopesar las decisiones según la lógica encaja con eso.",
        "F": "Sopesar las decisiones según las personas y los valores encaja con eso.",
        "J": "Un plan claro encaja con eso.",
        "P": "Mantener las opciones abiertas encaja con eso.",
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
    ("quiet_time", "es", frozenset({"env:Mountains", "line2", "type:Projector"})): (
        "Tu línea 2 necesita tiempo a solas, tu energía de Proyector se recupera descansando y tu Entorno Montañas te da distancia de la multitud. Recargar energía a solas encaja con las tres cosas."
    ),
    ("looking_ahead", "es", frozenset({"motivation:Hope"})): (
        "Esperanza avanza hacia lo que podría mejorar, y mirar hacia lo que algo podría llegar a ser mantiene ese futuro a la vista."
    ),
    ("looking_ahead", "es", frozenset({"line6"})): (
        "Tu línea 6 crece en capítulos hacia lo que más adelante encarnará, y mirar hacia lo que algo podría llegar a ser mantiene esa dirección a la vista."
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
    ("quiet_time", "es", frozenset({"env:Mountains", "line2", "type:Projector"})): (
        "Tu línea 2, tu energía de Proyector y tu Entorno Montañas valoran el espacio y la distancia, al igual que recargar energía a solas."
    ),
    ("looking_ahead", "es", frozenset({"line6"})): (
        "Tu línea 6 crece en capítulos, y mirar hacia lo que algo podría llegar a ser apunta en la misma dirección."
    ),
    ("looking_ahead", "es", frozenset({"motivation:Hope"})): (
        "Esperanza avanza hacia lo que podría mejorar, y mirar hacia lo que algo podría llegar a ser mantiene ese futuro a la vista."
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
    ("plans_and_speaking", "es"): (
        "Te gusta tener un plan claro, mientras que la Autoridad Autoproyectada encuentra tu dirección cuando te escuchas decirlo. Un plan cerrado en tu mente puede llegar antes de ese momento en el que te escuchas."
    ),
    ("people_and_quiet", "es"): (
        "Tu línea 4 abre puertas a través de personas que conoces, mientras que recargar energía a solas te pide tiempo lejos de ellas. Ambas cosas tienen su lugar, a menudo en distintos momentos del día."
    ),
    ("people_and_rest", "es"): (
        "Sueles recargar energía con personas, mientras que tu línea 2 necesita tiempo a solas sin planificar y tu energía de Proyector se recupera descansando. Pasar tiempo con personas puede darte impulso, y la calma posterior deja que todo se asiente."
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
    ("plans_and_speaking", "es"): (
        "te gusta tener un plan claro, mientras que la Autoridad Autoproyectada encuentra tu dirección en lo que te escuchas decir."
    ),
    ("people_and_rest", "es"): (
        "sueles recargar energía con personas, mientras que tu línea 2 y tu energía de Proyector necesitan calma y descanso."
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
    ("plans_and_speaking", "es"): (
        "un plan cerrado antes de tiempo se cruza con la Autoridad Autoproyectada, que encuentra tu dirección cuando te escuchas hablar."
    ),
    ("people_and_rest", "es"): (
        "recargar energía con personas se cruza con tu línea 2 y tu energía de Proyector, que necesitan calma y descanso."
    ),
}

LOCKED_PREVIEW_REINFORCE = {
    ("quiet_time", "en", frozenset({"line2", "type:Projector"})): (
        "your 2 line, your Projector energy and recharging on your own all lean that way."
    ),
    ("quiet_time", "nl", frozenset({"line2", "type:Projector"})): (
        "je 2e lijn, je energie als Projector en opladen in je eentje gaan alle drie die kant op."
    ),
    ("quiet_time", "es", frozenset({"line2", "type:Projector"})): (
        "tu línea 2, tu energía de Proyector y recargar energía a solas apuntan en esa misma dirección."
    ),
}


def lang_of(locale: str) -> str:
    raw = (locale or "").strip().lower()
    if raw.startswith("nl"):
        return "nl"
    if raw.startswith("es"):
        return "es"
    return "en"
