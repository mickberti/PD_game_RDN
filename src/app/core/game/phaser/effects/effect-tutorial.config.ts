import { AreaEffectType, EffectConfig, EffectScope, GemEffectType, LinkEffectType } from "./effects.models";

/** Copy shared by the contextual tutorial and the game guide. */
export interface EffectTutorialDefinition {
  readonly id: string;
  readonly scope: EffectScope;
  readonly type: string;
  readonly title: string;
  readonly iconFrame: string;
  readonly iconTexture?: string;
  readonly color: string;
  readonly summary: string;
  readonly behavior: string;
  readonly strategy: string;
  /** Explains the numeric badge shown above the effect icon, when present. */
  readonly valueExplanation?: string;
}

const gem = (type: GemEffectType, title: string, iconFrame: string, color: string, summary: string, behavior: string, strategy: string, options?: Pick<EffectTutorialDefinition, "iconTexture" | "valueExplanation">): EffectTutorialDefinition => ({ id: `GEM:${type}`, scope: EffectScope.GEM, type, title, iconFrame, color, summary, behavior, strategy, ...options });
const link = (type: LinkEffectType, title: string, iconFrame: string, color: string, summary: string, behavior: string, strategy: string, iconTexture?: string): EffectTutorialDefinition => ({ id: `LINK:${type}`, scope: EffectScope.LINK, type, title, iconFrame, iconTexture, color, summary, behavior, strategy });
const basic = (id: string, title: string, summary: string, behavior: string, strategy: string): EffectTutorialDefinition => ({ id: `BASIC:${id}`, scope: EffectScope.GEM, type: "BASIC", title, iconFrame: "", color: "#ffdf70", summary, behavior, strategy });

export const EFFECT_TUTORIALS: readonly EffectTutorialDefinition[] = [
  basic("RING", "L'anello", "I valori sulle sfere dell'anello sono gli obiettivi da risolvere.", "Porta ogni valore a zero usando le operazioni disponibili sull'ingranaggio.", "Osserva segni e grandezze: ogni flusso deve terminare sulla sfera corretta."),
  basic("GEAR", "L'ingranaggio", "L'ingranaggio contiene le gemme operatore e può ruotare.", "Ruotando l'ingranaggio allinei un operatore con una sfera dell'anello.", "Trascina l'ingranaggio per scegliere quale operatore inviare al prossimo impulso."),
  basic("FLOWS", "I flussi", "I flussi collegano l'impulso alle sfere dell'anello.", "Il verde indica il flusso attuale; il giallo anticipa quello successivo. Se il giallo non è visibile, il prossimo flusso raggiunge lo stesso punto.", "Segui il percorso colorato prima di confermare l'operazione."),
  basic("IMPULSE", "L'impulso", "L'impulso applica le operazioni allineate nel flusso attivo.", "Premi il centro dell'impulso per aggiornare le sfere raggiunte dal flusso.", "Controlla i nuovi valori dopo ogni impulso."),
  gem(GemEffectType.SHIELD, "Scudo", "effect-shield", "#72dfff", "Una protezione sulla gemma.", "Assorbe una parte del valore del flusso in arrivo.", "Usa un valore abbastanza grande da superare lo scudo, poi calcola il resto.", { valueExplanation: "Il numero sopra lo scudo indica quanti punti del valore in arrivo può assorbire a ogni colpo. Se lo scudo è consumabile, il numero diminuisce dopo ogni colpo." }),
  gem(GemEffectType.WALL, "Muro", "effect-wall", "#bca477", "Un ostacolo che blocca il flusso.", "Ogni impatto consuma resistenza e non modifica subito il numero.", "Colpisci il muro fino a romperlo; solo dopo l’operazione raggiunge la gemma.", { valueExplanation: "Il numero sopra il muro indica la resistenza residua: diminuisce di uno a ogni colpo che lo consuma." }),
  gem(GemEffectType.MIRROR, "Specchio", "effect-mirror-sign", "#dba0ff", "Uno specchio per il segno.", "Inverte il segno del valore ricevuto.", "Prepara un’operazione dal segno opposto a quello che vuoi ottenere."),
  gem(GemEffectType.AMPLIFIER, "Amplificatore", "effect-amplifier", "#ffcd62", "Una gemma che aumenta l’operazione.", "Moltiplica il valore in arrivo.", "Preferisci operazioni piccole e verifica il risultato dopo il moltiplicatore.", { valueExplanation: "Il valore ×N sopra l'effetto indica per quanto viene moltiplicata l'operazione in arrivo." }),
  gem(GemEffectType.INVERTER, "Invertitore", "effect-inverter", "#c890ff", "Un invertitore locale.", "Dopo l’operazione cambia il segno del valore della gemma.", "Pianifica prima il valore intermedio, poi il segno finale."),
  gem(GemEffectType.ICE, "Muro di ghiaccio", "effect-ice", "#8cecff", "Una barriera elementale gelata.", "Un operatore fuoco la attraversa senza consumarla; uno ghiaccio è bloccato senza consumarla; gli altri impatti riducono la resistenza.", "Usa fuoco per passare subito, evita ghiaccio e usa operatori normali per romperla.", { valueExplanation: "Il numero sopra il muro di ghiaccio indica la resistenza residua: diminuisce quando un colpo normale lo consuma." }),
  gem(GemEffectType.FIRE, "Muro di fuoco", "fire", "#ff6558", "Una barriera elementale infuocata.", "Un operatore ghiaccio la attraversa senza consumarla; uno fuoco è bloccato senza consumarla; gli altri impatti riducono la resistenza.", "Usa ghiaccio per passare subito, evita fuoco e usa operatori normali per romperla.", { iconTexture: "rdn-effect-actions", valueExplanation: "Il numero sopra il muro di fuoco indica la resistenza residua: diminuisce quando un colpo normale lo consuma." }),
  gem(GemEffectType.TIMER, "Timer", "effect-timer", "#ffcf75", "Una scadenza locale alla gemma.", "Perde un tentativo solo quando applichi un impulso diretto a questa gemma; se arriva a zero il timer si completa.", "Portala a zero entro i tentativi indicati: se l'ultimo impulso diretto non la risolve, il livello termina.", { valueExplanation: "Il numero sopra il timer indica quanti impulsi diretti restano per portare la gemma a zero." }),
  gem(GemEffectType.CORRUPTION, "Corruzione", "effect-corruption", "#b35cff", "Un effetto che peggiora nel tempo.", "Aumenta periodicamente il valore assoluto della gemma.", "Portala a zero rapidamente per fermare la corruzione.", { valueExplanation: "Il valore +N sopra l'effetto indica di quanto aumenta il valore assoluto della gemma a ogni attivazione." }),
  link(LinkEffectType.ECHO, "Eco", "effect-echo-link", "#7edbff", "Un collegamento che prolunga il flusso.", "Trasmette lo stesso valore alla gemma collegata.", "Considera entrambe le gemme: ogni impulso tocca tutta la catena verde."),
  link(LinkEffectType.AMPLIFY, "Link amplificatore", "effect-double-link", "#ffcd62", "Un collegamento che potenzia il valore.", "Trasmette alla gemma collegata il valore moltiplicato.", "Usa numeri piccoli e controlla sempre il risultato sul secondo bersaglio."),
  link(LinkEffectType.INVERT, "Link invertitore", "effect-mirror-link", "#c890ff", "Un collegamento che cambia segno.", "Trasmette il valore invertendone il segno.", "Imposta l’operazione in modo che il valore invertito sia quello utile in arrivo."),
  link(LinkEffectType.CHAIN, "Catena", "effect-chain-link", "#ff6c67", "Un vincolo direzionale tra due gemme.", "La gemma alla destinazione della freccia non riceve impulsi finché l’origine non è a zero.", "Risolvi prima la gemma origine, poi la gemma incatenata."),
  { id: "AREA:BOMB", scope: EffectScope.AREA, type: AreaEffectType.BOMB, title: "Bomba ad area", iconFrame: "effect-area-bomb", color: "#ff9378", summary: "Un’esplosione che coinvolge le gemme vicine.", behavior: "Quando la gemma sorgente arriva a zero, applica l’effetto alle gemme entro il raggio indicato.", strategy: "Attivala quando la riduzione sui vicini è vantaggiosa, evitando di allontanarli dallo zero.", valueExplanation: "Il numero con segno sopra la bomba indica il valore aggiunto alle gemme colpite dall'esplosione." },
  { id: "AREA:ICE", scope: EffectScope.AREA, type: AreaEffectType.ICE, title: "Ghiaccio ad area", iconFrame: "effect-ice", color: "#8cecff", summary: "Diffonde il gelo sulle gemme nel raggio.", behavior: "Quando la gemma sorgente arriva a zero, i bersagli bloccano il prossimo impulso per ogni punto di forza.", strategy: "Attivalo quando puoi rimandare in sicurezza le operazioni sulle gemme vicine.", valueExplanation: "Dopo l'attivazione, il numero sopra il ghiaccio di ogni gemma colpita indica quanti flussi in arrivo bloccherà ancora." },
  { id: "AREA:INVERTER", scope: EffectScope.AREA, type: AreaEffectType.INVERTER, title: "Invertitore ad area", iconFrame: "effect-inverter", color: "#c890ff", summary: "Inverte i segni delle gemme nel raggio.", behavior: "Quando la gemma sorgente arriva a zero, cambia subito il segno di ogni valore coinvolto.", strategy: "Usalo per trasformare contemporaneamente più valori nel segno utile." },
];

export function getEffectTutorial(effect: EffectConfig): EffectTutorialDefinition | null {
  return EFFECT_TUTORIALS.find((item) => item.scope === effect.scope && item.type === effect.type) ?? null;
}

export function effectTutorialsForScope(scope: EffectScope): readonly EffectTutorialDefinition[] {
  return EFFECT_TUTORIALS.filter((item) => item.scope === scope);
}
