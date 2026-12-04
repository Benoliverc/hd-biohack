/** Other-person center voice. Self catalogs stay untouched.
 * Identical fields are the shipped self lines.
 */
import type { CenterKey } from "@/lib/hdCopy";

export const CENTER_VOICE_NL: Record<CenterKey, { defined: string; open: string; bodyHint: string }> = {
  Head: {
    defined: "Altijd-aan mentale druk en inspiratie — vragen komen vanbinnen op een betrouwbaar thema.",
    open: "{name} neemt de vragen en inspiratie van de ruimte over — niet elke puzzel is van {name} om op te lossen.",
    bodyHint: "Inspiratiedruk, thema’s van de pijnappelklier/hypofyse-as, belasting door mentale stimulatie.",
  },
  Ajna: {
    defined: "Altijd-aan manieren van denken — een betrouwbare stijl van mentaal verwerken.",
    open: "{name} neemt veel perspectieven over — over-analyse en verslaving aan zekerheid zijn de valkuilen.",
    bodyHint: "Visualisatie, analyse, thema’s van neurotransmitter- / cognitieve belasting.",
  },
  Throat: {
    defined: "Altijd-aan expressie — energie wil gezegd of gedaan worden.",
    open: "{name} neemt de druk over om te spreken — de timing van het lichaam van {name} telt voordat output wordt geforceerd.",
    bodyHint: "Stem, schildklier-/expressie-output, metabolisch tempo van communicatie.",
  },
  G: {
    defined: "Altijd-aan identiteit en richting — een gestager gevoel van wie {name} is.",
    open: "{name} neemt de richting van de ruimte over — plekken die als thuis voelen, doen ertoe.",
    bodyHint: "Identiteit, richting, lever-/bloedthema’s in de traditionele HD-lichaamskaart.",
  },
  Heart: {
    defined: "Altijd-aan wil — {name} kan beloften maken en houden vanuit het Heart.",
    open: "Wil komt en gaat — waarde bewijzen door overwerk is niet het punt; rust is nodig wanneer de wil inzakt.",
    bodyHint: "Wil, maag-/hart-/galthema’s, druk om zichzelf te bewijzen / eigenwaarde wanneer open.",
  },
  Solar_Plexus: {
    defined: "Altijd-aan emotionele golf — helderheid in de tijd, niet in het moment.",
    open: "{name} neemt de emoties van anderen over — het kost tijd om te voelen wat van {name} is.",
    bodyHint: "Zenuwstelsel / emotionele golf, gevoeligheid van de darm-brein-as.",
  },
  Sacral: {
    defined: "Altijd-aan werk-en-leven-energie wanneer {name} antwoordt — ja/nee vanuit de buik.",
    open: "Geen altijd-aan werk-motor — rust en echte uitnodigingen doen er meer toe.",
    bodyHint: "Vitaliteit, seksualiteit, werkvermogen, thema’s van voortplanting / darmenergie.",
  },
  Spleen: {
    defined: "Altijd-aan instinct in het nu — stille tikken over veiligheid en timing.",
    open: "{name} neemt de angsten en instincten van anderen over — het werk is ruis onderscheiden van een echte tik.",
    bodyHint: "Immuun-intuïtie, bewustzijn van angst, overlevingssensing in het moment.",
  },
  Root: {
    defined: "Altijd-aan druk om te bewegen op vaste thema’s.",
    open: "{name} neemt haast en stress van anderen over — het helpt om die bewust weer los te laten.",
    bodyHint: "Bijnierdruk, stresschemie, start/stop-drang.",
  },
};
