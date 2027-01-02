import {
  displayAuthority,
  displayCenter,
  displayChannelName,
  displayStrategy,
  displayType,
} from "@/lib/hdCore";

/**
 * Neutral International Spanish for protocol lines the API still sends in English.
 * Supplement product names stay recognizable; HD terms use official Diseño Humano.
 * No em dashes or en dashes. Informal tú.
 */

const EXACT: Record<string, string> = {
  Morning: "Mañana",
  Quiet: "Tranquila",
  Steady: "Estable",
  Charged: "Cargada",
  Hyper: "Muy alta",
  Drained: "Agotada",
  Low: "Baja",
  High: "Alta",
  Midday: "Mediodía",
  Evening: "Noche",
  "On waking": "Al despertar",
  "With breakfast": "Con el desayuno",
  "Evening wind-down": "Cierre de la noche",
  "Before noon": "Antes del mediodía",
  "Within 30 min of waking": "En los primeros 30 min al despertar",
  "Early wind-down · no late research tabs": "Cierre temprano · sin pestañas de investigación tardías",
  "Standard care for your chart (permanent)": "Cuidado base para tu carta (permanente)",
  "Standard care for your chart": "Cuidado base para tu carta",
  "This week's transit adjustments (temporary)": "Ajustes de tránsito de esta semana (temporales)",
  "Today's micro-adjustment (temporary)": "Microajuste de hoy (temporal)",
  "Grounding walk before messages": "Caminata para enraizar antes de los mensajes",
  "Root weather: move the body before you take on the room's hurry.": "Clima de la Raíz: mueve el cuerpo antes de absorber la prisa del entorno.",
  "Name the Moon theme out loud once": "Nombra en voz alta el tema lunar una vez",
  "Anchor the new Moon gate without forcing a plan.": "Ancla la nueva Puerta lunar sin forzar un plan.",
  "Skip extra stimulants · early wind-down": "Sin estimulantes extra · cierre temprano",
  "let motors finish the loop without borrowed fuel.": "deja que los motores cierren el ciclo sin energía prestada.",
  "Short alone reset before the day opens": "Pausa breve a solas antes de que arranque el día",
  "5-10 min, no feed": "5-10 min, sin redes",
  "Swap duplicate kit lead for a behavior: one supplement once per day.": "Cambia el suplemento repetido por un hábito: un suplemento una vez al día basta.",
  "Single-task window (25-50 min) · phone face-down": "Bloque de una sola tarea (25-50 min) · teléfono boca abajo",
  "Single-task window (25-50 min)": "Bloque de una sola tarea (25-50 min)",
  "One focus only": "Solo un enfoque",
  "10-15 min, phone away": "10-15 min, teléfono lejos",
  "5-10 min outdoors or hallway": "5-10 min al aire libre o en el pasillo",
  "5-15 min outdoors if possible": "5-15 min al aire libre si puedes",
  "60-90 min before bed": "60-90 min antes de dormir",
  "Last coffee/tea ~6-8h before bed": "Último café o té ~6-8 h antes de dormir",
  "Quiet start: protein + no messages first": "Inicio tranquilo: proteína primero, sin mensajes",
  "Eat before Slack / news": "Come antes de abrir Slack o las noticias",
  "protect the first hour so open centers don't borrow urgency.": "protege la primera hora para que los centros abiertos no adopten urgencia ajena.",
  "Protein-forward meal": "Comida rica en proteína",
  "Palm-sized protein + whole food": "Proteína del tamaño de la palma + comida real",
  "Steady fuel for Sacral response without a crash.": "Energía estable para la respuesta del Sacral, sin bajón.",
  "Outdoor light walk": "Caminata con luz natural",
  "Daylight + short walk": "Luz de día + caminata corta",
  "Morning outdoor light + place that feels like home": "Luz natural de la mañana + un lugar que se sienta como casa",
  "Protein + short alone walk: don't open Slack first": "Proteína + caminata corta a solas: no abras Slack todavía",
  "Protein before messages": "Proteína antes de los mensajes",
  "Fewer tabs before noon: one open question only": "Menos pestañas antes del mediodía: solo una pregunta abierta",
  "Journal or park the rest": "Anota o deja el resto para después",
  "Midday work block": "Bloque de trabajo de mediodía",
  "One focus, phone face-down": "Un solo enfoque, teléfono boca abajo",
  "10-20 min": "10-20 min",
  "Screens down before the second wind": "Pantallas fuera antes del segundo aire",
  "Skip coffee, pre-workout, late research tabs": "Omite el café, el preentrenamiento y las pestañas de investigación tardías",
  "Close the day's loop before open centers soak overnight noise.": "Cierra el ciclo del día antes de que los centros abiertos absorban ruido durante la noche.",
  "No big decisions on the emotional crest": "Sin grandes decisiones en el pico emocional",
  "Sleep on it; re-check tomorrow": "Consúltalo con la almohada; revisa mañana",
  "One Sacral check-in before the next block": "Una consulta al Sacral antes del siguiente bloque",
  "Respond first: don't initiate from a mental to-do crest.": "Responde primero: no inicies desde un pico mental de pendientes.",
  "Protect one initiation / inform window": "Protege un momento para iniciar e informar",
  "One recognized window": "Un momento reconocido",
  "Invitation-only deep-work block": "Bloque de enfoque profundo solo por invitación",
  "Projector battery is recognition + rest, not all-day output.": "La batería de Proyector se nutre de reconocimiento y descanso, no de producir todo el día.",
  "Short alone reset before the day opens.": "Pausa breve a solas antes de que arranque el día.",
  "Moon-gate soft start, no feed for 10 min": "Inicio suave de Puerta lunar, 10 min sin pantalla",
  "Water + light only": "Solo agua y luz natural",
  "New Moon gate: let the theme colour the morning before inputs.": "Nueva Puerta lunar: deja que el tema tiña la mañana antes de recibir estímulos.",
  "Moon-gate pause: 3 breaths before the next yes": "Pausa de Puerta lunar: 3 respiraciones antes del siguiente sí",
  "Stand, breathe, then decide": "Ponte de pie, respira y luego decide",
  "Novelty micro from today's Moon gate signal.": "Pequeño ajuste nuevo según la señal de la Puerta lunar de hoy.",
  "One sentence, then back to work": "Una frase y de vuelta al trabajo",
  "Moon-note · 5 lines, no fix": "Nota lunar · 5 líneas, sin corregir",
  "Paper or notes app": "Papel o app de notas",
  "Close the Moon-gate day with notice, not optimization.": "Cierra el día de Puerta lunar con atención, sin buscar optimizarlo.",
  "Line-shift check: same gate, new flavour": "Cambio de Línea: misma Puerta, nuevo matiz",
  "2 min notice": "2 min de observación",
  "Moon line moved: keep the gate, change the angle.": "La Línea lunar avanzó: mantén la Puerta, cambia el ángulo.",
  "Drop one tab that belongs to yesterday's line": "Cierra una pestaña de la Línea de ayer",
  "Close it for good tonight": "Ciérrala del todo esta noche",
  "Line novelty: don't carry the old flavour into sleep.": "Novedad de Línea: no lleves el matiz anterior al sueño.",
  "Sun-line walk: 8 min outdoors": "Caminata de Línea solar: 8 min al aire libre",
  "No podcast": "Sin pódcast",
  "Sun theme line-shift: body before more certainty.": "Cambio de Línea solar: el cuerpo antes que buscar más certeza.",
  "Sun-line close: one sentence of theme": "Cierre de Línea solar: una frase del tema",
  "Write it, leave it": "Escríbela y déjala ahí",
  "Weekly theme nuance without a new stack.": "Un matiz en el tema semanal sin sumar una rutina nueva.",
  "New Sun gate: orient before tasks": "Nueva Puerta solar: orientación antes de las tareas",
  "2 min quiet": "2 min en silencio",
  "Weekly theme turn: orient, then respond.": "Giro del tema semanal: oriéntate y luego responde.",
  "Sun-gate single thread (25 min)": "Puerta solar: un solo hilo (25 min)",
  "New Sun gate: one thread beats a new supplement.": "Nueva Puerta solar: un solo hilo rinde más que un suplemento nuevo.",
  "Sun-gate wind-down · no late research": "Cierre de Puerta solar · sin investigación tardía",
  "Screens down early": "Pantallas fuera temprano",
  "Protect the new weekly theme from overnight noise.": "Protege el nuevo tema semanal del ruido nocturno.",
  "Hanging-pressure notice, no force-bridge": "Nota la presión colgante, sin forzar el Puente",
  "Name the gate, don't chase it": "Nombra la Puerta, no la persigas",
  "Sky pressing a hanging gate: information, not a to-do.": "El cielo presiona una Puerta colgante: es información, no un pendiente.",
  "Release the chase: one breath for the open wire": "Suelta la urgencia: una respiración para el circuito abierto",
  "No outreach required": "No hace falta escribir a nadie",
  "Hanging pressure clears or peaks: don't manufacture the bridge.": "La presión colgante sube o baja: no fabriques el Puente.",
  "Conditioning check: is this urgency yours?": "Revisión de condicionamiento: ¿esta urgencia es tuya?",
  "Body yes/no": "Sí o no del cuerpo",
  "Bridges / temporary centers shifted: don't over-identify.": "Cambiaron los Puentes o centros temporales: no te identifiques de más.",
  "Aura hygiene after borrowed weather": "Higiene del aura tras un clima prestado",
  "Solo 15 min before sleep": "15 min a solas antes de dormir",
  "Conditioning update: discharge before you call it identity.": "Actualización de condicionamiento: descarga lo ajeno antes de llamarlo identidad.",
  "Continuity angle: same sky, new 10-min lens": "Ángulo de continuidad: mismo cielo, nueva mirada de 10 min",
  "One fresh question only": "Solo una pregunta fresca",
  "Same conditioning day: novelty is the angle, not a new stack.": "Mismo día de condicionamiento: la novedad está en la mirada, no en sumar suplementos.",
  "Open-center scan: what did you borrow this morning?": "Escaneo de centros abiertos: ¿qué tomaste prestado esta mañana?",
  "Name one, drop one": "Nombra una cosa y suelta una",
  "Day-N continuity: watch amplification, don't invent weather.": "Continuidad del día: observa la amplificación, no inventes clima.",
  "Day-N close: keep the theme, change the room": "Cierre del día: mantén el tema, cambia de espacio",
  "Different chair / light": "Otra silla o luz",
  "Continuity novelty: same theme, different somatic set.": "Mismo tema, distinto entorno físico.",
  "Same theme, softer start": "Mismo tema, inicio más suave",
  "Continuity day: don't force a new protocol; soften the entry.": "Día de continuidad: no fuerces un protocolo nuevo; suaviza el comienzo.",
  "Spleen/instinct weather: take the hit before the feed fills your Head.": "Clima del Bazo e instinto: capta la primera señal antes de que las redes llenen tu Cabeza.",
  "Direction / identity reset: match Out & about weather with real sky.": "Ajuste de dirección e identidad: alinea el clima de Fuera de casa con el cielo real.",
  "Emotional Authority: truth isn't in the peak of the wave.": "Autoridad Emocional: la claridad no está en el pico de la ola.",
  "Open Head/Ajna soak mental pressure: certainty comes from one thread.": "Cabeza y Ajna abiertos absorben presión mental: la calma llega con un solo hilo.",
  "Keep the day's move sharp, not a full stack.": "Mantén el Paso de hoy claro, sin armar una rutina entera.",
  "From your chart focus this week.": "Según el foco de tu carta esta semana.",
  "Baseline kit: prefer what you already own; skip if evening lead already covers it.": "Kit base: prioriza lo que ya tienes en casa; omite si el paso de la noche ya lo cubre.",
  "Baseline kit: protects sleep when Root or emotional weather is loud.": "Kit base: protege el descanso cuando la Raíz o el clima emocional están intensos.",
  "Baseline kit: resets direction when G or Root are noisy.": "Kit base: reajusta la dirección cuando el Centro G o la Raíz están ruidosos.",
  "As on your label / clinician guidance": "Según tu etiqueta o indicación médica",
  "Per label / clinician guidance": "Según etiqueta o indicación médica",
  "Per label (often evening)": "Según etiqueta (suele ser de noche)",
  "By early afternoon": "Al inicio de la tarde",
  "Caffeine cutoff": "Corte de cafeína",
  "Body yes/no, then inform if MG": "Sí o no del cuerpo, y luego informa si tu tipo es GM",
  "Then leave it": "Y déjalo ahí",
  "Downshift after a high-motor day.": "Baja el ritmo tras un día de mucha energía.",
  "Evening transit support.": "Apoyo nocturno según el Tránsito.",
  "Immune / intuition pulse.": "Pulso de defensas e intuición.",
  "Midday / around training": "Mediodía o cerca del entrenamiento",
  "Notice today's sky signal: colour the day without forcing a new stack.": "Observa la señal del cielo de hoy: matiza el día sin forzar una rutina nueva.",
  "Open or busy Root amplifies hurry: minerals before other people's urgency.": "Una Raíz abierta o activa amplifica la prisa: minerales antes que la urgencia ajena.",
  "Quiet Head/Ajna pressure before the day's certainty loops open.": "Calma la presión de Cabeza y Ajna antes de que arranquen los bucles de certeza del día.",
  "Reduce over-analysis loops while the mind channel is bridged.": "Reduce el exceso de análisis mientras el canal mental tenga Puente.",
  "Splenic weather is quiet: support instinct, don't override with tabs.": "El clima del Bazo está tranquilo: apoya el instinto, no lo tapes con pestañas.",
  "Transit-weighted midday support.": "Apoyo de mediodía según el Tránsito.",
  "What's new vs yesterday": "Novedades frente a ayer",
  "Vitamin D3 with food": "Vitamina D3 con comida",
  "Omega-3 with food": "Omega-3 con comida",
  "Spleen/immune weather: daylight in a softgel you own.": "Clima del Bazo y defensas: luz de día en una cápsula blanda que ya tienes.",
  "Magnesium Glycinate: close the motor loop": "Magnesium Glycinate: cierra el ciclo motor",
  "Charged day. Use what you own. Skip extra stimulants.": "Día con impulso. Usa lo que ya tienes. Omite estimulantes extra.",
  "Magnesium Glycinate: soft landing": "Magnesium Glycinate: aterrizaje suave",
  "High-energy day: wind down with what you own.": "Día de mucha energía: cierra el día con lo que ya tienes.",
  "Steady night cue from your kit.": "Señal nocturna constante de tu despensa.",
  "Magnesium Glycinate before the second wind": "Magnesium Glycinate antes del segundo aire",
  "Emotional weather: minerals before late tabs.": "Clima emocional: minerales antes de pestañas tardías.",
  "Magnesium Glycinate with food if your label allows": "Magnesium Glycinate con comida si tu etiqueta lo permite",
  "Low day: gentle mineral, no new stack.": "Día suave: mineral ligero, sin rutina nueva.",
  "Mind-bridge day: fat-soluble support you already own.": "Día de Puente mental: apoyo liposoluble que ya tienes.",
  "Omega-3 with the midday meal": "Omega-3 con la comida de mediodía",
  "Keep the Head quiet without a new nootropic.": "Mantén la Cabeza en calma sin un nootrópico nuevo.",
  "Omega-3 with dinner if you skipped morning": "Omega-3 con la cena si omitiste la mañana",
  "Recovery day: use the bottle on the shelf.": "Día de recuperación: usa el frasco de tu estante.",
  "Omega-3: steady fats on a wave day": "Omega-3: grasas estables en un día de ola",
  "Emotional weather: basics before extras.": "Clima emocional: lo básico antes de los extras.",
  "Vitamin D3: morning with a meal": "Vitamina D3: por la mañana con comida",
  "Low sky day: stick to the bottle you already trust.": "Día de cielo suave: sigue con el frasco en el que ya confías.",
  "Vitamin D3 if you missed breakfast": "Vitamina D3 si te saltaste el desayuno",
  "Catch-up with food; skip megadosing.": "Ponte al día con comida; evita dosis excesivas.",
  "Creatine: Sacral-yes training day": "Creatina: día de entrenamiento con sí del Sacral",
  "Body said yes to effort: use the tub you own.": "El cuerpo dijo sí al esfuerzo: usa el envase que ya tienes.",
  "Creatine with your morning meal": "Creatina con el desayuno",
  "Capacity support. Skip extra stimulants.": "Apoyo de capacidad. Omite estimulantes extra.",
  "Creatine only if training still feels like a yes": "Creatina solo si entrenar aún se siente como un sí",
  "Low day: skip heroic sets; keep the habit light.": "Día suave: evita series intensas; mantén el hábito ligero.",
  "Ashwagandha: pulse on a loud Root day": "Ashwagandha: pulso en un día intenso de la Raíz",
  "High pressure: adaptogen you own, not more coffee.": "Alta presión: adaptógeno de tu despensa, no más café.",
  "Ashwagandha if you're cycling it": "Ashwagandha si la usas por ciclos",
  "Wave day: support calm; skip if it wires you.": "Día de ola: apoya la calma; omítela si te acelera.",
  "Ashwagandha only if it doesn't flatten you": "Ashwagandha solo si no te apaga",
  "Low day: notice body response before a second dose.": "Día suave: observa la respuesta del cuerpo antes de una segunda dosis.",
  "L-Theanine before the tab storm": "L-Teanina antes de la tormenta de pestañas",
  "Head/Ajna bridge: calm focus from your kit.": "Puente de Cabeza y Ajna: enfoque sereno desde tu despensa.",
  "L-Theanine for a single-task window": "L-Teanina para un bloque de una sola tarea",
  "High energy: smooth the edges, don't add stim.": "Mucha energía: suaviza el ritmo, sin sumar estimulantes.",
  "L-Theanine after social load": "L-Teanina tras carga social",
  "Borrowed feelings: clear what isn't yours.": "Emociones prestadas: suelta lo que no es tuyo.",
  "Electrolytes before other people's urgency": "Electrolitos antes que la urgencia ajena",
  "Root weather: minerals before Slack.": "Clima de la Raíz: minerales antes de Slack.",
  "Electrolytes around the high-output block": "Electrolitos cerca del bloque de alta demanda",
  "Motor day: hydrate the effort you already chose.": "Día motor: hidrata el esfuerzo que ya elegiste.",
  "Electrolytes + water, then reassess": "Electrolitos + agua, y luego reevalúa",
  "Low day: fluids before another coffee.": "Día suave: hidratación antes de otro café.",
  "Only start work that gets a clear yes after the feelings have moved.": "Empieza solo tareas con un sí claro cuando las emociones se hayan asentado.",
  "Only start work that gets a clear yes.": "Empieza solo tareas con un sí claro.",
  "Only start work that gets a clear Sacral yes (sounds/body response).": "Empieza solo tareas con un sí claro del Sacral (sonidos o respuesta corporal).",
  "Initiate from FOMO or a mental to-do list before something responds.": "Iniciar por miedo a quedarte fuera o por una lista mental de pendientes sin que algo responda.",
  "Protect sleep and wait for recognition before giving heavy advice.": "Protege el descanso y espera reconocimiento antes de dar consejos profundos.",
  "Match Generator work hours with stimulants.": "Igualar las horas de trabajo de un Generador con estimulantes.",
  "Inform the people affected before you initiate.": "Informa a las personas afectadas antes de iniciar.",
  "Push through anger with more caffeine instead of informing.": "Seguir pese a la ira con más cafeína en lugar de informar.",
  "Change room/people before changing your stack on a low day.": "Cambia de espacio o de compañía antes de cambiar tu rutina en un día suave.",
  "Make identity-level decisions in one afternoon.": "Tomar decisiones de identidad en una sola tarde.",
  "Keep social initiation optional. Alone weather first.": "Deja la iniciativa social como opción. Primero, tiempo a solas.",
  "Fill the calendar to match other people's pace.": "Llenar la agenda para igualar el ritmo de otras personas.",
  "Single-task the main move. Focus corner over multitasking.": "Haz una sola tarea en el Paso de hoy. Rincón de enfoque antes que multitarea.",
  "Context-switch every notification during the lead block.": "Cambiar de contexto con cada notificación durante el bloque principal.",
  "Take the inform / walk move outdoors when you can.": "Haz el momento de informar o caminar al aire libre cuando puedas.",
  "One clear conversation beats three half-present ones.": "Una conversación clara rinde más que tres a medias.",
  "Get sky / trees before another indoor loop.": "Busca cielo o árboles antes de repetir otro bucle en interior.",
  "Stack afternoon/evening caffeine when you feel other people's urgency.": "Sumar cafeína en la tarde o noche al sentir la urgencia ajena.",
  "Big decisions at the emotional peak.": "Grandes decisiones en el pico emocional.",
  "Others' feelings are not yours: don't take them as a decision.": "Las emociones ajenas no son tuyas: no las tomes como una decisión.",
  "Strict caffeine cutoff by early afternoon; favor grounding walks.": "Corte estricto de cafeína al inicio de la tarde; prioriza caminatas para enraizar.",
  "Avoid stacking stimulants on high-wave days; breathwork before decisions.": "Evita sumar estimulantes en días de ola alta; respira antes de decidir.",
  "Cap information intake; single-task windows.": "Limita la entrada de información; usa bloques de una sola tarea.",
  "Journal open questions rather than forcing answers.": "Anota preguntas abiertas en vez de forzar respuestas.",
  "Honor sacral yes/no; don't push past true fatigue.": "Respeta el sí o no del Sacral; no empujes más allá del cansancio real.",
  "Schedule expression (calls, writing) when Throat is clear.": "Programa espacios de expresión (llamadas, escritura) cuando la Garganta esté clara.",
  "Willpower is finite: one commitment window, then rest.": "La fuerza de voluntad es finita: un bloque de compromiso y luego descanso.",
  "Trust first instinct; don't override with mental noise.": "Confía en el primer instinto; no lo tapes con ruido mental.",
  "Protect place and people that feel like home.": "Protege los lugares y las personas que se sienten como casa.",
  "Steady sky: follow Strategy and Authority.": "Cielo estable: sigue tu Estrategia y Autoridad.",
  "Steady day: follow Strategy and Authority.": "Día estable: sigue tu Estrategia y Autoridad.",
  "Around training": "Cerca del entrenamiento",
  "Around training / midday": "Cerca del entrenamiento o al mediodía",
  "As labelled": "Según la etiqueta",
  "After a heavy meal": "Después de una comida abundante",
  "Away from high zinc if labelled": "Separar de dosis altas de zinc si la etiqueta lo indica",
  "Away from minerals if labelled": "Separar de minerales si la etiqueta lo indica",
  "Away from tea/coffee if labelled": "Separar de té o café si la etiqueta lo indica",
  "Before effort": "Antes del esfuerzo",
  "Between meals if labelled": "Entre comidas si la etiqueta lo indica",
  "Early evening": "Al caer la tarde",
  "Empty stomach if labelled": "En ayunas si la etiqueta lo indica",
  "Evening with food if labelled": "Por la noche con comida si la etiqueta lo indica",
  "In coffee/tea if that's your ritual": "En café o té si es tu ritual",
  "Morning away from big protein if labelled": "Mañana, separar de mucha proteína si la etiqueta lo indica",
  "Morning away from hot drinks if labelled": "Mañana, separar de bebidas calientes si la etiqueta lo indica",
  "Morning in coffee/tea if that's your ritual": "Por la mañana en café o té si es tu ritual",
  "Morning tea or capsule": "Té o cápsula por la mañana",
  "Morning tea/capsule": "Té o cápsula por la mañana",
  "Near bedtime": "Cerca de dormir",
  "Post-effort / evening": "Tras el esfuerzo o por la noche",
  "Post-training or lunch": "Después de entrenar o en la comida de mediodía",
  "Pre-effort if that's your habit": "Antes del esfuerzo si es tu costumbre",
  "Pre-training": "Antes de entrenar",
  "With a carb-heavy meal": "Con una comida rica en carbohidratos",
  "With a heavy meal": "Con una comida abundante",
  "With a main meal": "Con una comida principal",
  "With a meal": "Con una comida",
  "With dinner": "Con la cena",
  "With fat if labelled": "Con grasa si la etiqueta lo indica",
  "With food": "Con comida",
  "With lunch": "Con la comida de mediodía",
  "With plenty of water": "Con abundante agua",
  "With protein-heavy meals if labelled": "Con comidas ricas en proteína si la etiqueta lo indica",
};

const BAND: Record<string, string> = {
  Quiet: "Tranquila",
  Steady: "Estable",
  Charged: "Cargada",
  Hyper: "Muy alta",
  Drained: "Agotada",
  Low: "Baja",
  High: "Alta",
};

const WEATHER_ES: Record<string, string> = {
  Quiet: "Clima tranquilo",
  Steady: "Clima estable",
  Charged: "Clima con impulso",
  Hyper: "Clima muy intenso",
  Drained: "Clima de recuperación",
  Low: "Poca energía hoy",
  High: "Mucha energía hoy",
};

const DAY_ADJ_ES: Record<string, string> = {
  Quiet: "Día tranquilo",
  Steady: "Día estable",
  Charged: "Día con impulso",
  Hyper: "Día muy intenso",
  Drained: "Día de recuperación",
  Low: "Día suave",
  High: "Día de mucha energía",
};

const SPACE_ES: Record<string, string> = {
  alone: "a solas",
  focus: "enfoque",
  out: "fuera",
  people: "con gente",
  nature: "naturaleza",
};

const BRIDGE_NAME_ES: Record<string, string> = {
  Mind: "Puente mental",
  Head: "Puente de la Cabeza",
  Ajna: "Puente del Ajna",
  Throat: "Puente de la Garganta",
  G: "Puente del Centro G",
  Heart: "Puente del Corazón",
  Spleen: "Puente del Bazo",
  Sacral: "Puente del Sacral",
  "Solar Plexus": "Puente del Plexo Solar",
  Root: "Puente de la Raíz",
};

const CONSIDER = " (consider adding)";

function esCenterList(raw: string): string {
  return raw
    .split(/,\s*/)
    .map((c) => displayCenter(c.trim(), "es"))
    .join(", ");
}

function translateWeatherToken(raw: string): string {
  const parts = raw.split(/\s*\/\s*/).map((part) => {
    const t = part.trim();
    if (t === "today's sky") return "el cielo de hoy";
    if (BAND[t]) return BAND[t].toLowerCase();
    if (SPACE_ES[t]) return SPACE_ES[t];
    return displayCenter(t, "es");
  });
  return parts.join(" / ");
}

export function localizeProtocolTextEs(raw: string | null | undefined): string {
  const text = String(raw ?? "");
  if (!text) return text;
  const exact = EXACT[text];
  if (exact) return exact;
  if (text.endsWith(CONSIDER)) {
    const base = text.slice(0, -CONSIDER.length);
    const mapped = EXACT[base];
    return `${mapped || base} (opcional para añadir)`;
  }
  const matchesWeather = text.match(/^Matches today's (.+) weather\.$/);
  if (matchesWeather) {
    return `Encaja con el clima de hoy: ${translateWeatherToken(matchesWeather[1])}.`;
  }
  const guardStrat = text.match(/^Follow Strategy \((.+)\) · decide with Authority \((.+)\)\.$/);
  if (guardStrat) {
    const st =
      guardStrat[1] === "your chart strategy"
        ? "tu estrategia"
        : displayStrategy(guardStrat[1], "es");
    const au =
      guardStrat[2] === "your body's yes"
        ? "el sí de tu cuerpo"
        : displayAuthority(guardStrat[2], "es");
    return `Sigue tu Estrategia (${st}) · decide con tu Autoridad (${au}).`;
  }
  const osTheme = text.match(/^(.+) operating system \+ open-center hygiene$/);
  if (osTheme) {
    return `Diseño de ${displayType(osTheme[1], "es")} + higiene de centros abiertos`;
  }
  const typeOs = text.match(/^(.+) Type OS: clear borrowed noise before you engage\.$/);
  if (typeOs) {
    const label = typeOs[1] === "Your" ? "Tu diseño" : `Diseño de ${displayType(typeOs[1], "es")}`;
    return `${label}: suelta el ruido prestado antes de involucrarte.`;
  }
  const bridgeWhy = text.match(/^(.+) bridge wants certainty: don't feed it with more inputs\.$/);
  if (bridgeWhy) {
    const rawName = bridgeWhy[1].trim();
    const bridgeLabel = BRIDGE_NAME_ES[rawName] || `Puente hacia ${displayCenter(rawName, "es")}`;
    return `El ${bridgeLabel} busca certeza: no lo alimentes con más estímulos.`;
  }
  const focusWhy = text.match(
    /^(Quiet|Steady|Charged|Hyper|Drained|Low|High) \/ (alone|focus|out|people|nature): fewer tabs keeps temporary definition from looping\.$/,
  );
  if (focusWhy) {
    return `${BAND[focusWhy[1]]} / ${SPACE_ES[focusWhy[2]]}: menos pestañas evitan que la definición temporal siga dando vueltas.`;
  }
  const dayUse = text.match(
    /^(Quiet|Steady|Charged|Hyper|Drained|Low|High) day\. Use what you own\. Skip extra stimulants\.$/,
  );
  if (dayUse) {
    return `${DAY_ADJ_ES[dayUse[1]]}. Usa lo que ya tienes. Evita estimulantes extra.`;
  }
  const skyNoteBridge = text.match(
    /^Channel (\d+-\d+) \(([^)]+)\) bridged involving ([^:]+): temporary conditioning; don't over-identify\.$/,
  );
  if (skyNoteBridge) {
    const chName = displayChannelName(skyNoteBridge[1], skyNoteBridge[2], "es");
    return `Canal ${skyNoteBridge[1]} (${chName}) puenteado con ${esCenterList(skyNoteBridge[3])}: condicionamiento temporal; no te identifiques con él.`;
  }
  const skyNoteNewly = text.match(/^Temporary definition in (.+): expect unfamiliar pressure\.$/);
  if (skyNoteNewly) {
    return `Definición temporal en ${esCenterList(skyNoteNewly[1])}: espera una presión poco habitual.`;
  }
  const directiveBridge = text.match(
    /^Channel (\d+-\d+) \(([^)]+)\) is bridged today involving ([^.]+)\. Expect temporary conditioning on open centers; favor the evening wind-down stack and pause extra stimulants\.$/,
  );
  if (directiveBridge) {
    const chName = displayChannelName(directiveBridge[1], directiveBridge[2], "es");
    return `El Canal ${directiveBridge[1]} (${chName}) está puenteado hoy con ${esCenterList(directiveBridge[3])}. Espera condicionamiento temporal en tus centros abiertos; prioriza la calma nocturna y pausa los estimulantes extra.`;
  }
  const chip = text.match(/^(Quiet|Steady|Charged|Hyper|Drained|Low|High) · (.+)$/);
  if (chip) {
    const right = EXACT[chip[2]] || displayCenter(chip[2], "es");
    return `${BAND[chip[1]]} · ${right}`;
  }
  const weather = text.match(/^(Quiet|Steady|Charged|Hyper|Drained|Low|High) weather: (.+)$/);
  if (weather) {
    const tail = EXACT[weather[2]] || weather[2];
    return `${WEATHER_ES[weather[1]]}: ${tail}`;
  }
  const sky = text.match(/^Sun in Gate (\d+) Line (\d+) \/ Earth in Gate (\d+) Line (\d+)$/);
  if (sky) {
    return `Sol en Puerta ${sky[1]} Línea ${sky[2]} / Tierra en Puerta ${sky[3]} Línea ${sky[4]}`;
  }
  const slotPrefix = text.match(/^(Morning|Midday|Evening): (.+)$/);
  if (slotPrefix) {
    const slotEs = EXACT[slotPrefix[1]] || slotPrefix[1];
    return `${slotEs}: ${localizeProtocolTextEs(slotPrefix[2])}`;
  }
  return text;
}
