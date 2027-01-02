import type { CenterKey } from "../hdCopy";
import { CHANNEL_COPY } from "./hdChannelCopy.es";
import { PROFILE_COMBO_ESSAYS } from "./hdProfileCombos.es";

export const TYPE_COPY: Record<string, { summary: string; learnMore: string }> = {
  "Generator": {
    "summary": "Construyes mejor cuando algo real enciende un sí visceral. (Tipo: Generador)",
    "learnMore": "Cuentas con una energía de trabajo constante que se activa cuando la vida te ofrece algo a lo que responder: en Diseño Humano ese motor se llama Sacral. Vibra con claridad cuando te involucras en lo correcto y se apaga cuando no. Estás aquí para construir y responder a lo que la vida pone frente a ti, no para inventar el siguiente paso en la mente y empujarlo al mundo.\n\nTu Estrategia es esperar para responder. Aparece una persona, una pregunta, un sonido o una oportunidad, y tu cuerpo contesta con un sí, un no o un todavía no, a menudo antes de que puedas explicar por qué. Esa respuesta visceral es mucho más confiable que un plan ingenioso.\n\nLa satisfacción es la señal de que vas por buen camino: el trabajo o el día te iluminan por dentro. La frustración es la luz de alerta: iniciaste desde la presión, dijiste que sí por complacer a alguien o te quedaste en algo con lo que tu Sacral nunca estuvo de acuerdo. Dale a tu vientre algo real a lo que responder y sigue lo que sientes de verdad, no la historia sobre lo que deberías querer."
  },
  "Manifesting Generator": {
    "summary": "Avanzas rápido en cuanto algo es un sí real, y avisas antes de cambiar de rumbo. (Tipo: Generador Manifestante)",
    "learnMore": "Cuentas con una energía de trabajo constante que se activa cuando la vida te ofrece algo a lo que responder (en Diseño Humano ese motor se llama Sacral) y con una conexión hacia la Garganta, así que cuando algo es un sí verdadero puedes moverte rápido, saltar pasos y sostener más de un interés a la vez. Esa velocidad no es una licencia para lanzarte desde la mente. Primero respondes (el mismo sí o no visceral que un Generador) y luego informas a las personas implicadas antes de cambiar de dirección. Informar no es pedir permiso: es reducir la fricción para que tu impulso no tome a nadie por sorpresa.\n\nLa satisfacción mezclada con una sensación de éxito aparece cuando tu Sacral está encendido y no dejas a nadie a oscuras. La frustración mezclada con ira aparece cuando te saltas la respuesta, das el salto demasiado pronto o sientes encierro en un único camino lineal. Tener múltiples pasiones no es inconstancia cuando cada paso nació de un sí real; se vuelve agotador cuando persigues cada idea para evitar la pausa que te diría cuál es realmente tuya."
  },
  "Manifestor": {
    "summary": "Tu diseño está hecho para iniciar y para avisar a las personas afectadas antes de actuar. (Tipo: Manifestador)",
    "learnMore": "Tu diseño está hecho para iniciar: sentir un impulso interior y comenzar sin esperar a que el mundo te lo pida primero. En Diseño Humano, un motor conectado a tu Garganta te da impacto: la gente percibe tu llegada. Ese impacto es la razón por la que informar importa tanto. Antes de actuar, cuenta a las personas implicadas qué estás a punto de hacer. Informar no es pedir permiso ni someter tu impulso a votación en comité; es una cortesía que baja la resistencia para que tu fuerza pueda avanzar.\n\nLa paz es la firma del Manifestador que es libre para iniciar y recuerda informar. La ira surge cuando otras personas intentan controlar tu ritmo, o cuando entras en acción sin decir nada y quienes te rodean tienen que adivinar qué ocurre. No estás aquí para esperar una respuesta Sacral como el Generador. Protege el silencio suficiente para escuchar tu impulso, actúa y avisa a las personas adecuadas, para que tu independencia no tenga que librar batallas innecesarias."
  },
  "Projector": {
    "summary": "Ves los sistemas con claridad: comparte esa mirada donde te inviten a entrar. (Tipo: Proyector)",
    "learnMore": "Ves a las personas y los sistemas con una claridad poco común, y estás aquí para guiar más que para desgastarte trabajando sin pausa. No tienes un motor Sacral constante, así que tu energía no está hecha para sostener el mismo ritmo de acción todo el día que un Generador. Tu energía se recarga mediante el reconocimiento (que vean lo que de verdad percibes) y mediante un descanso real.\n\nTu Estrategia es esperar la invitación, sobre todo para el trabajo, el amor y cualquier consejo importante. Una invitación ocurre cuando alguien reconoce tu mirada y te abre la puerta. No consiste en insistir hasta que ceda, ni en ofrecer un diagnóstico que nadie pidió. Que reconozcan tu visión es tu combustible; sin eso, incluso el consejo más brillante te agota.\n\nEl éxito es tu firma: las personas adecuadas te invitan a los espacios correctos y tu guía cala hondo. La amargura aparece cuando persigues, te esfuerzas por demostrar tu valor o das consejos que nadie solicitó. Esa amargura es información útil, no un defecto de carácter: suele indicar que gastaste energía sin reconocimiento. Cuida tu descanso, comparte donde te inviten y deja que \"todavía no\" sea una respuesta completa."
  },
  "Reflector": {
    "summary": "Percibes a fondo a las personas y los lugares: las grandes decisiones suelen pedir un ciclo lunar completo. (Tipo: Reflector)",
    "learnMore": "No tienes centros definidos, lo que significa que percibes y reflejas a las personas y los lugares que te rodean en lugar de funcionar con un clima interior fijo. Ese es un don de discernimiento: sientes la salud de un espacio, una ciudad o una relación con más honestidad que la mayoría. Por eso el entorno importa tanto. La comunidad adecuada te hace sentir sorprendentemente fiel a ti; la equivocada te deja cargando el estado de ánimo de todo el mundo.\n\nPara las decisiones importantes, conviene esperar un ciclo lunar (unos veintiocho días), así puedes sentir la opción desde distintos climas interiores en lugar de decidir en un solo día intenso. No se trata de indecisión, sino de profundidad. La claridad que sobrevive a un ciclo completo es realmente tuya.\n\nLa sorpresa y el deleite son la firma de un Reflector en un entorno sano. La decepción llega cuando decides demasiado rápido o te quedas en un sitio que no te corresponde. Trata el entorno como tu palanca principal y observa en quién te conviertes junto a distintas personas, en vez de forzar una personalidad fija que nunca estuvo hecha para permanecer igual en cada espacio."
  }
};

export const STRATEGY_COPY: Record<string, { summary: string; learnMore: string }> = {
  "To Respond": {
    "summary": "Espera algo real a lo que responder: un sí visceral supera a un plan ingenioso.",
    "learnMore": "Tu diseño está hecho para involucrarse después de que la vida te ofrece algo a lo que responder: una persona, una pregunta, una invitación, un sonido o una oportunidad que surge fuera de tu mente. Tu Sacral emite una respuesta visceral constante: se ilumina con un sí, se apaga con un no o queda poco clara cuando aún no es el momento. Esa señal es más rápida y honesta que un plan brillante. Esperar para responder no es pasividad: es dejar que el mundo inicie la conversación para que tu energía se encuentre con algo real.\n\nEn la práctica, esto significa hacer una pausa antes de ofrecerte, postularte o inventar el siguiente movimiento. Dale a tu cuerpo algo concreto frente a lo que reaccionar. Un sí suele sentirse como calidez, expansión o un \"ajá\" inconfundible. Un no se siente plano, pesado o como si tuvieras que convencerte a la fuerza. Si no es un sí claro, trátalo como un no o un todavía no, en vez de convertirlo en un acertijo mental.\n\nCuando respondes correctamente, el trabajo y las relaciones suelen tener más fluidez y menos desgaste: eso es satisfacción. Cuando inicias desde la presión, el deseo de complacer o una historia sobre lo que deberías querer, crece la frustración. Úsala como información: probablemente dijiste que sí sin un sí Sacral, o estás empujando un plan que nadie puso realmente frente a ti."
  },
  "To Respond (then inform)": {
    "summary": "Espera un sí visceral y luego avisa a las personas implicadas antes de actuar.",
    "learnMore": "Aun con tu velocidad, primero esperas para responder antes de moverte. Aparece una persona, una pregunta o una oportunidad, y tu Sacral contesta con un sí, un no o un todavía no. Esa comprobación visceral sigue yendo primero: la rapidez no es permiso para lanzarte desde la mente. Tras un sí verdadero, avisa a las personas implicadas qué estás por hacer o que vas a cambiar de rumbo. Informar no es pedir permiso: es reducir la fricción para que tu ritmo ágil y capaz de saltar pasos no tome a nadie desprevenido.\n\nEn el día a día, la secuencia es: esperar algo real, sentir la respuesta del cuerpo y luego nombrar el siguiente paso antes de sumergirte en él. Un breve \"voy a tomar esto y dejar aquello\" suele evitar la resistencia que se siente como si el mundo frenara en seco. Si el Sacral guarda silencio, no llenes ese vacío con un plan solo porque sabes ejecutar rápido.\n\nCuando esta Estrategia funciona, avanzas a tu ritmo natural sin tener que reparar sorpresas todo el tiempo. Cuando omites la respuesta o te olvidas de informar, suelen llegar la frustración y una oleada de ira: ya sea porque te comprometiste sin un sí, o porque otras personas intentan controlar un cambio del que nunca supieron. Baja el ritmo apenas lo suficiente para responder y luego informar; después, permítete ir rápido."
  },
  "To Inform": {
    "summary": "Antes de empezar, avisa a las personas implicadas: es cortesía, no permiso.",
    "learnMore": "Tu diseño está hecho para empezar desde un impulso interior, sin esperar a que el mundo te lo pida primero. La Estrategia que hace funcionar esa iniciativa es informar antes de actuar: cuenta a las personas relevantes qué estás a punto de hacer. Informar no es pedir permiso ni someter tu impulso a votación. Es una cortesía que reduce la resistencia, porque la gente percibe el impacto del Manifestador antes de que llegue y se tensa cuando tiene que adivinar.\n\nEn la práctica, elige a las personas que realmente se verán afectadas por tu decisión (tu pareja, un equipo, la gente con quien vives) y dales un aviso claro. No hace falta una larga justificación. Basta con \"voy a empezar esto\" o \"necesito la tarde sin interrupciones\". Luego avanza. Esperar a que todo el mundo se sienta cómodo suele apagar el impulso; desaparecer sin decir palabra suele provocar justo el control y el rechazo que buscabas evitar.\n\nLa paz es la sensación de poder iniciar en libertad recordando informar. La ira sube cuando otras personas intentan gestionar tu ritmo, o cuando te lanzas a la acción en silencio y quienes te rodean deben lidiar con la sorpresa. Protege el silencio necesario para escuchar tu impulso, avisa a las personas adecuadas y actúa, para que tu independencia no libre batallas innecesarias."
  },
  "Wait for the Invitation": {
    "summary": "Comparte tu guía donde reconozcan tu mirada y te inviten a participar.",
    "learnMore": "Tu puerta de entrada correcta es esperar a que reconozcan tu valía y te inviten, especialmente en el trabajo, el amor y cualquier consejo importante. Una invitación viene de alguien que ve lo que realmente percibes y te pide entrar. No es tocar la puerta hasta que se abra, ni ofrecer un diagnóstico que nadie solicitó. Que reconozcan tu mirada es tu combustible; sin ello, hasta la guía más brillante te desgasta.\n\nEn la vida cotidiana esto puede parecer más lento que el ritmo de la cultura actual. Igual puedes vivir, aprender y mantener tu visibilidad; la Estrategia trata de no forzar las grandes puertas. Comparte tu visión donde la hayan pedido y deja que los pequeños reconocimientos se acumulen. Si notas que estás tratando de demostrar cuánto puedes aportar, suele ser la mente intentando fabricar una invitación que aún no llega.\n\nEl éxito es la sensación de que las personas indicadas te llevaron a los espacios adecuados y tu guía dejó huella. La amargura aparece cuando persigues, das de más o aconsejas sin que te lo pidan. Esa amargura es información valiosa, no un defecto personal: suele señalar que entregaste energía sin reconocimiento. Cuida tu descanso, espera la invitación y deja que \"todavía no\" sea una respuesta completa."
  },
  "Wait a Lunar Cycle": {
    "summary": "Para las grandes decisiones, tómate cerca de un mes para que la claridad se asiente.",
    "learnMore": "Para las decisiones importantes, tu Estrategia es esperar un ciclo lunar (unos veintiocho días) en lugar de decidir en un solo día cargado de emoción. Al no tener centros definidos, absorbes a las personas y los lugares a tu alrededor. Una sola conversación o un único estado de ánimo pueden sentirse como certeza absoluta cuando en realidad reflejan el ambiente del momento. El tiempo te permite sentir la misma opción desde muchos climas interiores hasta que permanece algo estable.\n\nEsto no significa que no puedas elegir qué almorzar o responder un correo sencillo. Significa que los grandes compromisos (dónde vivir, con quién compartir tu vida, un empleo, una mudanza) merecen un recorrido más largo. Conversa con distintas personas, visita el lugar más de una vez y observa cómo te sientes junto a esa opción, en vez de forzar una identidad igual en cada sitio. No es indecisión: es explorar a fondo.\n\nLa sorpresa y el deleite aparecen cuando una elección sigue sintiéndose tuya después de un ciclo completo, sobre todo en un entorno que te corresponde. La decepción llega cuando decides demasiado rápido o permaneces en un lugar que solo se sintió bien un día. Trata el tiempo y el entorno como tus palancas principales, y confía en la claridad que sobrevive al paso del mes."
  }
};

export const AUTHORITY_COPY: Record<string, { summary: string; learnMore: string }> = {
  "Emotional (Solar Plexus)": {
    "summary": "Las respuestas claras llegan después de que se mueven las emociones: consulta con la almohada las decisiones importantes.",
    "learnMore": "Tus respuestas claras llegan después de que las emociones se han movido, no en la cresta ni en el fondo. En Diseño Humano esto se llama Autoridad Emocional (Plexo Solar). Consulta con la almohada las decisiones importantes. Los sentimientos se desplazan en lugar de llegar como un veredicto definitivo. Un pico de entusiasmo puede hacer que casi todo parezca un sí para siempre; un bajón puede hacer que algo valioso parezca imposible. La claridad nace cuando ya atravesaste más de un punto de la ola: a menudo tras una noche de sueño y, a veces, tras varios días.\n\nEn la práctica, no firmes, no te comprometas ni des tu respuesta final en pleno auge ni en pleno desánimo. Puedes notar la primera emoción y, aun así, esperar. \"Necesito reposar esto\" es una respuesta completa. Habla si te ayuda a percibir la ola, pero no dejes que una conversación persuasiva se convierta en la decisión. La mente querrá congelar un estado de ánimo en una historia; tu tarea es dejar que el clima cambie y ver qué permanece.\n\nCuando honras la ola, las decisiones se sienten serenas más que dramáticas: simplemente sabes, sin tanta urgencia ni calor. Cuando decides en plena subida o en plena caída, suelen llegar el arrepentimiento y las dudas posteriores, no por falta de constancia, sino porque tomaste un pronóstico pasajero por el clima de siempre. Dales tiempo a las elecciones importantes y confía en la respuesta que sigue siendo cierta después de que la ola pasa."
  },
  "Sacral": {
    "summary": "Confía en el sí o no visceral en el presente: si no es claro, es un no o un todavía no.",
    "learnMore": "Tu autoridad es la Autoridad Sacral: en el presente, tu cuerpo responde con un sí o un no visceral, a menudo mediante un sonido, un impulso hacia algo o una sensación plana fácil de pasar por alto si te distraes dando explicaciones. No es un plan a cinco años. Es una respuesta a lo que tienes delante ahora mismo. Si no es un sí claro, es un no o un todavía no. Un quizá que necesitas justificar suele ser la mente intentando pasar por encima del vientre.\n\nEn la práctica, hazte preguntas que el cuerpo pueda contestar, no discursos largos. \"¿Quiero esto?\" \"¿Es un sí para el martes?\" Presta atención a la expansión, la vitalidad o un \"ajá\" espontáneo frente a la rigidez, la apatía o la necesidad de convencerte. Otras personas pueden ofrecerte opciones; no pueden sentir tu Sacral por ti. Si necesitas tiempo, quizá sea porque aún no hay nada concreto a lo que responder: pide una propuesta más clara en vez de forzar una decisión mental.\n\nCuando sigues al vientre, la energía suele mantenerse disponible para aquello a lo que dijiste sí. Cuando lo ignoras por cortesía, por impresionar o por mantener coherencia con un plan antiguo, crece la frustración y el cuerpo se vuelve pesado. Confía en la respuesta del instante incluso antes de saber explicarla; deja que las razones vengan después del sí o el no, nunca antes."
  },
  "Splenic": {
    "summary": "Un instinto sereno sobre seguridad y momento oportuno en el presente: fácil de tapar con la mente.",
    "learnMore": "Tu autoridad es la Autoridad Esplénica: una certeza silenciosa e instintiva en el momento sobre la salud, la seguridad y el momento oportuno. El Bazo habla una sola vez, en voz baja, y no discute. Puede sentirse como un repentino \"esto está bien\" o \"vete ahora\", sin discurso añadido. La mente hace mucho más ruido, así que resulta fácil desestimar esa señal segundos después y llamar sabiduría al razonamiento.\n\nEn la práctica, nota el primer destello (una sensación de bienestar, un toque de cautela, la percepción de que el momento es adecuado o no) y dale más peso que a la historia que llega después. Las señales del Bazo hablan del ahora, no de construir un argumento para el mes próximo. Tal vez no recibas un segundo aviso con las mismas palabras. Escribir después de lo ocurrido puede ayudarte a reconocer tu propio lenguaje instintivo, pero la decisión ocurre en el presente, no en una hoja de cálculo.\n\nCuando confías en ella, la vida suele volverse más simple y segura, incluso si no puedes justificar cada elección ante el resto. Cuando la pasas por alto, quizá digas más tarde \"lo sabía\": esa frase suele ser el Bazo que ignoraste. No confundas las espirales de ansiedad ni el miedo ajeno con una verdadera señal esplénica; la auténtica es breve, callada y específica para este instante."
  },
  "Ego / Heart": {
    "summary": "Decide según lo que honestamente deseas sostener y puedes seguir prometiendo.",
    "learnMore": "Tu autoridad es la Autoridad del Ego (o del Corazón): decides a través de la voluntad y el compromiso honesto, es decir, lo que puedes prometer de manera sostenible y respaldar de verdad. No se trata de demostrar que tienes fuerza para hacerlo todo. Se trata de si tu corazón realmente está en esa promesa y si cuentas con la voluntad para cumplirla sin abandonarte en el camino.\n\nEn la práctica, pregúntate \"¿puedo comprometerme con esto?\" y \"¿seguiré respetándome si mantengo esta promesa?\" en lugar de \"¿esto impresionará a la gente?\". Un sí correcto tiene la textura del \"quiero hacerlo\": la disposición de respaldarlo con tu nombre. Un no puede ser igual de limpio: no negociarás tu voluntad solo para parecer confiable. Hacer menos compromisos, pero más verdaderos, suele funcionar mucho mejor que apilar obligaciones que luego te toca arrastrar a la fuerza.\n\nCuando honras esta autoridad, tu palabra tiene peso ante ti y ante quienes te rodean, y el esfuerzo se siente elegido en vez de impuesto. Cuando dices sí para demostrar tu valía, o no por temor a que te tilden de egoísta, el corazón se agota y aparece el resentimiento. Decide desde lo que honestamente puedes querer y luego cumple esas promesas: así opera tu autoridad, no por el tamaño de la carga."
  },
  "Self-Projected": {
    "summary": "Dilo en voz alta: escuchas tu dirección en tu propia voz.",
    "learnMore": "Tu autoridad es la Autoridad Autoproyectada: escuchas tu dirección al expresarla en voz alta. La claridad vive en tu voz y en tu identidad (al oírte hablar sobre la elección), no en analizar cada ángulo en silencio. Importan tanto quienes te escuchan como el entorno adecuado. No buscas que decidan por ti, sino un espacio donde tus propias palabras te muestren quién eres frente a esa opción.\n\nEn la práctica, convérsalo con personas que sepan escuchar sin apurarse a arreglarte ni a convencerte. Nota qué te oyes decir y cómo cambia tu tono al describir un camino frente a otro. Una dirección verdadera suele sonar a reconocimiento propio: las palabras cobran vida. Si te quedas en silencio, si te interrumpen o si empiezas a interpretar la respuesta que crees que esperan, cambia de lugar y vuelve a hablar.\n\nCuando esto funciona, sales de la conversación sabiendo más que al entrar, aunque la otra persona apenas te haya dado consejos. Cuando decides únicamente en la cabeza, o en un entorno que distorsiona quién eres, puedes sentir que pierdes el norte o que aceptaste la identidad de alguien más. Rodéate de voces y espacios que te permitan oírte, y sigue luego lo que te escuchaste decir."
  },
  "Lunar": {
    "summary": "Concede cerca de un mes de exploración a las grandes decisiones antes de cerrarlas.",
    "learnMore": "Tu autoridad es la Autoridad Lunar, propia de tu diseño de Reflector: las decisiones importantes necesitan un ciclo lunar completo para explorarse antes de quedar fijas. Como no tienes centros definidos, cada día puede teñir la elección de un matiz distinto. Una conversación puede parecer destino; una semana después la misma opción puede sentirse vacía. Aquí el tiempo no es retraso: es la manera en que se construye tu claridad.\n\nEn la práctica, dale aproximadamente un mes a las decisiones de peso. Visita el lugar más de una vez, conversa con distintas personas y anota cómo se siente la elección a lo largo de varios días en vez de fiarte de un único pico emocional o un mal día. Las decisiones cotidianas no necesitan veintiocho días; reserva ese recorrido largo para aquello que transforma tu entorno, tu trabajo o tus relaciones. No te falta decisión: tu diseño está hecho para profundizar.\n\nLa sorpresa y el deleite indican que esperaste lo suficiente en un sitio que encaja contigo. La decepción suele señalar que convertiste un reflejo pasajero en un sí permanente, o que te quedaste donde nunca llegaste a sentirte en casa. Deja que el ciclo se complete y elige entonces lo que sigue siendo verdad."
  },
  "Mental / Environmental (Outer Authority)": {
    "summary": "Apóyate en personas de confianza y espacios sanos: la mente refleja, no manda por su cuenta.",
    "learnMore": "Esta es la Autoridad Mental (también llamada autoridad externa): no tienes una autoridad interna de motor que decida desde una ola emocional constante, una respuesta Sacral, el Bazo o la voluntad del Corazón. Tu mente es excelente para reflexionar, comparar y poner las cosas en palabras, pero no está hecha para mandar por su cuenta. La claridad surge en entornos saludables y junto a personas de confianza que te hagan de espejo: los espacios correctos te ayudan a ver, mientras los equivocados te hacen girar en círculos mentales.\n\nEn la práctica, no cierres una decisión importante en aislamiento ni bajo estrés. Lleva la pregunta de paseo, siéntate con personas que escuchan bien y observa cómo se siente la misma opción en distintos contextos. No buscas un argumento más ruidoso en la cabeza, sino lo que se aclara cuando el ambiente acompaña. Las demás personas son espejos y cajas de resonancia; no deberían volverse un comité que decide por ti.\n\nCuando esto funciona, las decisiones se vuelven más serenas y evidentes después de buena compañía y un buen lugar, como si la respuesta se ordenara sola. Cuando fuerzas un veredicto mental bajo presión, la duda suele volver de inmediato. Cambia de espacio, háblalo en voz alta y deja que la mente haga lo que mejor sabe: reflejar, no dar órdenes."
  }
};

export const DEFINITION_COPY: Record<string, { summary: string; learnMore: string }> = {
  "None (Reflector)": {
    "summary": "Nada queda siempre encendido por dentro: percibes y reflejas el ambiente.",
    "learnMore": "En Diseño Humano se llama Sin definición: ningún centro permanece siempre \"encendido\" de la misma manera. Eso significa que percibes y reflejas a las personas, los lugares y los estados de ánimo a tu alrededor en vez de operar con un clima interior fijo. Es un don de discernimiento: sientes la salud de un espacio con más honestidad que la mayoría. Por eso el entorno no es un detalle secundario para ti; es la condición principal para sentirte fiel a ti.\n\nEn la vida diaria tal vez notes que cambias ligeramente junto a distintas personas, y eso no es fingir. La comunidad adecuada te devuelve una versión sorprendentemente auténtica de ti. La equivocada te deja cargando el clima emocional de todo el mundo y preguntándote por qué no encuentras una personalidad fija a la que aferrarte. Mover el cuerpo a un mejor lugar suele ayudar mucho más que intentar pensar hasta lograr una identidad rígida.\n\nComo nada está conectado de forma permanente en tu interior, tu diseño está hecho para saborear la vida en ciclos en lugar de forzar un resultado siempre igual. Trata esa apertura como sensibilidad con propósito, no como una pieza que falta. Elige lugares que te cuiden de vuelta y date tiempo para descubrir quién eres tras absorber el ambiente, en vez de exigirte una definición que nunca debiste tener."
  },
  "Single": {
    "summary": "Tus temas constantes se enlazan en un solo flujo: sueles procesar sin esperar un puente.",
    "learnMore": "Tienes Definición simple: tus temas constantes se conectan como una sola corriente, de modo que lo que piensas, dices y haces está más enlazado que en una definición partida. Eso puede sentirse estable y autosuficiente: por lo general no necesitas a otra persona que sirva de \"puente\" entre dos partes separadas de ti para procesar algo por completo.\n\nEn la práctica, tal vez notes que llegas a tus conclusiones según tu propio calendario y que tu carta tiene una especie de plenitud interna. Las demás personas siguen siendo valiosas (para el vínculo, la colaboración y la perspectiva), pero no suelen llenar un hueco entre dos zonas desconectadas de tu diseño. El don es la coherencia. La sombra es encerrarte tanto en tu autosuficiencia que olvides cuánto sigues absorbiendo a través de tus centros abiertos.\n\nCuando la Definición simple funciona bien, sientes unidad desde dentro: el proceso empieza y puede terminar sin aguardar una pieza perdida. Si sientes bloqueo, suele deberse al entorno, tu Tipo o tu autoridad más que a necesitar alguien que te conecte. Confía en tu flujo unificado y acércate a otras personas para compartir conexión, no para completar un cableado que no te falta."
  },
  "Split": {
    "summary": "Funcionas en dos núcleos estables que no se unen del todo por sí solos. Algunas personas se sienten curiosamente complementarias: tienden un puente temporal.",
    "learnMore": "Tienes Definición partida: funcionas con dos núcleos estables de temas constantes que no se conectan plenamente mediante tus propios canales. La energía no fluye de manera automática de una parte de ti a la otra. El espacio entre ambos es la partición. Las puertas puente (activaciones que no tienes y que otras personas o los tránsitos pueden aportar) suelen sentirse magnéticas porque enlazan temporalmente las dos mitades.\n\nEn la vida cotidiana quizá notes que ciertas personas te hacen sentir extrañamente en plenitud, con más elocuencia o capacidad para destrabar algo que estaba estancado. Esa química suele ser el puente, no la prueba de que sean tu destino. Puede ser maravillosa, y también puede generar dependencia si delegas tu sensación de integridad en quien aparezca para llenar el vacío. Observa quién o qué te tiende un puente: una persona, un lugar, una conversación o incluso un rato a solas después de mucha estimulación.\n\nEl don de la Definición partida es la perspectiva: ves más de una forma de estar en tu propio interior, y los vínculos pueden ayudarte literalmente a pensar o actuar de principio a fin. El trabajo consiste en reconocer el imán sin abandonar tu propia autoridad. No tienes que fundirte con cada persona que te sirve de puente. Deja que las personas aporten conexión y decide siempre desde ti."
  },
  "Triple Split": {
    "summary": "Tres núcleos separados: la variedad de personas y lugares suele ayudarte a completar el proceso.",
    "learnMore": "Tienes Definición triple partida: tres áreas definidas que no se enlazan entre sí mediante tus propios canales. Por eso procesar suele suceder por partes. Puede que necesites más variedad de personas y espacios que alguien con Definición simple o partida, no por falta de enfoque, sino porque distintos entornos conectan distintas piezas de tu circuito.\n\nEn la práctica, una sola conversación o una misma habitación rara vez bastan para sentir que algo se procesó del todo. Moverte a lo largo del día (personas diversas, una caminata entre reuniones, un cambio de escenario) puede lograr mucho más que quedarte junto a un único interlocutor hasta forzar una conclusión. No hay nada roto en ti por necesitar circulación; tu diseño es modular. La presión por \"decidir ya\" dentro de un entorno cerrado suele jugar en contra.\n\nCuando esto funciona, un panorama más amplio toma forma después de recorrer unos cuantos contextos, y sientes mayor plenitud sin depender de una sola persona para completarte. Cuando no, pueden aparecer la dispersión, la impaciencia contigo o un apego excesivo hacia quien enlazó brevemente dos de tus tres partes. Regálate contacto variado y un poco de tiempo, y deja que las piezas se acomoden en una sola decisión."
  },
  "Quadruple Split": {
    "summary": "Cuatro núcleos separados: el entorno y el momento importan muchísimo para sentir integridad.",
    "learnMore": "Tienes Definición cuádruple partida: cuatro áreas definidas separadas, algo poco frecuente y sumamente modular. Tu energía constante llega en piezas distintas en lugar de una o dos corrientes. Sentir plenitud suele depender más del entorno y del momento oportuno que para la mayoría, no porque te falte nada esencial, sino porque los puentes entre esas partes no vienen integrados en tu carta.\n\nEn la vida diaria quizá necesites todavía más circulación: distintas personas, distintos lugares y tiempo suficiente para que las piezas se encuentren. Una relación demasiado intensa o una jornada encerrada en un solo sitio puede dejar parte de tu energía apagada. Aquí la variedad es funcional, y la paciencia también. No estás aquí para sentirte como una única corriente fusionada todo el tiempo.\n\nEl don es la flexibilidad y una mirada de amplio alcance: puedes sostener varios registros a la vez sin reducirlos a uno solo. La tensión surge si te exiges una unidad interior constante o si te aferras a quien conecta momentáneamente las piezas. Recorre distintos entornos, deja que el tiempo haga su parte y mide tu plenitud a lo largo de un día o una semana, no en un instante congelado."
  }
};

export const PROFILE_LINES: Record<number, { name: string; brief: string }> = {
  "1": {
    "name": "Investigador",
    "brief": "Necesita una base sólida: investigar, estudiar y sentir seguridad antes de confiar en el terreno. La línea 1 excava hacia los cimientos: datos, marcos y pruebas vividas de que algo es lo bastante seguro para sostenerse. Cuando la base se siente frágil, aparecen la ansiedad y el exceso de preparación; cuando se siente firme, enseñas y compartes con autoridad serena. Estás aquí para saber lo suficiente como para que otras personas puedan apoyarse en lo que has investigado."
  },
  "2": {
    "name": "Ermitaño",
    "brief": "Dones naturales que otras personas señalan; necesita tiempo a solas y que le inviten (no que le fuercen) a compartir. La línea 2 guarda un talento que suele verse sencillo desde fuera y misterioso para quien lo lleva: la gente nota lo que haces sin que lo intentes. La soledad recarga el don; actuar bajo demanda lo agota. El patrón sano combina tiempo en retirada con llamados sinceros que te invitan a salir, no presión para aparecer en cada espacio."
  },
  "3": {
    "name": "Mártir",
    "brief": "Aprende por ensayo y error: vínculos que se crean y se rompen, descubrimiento mediante la experiencia vivida. La línea 3 está diseñada para tropezar con la vida, probar qué funciona y corregir el mapa tras el contacto con la realidad. Los errores son datos, no prueba de fracaso; la resiliencia nace de reponerse y decir la verdad sobre lo que realmente pasó. Maduras reuniendo experimentos hasta que tu sabiduría vivida sirve a quienes atraviesan el mismo terreno."
  },
  "4": {
    "name": "Oportunista",
    "brief": "La red y las amistades abren puertas; la influencia viaja a través de personas conocidas. La línea 4 florece en círculos familiares: las oportunidades llegan mediante quienes ya te conocen y confían en ti, no tocando puertas en frío. La calidad de la red pesa más que su tamaño: las amistades, colegas y comunidades adecuadas se vuelven el puente. Cuando fuerzas comienzos con personas desconocidas, las puertas se atascan; cuando cuidas tus vínculos, la vida abre caminos por donde menos lo esperas."
  },
  "5": {
    "name": "Hereje",
    "brief": "Solución práctica proyectada: otras personas ven respuestas concretas en ti; conviene gestionar esas proyecciones con conciencia. La línea 5 recibe el papel de resolver la crisis: la gente proyecta que tienes la clave del momento. Eso es poderoso cuando realmente ofreces una solución universal y práctica, y agotador cuando absorbes cada expectativa y cada reproche. La claridad sobre qué problemas te corresponde resolver (y cuáles son solo proyección) mantiene honesto y eficaz el papel del hereje."
  },
  "6": {
    "name": "Modelo de Rol",
    "brief": "Proceso vital en tres etapas (ensayo → retirada → encarnación); se convierte en ejemplo vivo con el tiempo. Aproximadamente el primer tercio de la vida suele sentirse como un experimento de línea 3: probar, fallar y acumular cicatrices. Luego llega una fase de observación en lo alto (el llamado tejado), donde das un paso atrás, miras e integras antes de entrar en cada batalla. Más adelante desciendes como Modelo de Rol: no para predicar teoría, sino para encarnar lo vivido y mostrar un camino creíble."
  }
};

export function profileLearnMore(profile: string): string {
  const key = profile.trim();
  if (PROFILE_COMBO_ESSAYS[key]) return PROFILE_COMBO_ESSAYS[key];
  const m = /^(\d)\s*\/\s*(\d)$/.exec(key);
  if (!m) {
    return "Tu Perfil es el par de líneas de tu Sol de Personalidad y tu Sol de Diseño: el papel que juegas conscientemente y el que encarnas con el cuerpo.";
  }
  const a = Number(m[1]);
  const b = Number(m[2]);
  const pa = PROFILE_LINES[a];
  const pb = PROFILE_LINES[b];
  return (
    `Perfil ${a}/${b} (${pa?.name || "?"} / ${pb?.name || "?"})\n\n` +
    `Línea ${a} (${pa?.name || "?"}), consciente\n${pa?.brief || ""}\n\n` +
    `Línea ${b} (${pb?.name || "?"}), inconsciente\n${pb?.brief || ""}`
  );
}

export const CENTER_COPY: Record<CenterKey, { defined: string; open: string; bodyHint: string }> = {
  "Head": {
    "defined": "Presión mental e inspiración constantes: las preguntas surgen desde dentro en torno a un tema estable.",
    "open": "Absorbes las preguntas e inspiraciones del ambiente; no cada acertijo te toca resolverlo.",
    "bodyHint": "Presión de inspiración, temas del eje pineal/pituitario y carga de estimulación mental."
  },
  "Ajna": {
    "defined": "Forma constante de pensar: un estilo mental confiable para procesar ideas.",
    "open": "Absorbes múltiples perspectivas: cuida el exceso de análisis y la adicción a la certeza.",
    "bodyHint": "Visualización, análisis y temas de carga cognitiva o neurotransmisores."
  },
  "Throat": {
    "defined": "Expresión constante: la energía busca decirse o hacerse realidad.",
    "open": "Absorbes presión por hablar: espera el momento de tu cuerpo antes de forzar una salida.",
    "bodyHint": "Voz, tiroides, expresión hacia afuera y ritmo metabólico de la comunicación."
  },
  "G": {
    "defined": "Identidad y dirección constantes: una sensación más firme de quién eres.",
    "open": "Absorbes la dirección del espacio: busca lugares que se sientan como hogar.",
    "bodyHint": "Identidad, dirección y temas de hígado y sangre en el mapa corporal tradicional del Diseño Humano."
  },
  "Heart": {
    "defined": "Voluntad constante: puedes hacer y sostener promesas desde el Corazón.",
    "open": "La voluntad va y viene: no demuestres tu valor sobrecargándote; descansa cuando baja.",
    "bodyHint": "Voluntad, temas de estómago, corazón y vesícula biliar, y presión por demostrar valía cuando está abierto."
  },
  "Solar_Plexus": {
    "defined": "Ola emocional constante: la claridad llega con el tiempo, no en el instante.",
    "open": "Absorbes las emociones ajenas: date tiempo para sentir qué es realmente tuyo.",
    "bodyHint": "Sistema nervioso, ola emocional y sensibilidad del eje intestino-cerebro."
  },
  "Sacral": {
    "defined": "Energía constante de trabajo y vida al responder: sí o no visceral.",
    "open": "Sin motor de trabajo constante: el descanso y las invitaciones reales importan más.",
    "bodyHint": "Vitalidad, sexualidad, capacidad de trabajo y temas de energía reproductiva y visceral."
  },
  "Spleen": {
    "defined": "Instinto constante en el presente: señales sutiles sobre seguridad y momento oportuno.",
    "open": "Absorbes miedos e instintos ajenos: distingue el ruido de una señal verdadera.",
    "bodyHint": "Intuición inmunitaria, conciencia del miedo y percepción de supervivencia en el momento."
  },
  "Root": {
    "defined": "Presión constante por moverte en torno a temas propios y estables.",
    "open": "Absorbes la prisa y el estrés de otras personas: suéltalos de forma deliberada.",
    "bodyHint": "Presión suprarrenal, química del estrés e impulso de arrancar y detenerse."
  }
};

export const DEEP_DIVE_DEFINED_CENTER_COPY: Record<CenterKey, string> = {
  "Head": "Tu mente inicia de manera constante preguntas e ideas en torno a temas que vuelven una y otra vez. Esa presión mental es tuya: no necesitas esperar al entorno para arrancar un hilo de pensamiento. Úsala para enfocar una buena pregunta y luego toma distancia antes de que cada idea nueva se convierta en una nueva tarea.",
  "Ajna": "Tienes una forma estable de pensar y dar sentido a las cosas. Puedes apoyarte en tu propio proceso incluso cuando otras personas cambian de opinión. El don es una mente en la que puedes confiar; la alerta es tratar cada conclusión como definitiva demasiado pronto.",
  "Throat": "La expresión es una parte constante de cómo opera tu energía: tu diseño está hecho para decirlo o llevarlo a la acción. Cuando algo está maduro, pide voz o movimiento. Espera tu momento oportuno y luego habla o actúa una sola vez, con claridad, en vez de forzar palabras para llenar el silencio.",
  "G": "Llevas una sensación más estable de quién eres y hacia dónde te diriges. El lugar y la dirección siguen importando, pero es menos probable que te pierdas cuando cambia el ambiente. Usa esa identidad firme para elegir el trabajo y la compañía que encajan contigo, sin reinventarte para cada contexto.",
  "Heart": "La voluntad es un recurso confiable en ti: puedes hacer una promesa y cumplirla de verdad. Eso tiene enorme fuerza en el trabajo y en las relaciones cuando te comprometes con lo que de verdad puedes terminar. Invierte esta voluntad en unas pocas promesas reales, y no la uses para probar tu valía mediante el exceso de trabajo.",
  "Solar_Plexus": "Los sentimientos se mueven en una ola que es tuya y constante: la claridad llega cuando la ola se asienta, no en el primer pico. Al decidir, dales tiempo a las elecciones importantes. En el día a día, nombra el estado de ánimo, espera y elige cuando sientas mayor calma.",
  "Sacral": "Cuentas con un motor constante de trabajo y vida que responde desde el cuerpo: un sí claro o un ahora no. Esa energía perdura cuando sigues esos síes y se agota cuando empujas sin uno. Deja que el sí del cuerpo elija la siguiente tarea; trata un no o un quizá como una señal de parada.",
  "Spleen": "Recibes señales silenciosas en el presente sobre seguridad, momento oportuno y lo que resulta sano hacer ahora. Ese instinto es una guía confiable cuando lo percibes y actúas una vez, no cuando te convences de lo contrario ni cuando lo confundes con una preocupación que quedó dando vueltas.",
  "Root": "Portas una presión constante por poner las cosas en marcha en temas que son tuyos. Bien usada, te ayuda a empezar y concluir. Mal usada, convierte cada tarea en una emergencia. Elige una sola cosa de la que trate realmente la presión, atiéndela y deja que el resto espere."
};

export const TYPE_BATTERY: Record<string, string> = {
  "Generator": "Construyes cuando algo exterior enciende un sí visceral y te agotas cuando fuerzas comienzos desde la mente. La satisfacción es la luz verde; la frustración significa que estás empujando la piedra equivocada. (Tipo: Generador)",
  "Manifesting Generator": "Responde, avisa y luego muévete. Puedes avanzar por varios carriles una vez que tu vientre dice sí, pero saltar esa señal (u olvidar informar) crea resistencia. Velocidad después de la claridad, no antes. (Tipo: Generador Manifestante)",
  "Manifestor": "Sientes impulsos por iniciar: la clave es avisar a las personas implicadas para que el mundo no frene en seco. Protege tus ventanas de inicio; no estás aquí para una disponibilidad constante. La paz es la luz verde; la ira es la luz de alerta. (Tipo: Manifestador)",
  "Projector": "Tu diseño está hecho para guiar, no para desgastarte todo el día. El reconocimiento y las invitaciones reales te recargan; perseguir te agota. El éxito es la luz verde; la amargura significa que diste de más. (Tipo: Proyector)",
  "Reflector": "Percibes el ambiente: las personas y los lugares tiñen cómo te sientes. Las grandes decisiones piden cerca de un mes lunar de exploración. Sorpresa y deleite en el lugar adecuado; decepción en el equivocado. (Tipo: Reflector)"
};

export const AUTHORITY_PLAIN: Record<string, string> = {
  "Emotional (Solar Plexus)": "Tus respuestas claras llegan después de que se mueven las emociones: consulta con la almohada las decisiones importantes.",
  "Sacral": "El sí de tu cuerpo es un sonido visceral o un impulso desde el vientre en el presente. ¿No es un sí claro? Entonces es un no (o un todavía no).",
  "Splenic": "El sí de tu cuerpo es un instinto silencioso sobre seguridad y momento oportuno: muy fácil de descartar con la mente.",
  "Ego / Heart": "El sí de tu cuerpo es lo que puedes querer y sostener con honestidad: promesas que sí puedes cumplir.",
  "Self-Projected": "El sí de tu cuerpo aparece cuando te oyes hablar del tema en la compañía adecuada.",
  "Lunar": "El sí de tu cuerpo necesita tiempo: explora la opción durante un ciclo lunar antes de cerrar grandes decisiones.",
  "Mental / Environmental (Outer Authority)": "Decides junto a personas de confianza y en espacios sanos: la mente refleja, no manda por su cuenta."
};

export const OPEN_CENTER_WATCH: Record<string, string> = {
  "Head": "Puedes absorber las preguntas de otras personas; no cada acertijo te toca resolverlo.",
  "Ajna": "Puedes probar todas las opiniones: cuida el exceso de pensamiento y la adicción a la certeza.",
  "Throat": "Puedes sentir presión por hablar o destacar: espera el momento adecuado.",
  "G": "Tu dirección puede cambiar según el espacio: cambia de lugar antes de forzar un propósito.",
  "Heart": "La voluntad puede sentirse inconstante: no pruebes tu valor comprometiéndote de más.",
  "Solar_Plexus": "Amplificas las emociones a tu alrededor: revisa qué es realmente tuyo antes de decidir.",
  "Sacral": "No tienes un motor de trabajo constante: descansar es estrategia, no fracaso.",
  "Spleen": "Puedes percibir el miedo en el ambiente: haz una pausa antes de caer en espirales de alarma por la salud.",
  "Root": "Amplificas la prisa: los plazos de otras personas no son automáticamente tuyos."
};

export function centersToWatch(undefinedCenters: string[], limit = 3): Array<{ center: string; tip: string }> {
  const order = ["Root", "Solar_Plexus", "Head", "Ajna", "Sacral", "Heart", "G", "Throat", "Spleen"];
  const open = new Set(undefinedCenters);
  const out: Array<{ center: string; tip: string }> = [];
  for (const c of order) {
    if (open.has(c) && OPEN_CENTER_WATCH[c]) {
      out.push({ center: c, tip: OPEN_CENTER_WATCH[c] });
    }
    if (out.length >= limit) break;
  }
  return out;
}

export function profilePlainLine(profile: string): string {
  const m = /^(\d)\s*\/\s*(\d)$/.exec(profile.trim());
  if (!m) return "Tu Perfil es la forma en que sales al mundo y asimilas la experiencia.";
  const a = Number(m[1]);
  const b = Number(m[2]);
  const pa = PROFILE_LINES[a];
  const pb = PROFILE_LINES[b];
  return (
    `${a}/${b}: ${pa?.name || "?"} / ${pb?.name || "?"}.\n\n` +
    `Hacia afuera (línea ${a}): ${pa?.brief || ""}\n\n` +
    `Por debajo (línea ${b}): ${pb?.brief || ""}`
  );
}

export const CHANNEL_COPY_ES: Record<string, string> = CHANNEL_COPY;

export function channelMeaning(gates: number[], name?: string): string {
  if (gates.length >= 2) {
    const key = [...gates].map(Number).sort((a, b) => a - b).join("-");
    if (CHANNEL_COPY[key]) return CHANNEL_COPY[key];
  }
  if (name) {
    const hit = Object.entries(CHANNEL_COPY).find(([, text]) =>
      text.toLowerCase().startsWith(name.toLowerCase() + " ")
    );
    if (hit) return hit[1];
  }
  return "Un canal definido es un tema constante entre dos centros: un matiz confiable de cómo se mueve y se expresa tu energía.";
}
