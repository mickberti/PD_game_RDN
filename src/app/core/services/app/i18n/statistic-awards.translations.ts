import type { StatisticType } from "../../../models/remote/progress.models";
import type { AppLanguage } from "./language.service";

/** Player-facing award names keyed by the persisted statistic type. */
const TITLES: Record<Exclude<AppLanguage, "it">, Record<StatisticType, string>> = {
  en: {
    gamesPlayed: "Games played", impulsesPlayed: "Impulses played", rotationsPerformed: "Rotations performed",
    effectsResolved: "Effects resolved", wallsDestroyed: "Walls destroyed", shieldsResolved: "Shields depleted",
    linksActivated: "Links activated", areasTriggered: "Area effects triggered", specialOperatorsUsed: "Special operators used",
    highestLevelReached: "Highest level reached", levelsCompleted: "Levels completed", actionsUsed: "Actions used",
    gemsReset: "Gems set to zero", signsInverted: "Signs inverted", impulsesSkipped: "Impulses skipped",
    corruptionsCleansed: "Corruptions cleansed", chainsBroken: "Chains broken", timersCompleted: "Timers completed",
    mirrorsApplied: "Mirrors crossed", amplifiersApplied: "Amplifiers activated", invertersApplied: "Inverters activated",
    elementalBypasses: "Elemental barriers bypassed",
  },
  es: {
    gamesPlayed: "Partidas jugadas", impulsesPlayed: "Impulsos realizados", rotationsPerformed: "Rotaciones realizadas",
    effectsResolved: "Efectos resueltos", wallsDestroyed: "Muros destruidos", shieldsResolved: "Escudos agotados",
    linksActivated: "Enlaces activados", areasTriggered: "Efectos de área activados", specialOperatorsUsed: "Operadores especiales utilizados",
    highestLevelReached: "Nivel máximo alcanzado", levelsCompleted: "Niveles completados", actionsUsed: "Acciones utilizadas",
    gemsReset: "Gemas puestas a cero", signsInverted: "Signos invertidos", impulsesSkipped: "Impulsos omitidos",
    corruptionsCleansed: "Corrupciones eliminadas", chainsBroken: "Cadenas rotas", timersCompleted: "Temporizadores completados",
    mirrorsApplied: "Espejos atravesados", amplifiersApplied: "Amplificadores activados", invertersApplied: "Inversores activados",
    elementalBypasses: "Barreras elementales superadas",
  },
  fr: {
    gamesPlayed: "Parties jouées", impulsesPlayed: "Impulsions effectuées", rotationsPerformed: "Rotations effectuées",
    effectsResolved: "Effets résolus", wallsDestroyed: "Murs détruits", shieldsResolved: "Boucliers épuisés",
    linksActivated: "Liens activés", areasTriggered: "Effets de zone déclenchés", specialOperatorsUsed: "Opérateurs spéciaux utilisés",
    highestLevelReached: "Plus haut niveau atteint", levelsCompleted: "Niveaux terminés", actionsUsed: "Actions utilisées",
    gemsReset: "Gemmes mises à zéro", signsInverted: "Signes inversés", impulsesSkipped: "Impulsions passées",
    corruptionsCleansed: "Corruptions dissipées", chainsBroken: "Chaînes brisées", timersCompleted: "Minuteurs terminés",
    mirrorsApplied: "Miroirs traversés", amplifiersApplied: "Amplificateurs activés", invertersApplied: "Inverseurs activés",
    elementalBypasses: "Barrières élémentaires franchies",
  },
};

export function statisticAwardTranslation(language: AppLanguage, key: string): string | undefined {
  if (language === "it" || !key.startsWith("awardStat.")) return undefined;
  const type = key.slice("awardStat.".length) as StatisticType;
  return TITLES[language][type];
}
