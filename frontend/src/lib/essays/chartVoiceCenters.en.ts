/** Other-person center voice. Self catalogs stay untouched.
 * Identical fields are the shipped self lines.
 */
import type { CenterKey } from "@/lib/hdCopy";

export const CENTER_VOICE_EN: Record<CenterKey, { defined: string; open: string; bodyHint: string }> = {
  Head: {
    defined: "Always-on mental pressure and inspiration — questions arise from within on a reliable theme.",
    open: "{name} picks up the room's questions and inspiration — not every puzzle is theirs to solve.",
    bodyHint: "Inspiration pressure, pineal/pituitary axis themes, mental stimulation load.",
  },
  Ajna: {
    defined: "Always-on ways of thinking — a reliable mental processing style.",
    open: "{name} picks up many perspectives — over-analysis and certainty addiction are the watch-outs.",
    bodyHint: "Visualization, analysis, neurotransmitter / cognitive load themes.",
  },
  Throat: {
    defined: "Always-on expression — energy wants to be said or done.",
    open: "{name} picks up pressure to speak — {name}’s body timing matters before forcing output.",
    bodyHint: "Voice, thyroid/expression output, metabolic pacing of communication.",
  },
  G: {
    defined: "Always-on identity and direction — a steadier sense of who {name} is.",
    open: "{name} picks up the room's direction — places that feel like home matter.",
    bodyHint: "Identity, direction, liver/blood themes in traditional HD body mapping.",
  },
  Heart: {
    defined: "Always-on will — {name} can make and keep promises from the Heart.",
    open: "Will comes and goes — proving worth through overwork is not the point; rest matters when will drops.",
    bodyHint: "Will, stomach/heart/gall themes, proving / self-worth pressure when open.",
  },
  Solar_Plexus: {
    defined: "Always-on emotional wave — clarity over time, not in the moment.",
    open: "{name} picks up others' emotions — it takes time to feel what is {name}’s.",
    bodyHint: "Nervous system / emotional wave, gut-brain axis sensitivity.",
  },
  Sacral: {
    defined: "Always-on work-and-life energy when {name} responds — gut yes/no.",
    open: "No always-on work motor — rest and real invitations matter more.",
    bodyHint: "Vitality, sexuality, work capacity, reproductive / gut energy themes.",
  },
  Spleen: {
    defined: "Always-on instinct in the now — quiet hits about safety and timing.",
    open: "{name} picks up others' fears and instincts — the work is discerning noise from a true hit.",
    bodyHint: "Immune intuition, fear awareness, in-the-moment survival sensing.",
  },
  Root: {
    defined: "Always-on pressure to move on fixed themes.",
    open: "{name} picks up hurry and stress from others — it helps to release it on purpose.",
    bodyHint: "Adrenal pressure, stress chemistry, start/stop drive.",
  },
};
