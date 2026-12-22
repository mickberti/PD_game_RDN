import type { AppLanguage } from "./language.service";
import type { EffectTutorialDefinition } from "../../../game/phaser/effects/effect-tutorial.config";

type TutorialCopy = Pick<EffectTutorialDefinition, "title" | "summary" | "behavior" | "strategy">;

/** Localized presentation copy. Effect IDs and the gameplay configuration stay stable. */
const TUTORIAL_COPY: Record<Exclude<AppLanguage, "it">, Record<string, readonly [string, string, string, string]>> = {
  en: {
    "BASIC:RING": ["The ring", "The ring spheres hold the target values.", "Bring every value to zero with the operators on the gear.", "Watch signs and magnitudes: each flow must end on the correct sphere."],
    "BASIC:GEAR": ["The gear", "The gear contains operator gems and can rotate.", "Rotating the gear aligns an operator with a ring sphere.", "Drag the gear to choose the operator for the next impulse."],
    "BASIC:FLOWS": ["The flows", "Flows connect the impulse to the ring spheres.", "Green shows the current flow; yellow previews the next one. If yellow is hidden, the next flow reaches the same place.", "Follow the colored path before confirming an operation."],
    "BASIC:IMPULSE": ["The impulse", "An impulse applies the aligned operations in the active flow.", "Press the center to update the spheres reached by the flow.", "Check the new values after each impulse."],
    "GEM:SHIELD": ["Shield", "A protective layer on the gem.", "Absorbs part of the incoming flow value.", "Use a value large enough to break through the shield, then calculate the remainder."],
    "GEM:WALL": ["Wall", "An obstacle that blocks the flow.", "Each impact reduces its strength without immediately changing the number.", "Hit the wall until it breaks; only then does the operation reach the gem."],
    "GEM:MIRROR": ["Mirror", "A mirror for the sign.", "Reverses the sign of the received value.", "Prepare an operation with the opposite sign to the result you want."],
    "GEM:AMPLIFIER": ["Amplifier", "A gem that increases the operation.", "Multiplies the incoming value.", "Prefer small operations and check the result after the multiplier."],
    "GEM:INVERTER": ["Inverter", "A local sign inverter.", "Reverses the gem value's sign after the operation.", "Plan the intermediate value first, then the final sign."],
    "GEM:ICE": ["Ice wall", "A frozen elemental barrier.", "A fire operator crosses without consuming it; an ice operator is blocked without consuming it; other impacts reduce its strength.", "Use fire to pass immediately, avoid ice and use ordinary operators to break it."],
    "GEM:FIRE": ["Fire wall", "A burning elemental barrier.", "An ice operator crosses without consuming it; a fire operator is blocked without consuming it; other impacts reduce its strength.", "Use ice to pass immediately, avoid fire and use ordinary operators to break it."],
    "GEM:TIMER": ["Timer", "A local deadline for the gem.", "It loses one attempt only when you apply a direct impulse to this gem; reaching zero completes the timer.", "Bring it to zero within the listed attempts: if the last direct impulse fails, the level ends."],
    "GEM:CORRUPTION": ["Corruption", "An effect that worsens over time.", "Periodically increases the gem's absolute value.", "Bring it to zero quickly to stop the corruption."],
    "LINK:ECHO": ["Echo", "A connection that extends the flow.", "Sends the same value to the linked gem.", "Consider both gems: every impulse affects the entire green chain."],
    "LINK:AMPLIFY": ["Amplifier link", "A connection that strengthens the value.", "Sends the multiplied value to the linked gem.", "Use small numbers and always check the result on the second target."],
    "LINK:INVERT": ["Inverter link", "A connection that reverses the sign.", "Sends the value with its sign reversed.", "Choose an operation so the reversed incoming value is useful."],
    "LINK:CHAIN": ["Chain", "A directional constraint between two gems.", "The gem at the arrow's destination receives no impulses until the origin reaches zero.", "Solve the origin gem first, then the chained gem."],
    "AREA:BOMB": ["Area bomb", "An explosion affecting nearby gems.", "When the source gem reaches zero, the effect applies to gems within the indicated range.", "Trigger it when reducing nearby values helps, without pushing them away from zero."],
    "AREA:ICE": ["Area ice", "Spreads frost to gems within range.", "When the source gem reaches zero, targets block the next impulse for each point of strength.", "Trigger it when you can safely delay operations on nearby gems."],
    "AREA:INVERTER": ["Area inverter", "Reverses the signs of gems within range.", "When the source gem reaches zero, every affected value changes sign immediately.", "Use it to change several values to a useful sign at once."],
  },
  es: {
    "BASIC:RING": ["El anillo", "Las esferas del anillo contienen los valores objetivo.", "Lleva cada valor a cero con los operadores del engranaje.", "Observa los signos y magnitudes: cada flujo debe terminar en la esfera correcta."],
    "BASIC:GEAR": ["El engranaje", "El engranaje contiene gemas operadoras y puede girar.", "Al girarlo, alineas un operador con una esfera del anillo.", "Arrastra el engranaje para elegir el operador del próximo impulso."],
    "BASIC:FLOWS": ["Los flujos", "Los flujos conectan el impulso con las esferas del anillo.", "El verde muestra el flujo actual; el amarillo anticipa el siguiente. Si no se ve el amarillo, el siguiente flujo llega al mismo lugar.", "Sigue el recorrido de color antes de confirmar la operación."],
    "BASIC:IMPULSE": ["El impulso", "El impulso aplica las operaciones alineadas del flujo activo.", "Pulsa el centro para actualizar las esferas alcanzadas por el flujo.", "Comprueba los nuevos valores después de cada impulso."],
    "GEM:SHIELD": ["Escudo", "Una protección sobre la gema.", "Absorbe parte del valor del flujo entrante.", "Usa un valor suficientemente grande para superar el escudo y calcula el resto."],
    "GEM:WALL": ["Muro", "Un obstáculo que bloquea el flujo.", "Cada impacto reduce su resistencia sin cambiar de inmediato el número.", "Golpea el muro hasta romperlo; solo entonces la operación llega a la gema."],
    "GEM:MIRROR": ["Espejo", "Un espejo para el signo.", "Invierte el signo del valor recibido.", "Prepara una operación con el signo opuesto al resultado que deseas."],
    "GEM:AMPLIFIER": ["Amplificador", "Una gema que aumenta la operación.", "Multiplica el valor entrante.", "Prefiere operaciones pequeñas y comprueba el resultado tras el multiplicador."],
    "GEM:INVERTER": ["Inversor", "Un inversor de signo local.", "Invierte el signo del valor de la gema después de la operación.", "Planifica primero el valor intermedio y luego el signo final."],
    "GEM:ICE": ["Muro de hielo", "Una barrera elemental helada.", "Un operador de fuego la atraviesa sin consumirla; uno de hielo queda bloqueado sin consumirla; los demás impactos reducen su resistencia.", "Usa fuego para pasar enseguida, evita el hielo y usa operadores normales para romperla."],
    "GEM:FIRE": ["Muro de fuego", "Una barrera elemental ardiente.", "Un operador de hielo la atraviesa sin consumirla; uno de fuego queda bloqueado sin consumirla; los demás impactos reducen su resistencia.", "Usa hielo para pasar enseguida, evita el fuego y usa operadores normales para romperla."],
    "GEM:TIMER": ["Temporizador", "Un plazo local para la gema.", "Pierde un intento solo cuando aplicas un impulso directo a esta gema; al llegar a cero se completa.", "Llévala a cero en los intentos indicados: si el último impulso directo no la resuelve, termina el nivel."],
    "GEM:CORRUPTION": ["Corrupción", "Un efecto que empeora con el tiempo.", "Aumenta periódicamente el valor absoluto de la gema.", "Llévala a cero pronto para detener la corrupción."],
    "LINK:ECHO": ["Eco", "Un enlace que prolonga el flujo.", "Envía el mismo valor a la gema enlazada.", "Considera ambas gemas: cada impulso afecta a toda la cadena verde."],
    "LINK:AMPLIFY": ["Enlace amplificador", "Un enlace que potencia el valor.", "Envía el valor multiplicado a la gema enlazada.", "Usa números pequeños y comprueba siempre el resultado en el segundo objetivo."],
    "LINK:INVERT": ["Enlace inversor", "Un enlace que cambia el signo.", "Envía el valor con el signo invertido.", "Elige la operación para que el valor invertido que llega sea útil."],
    "LINK:CHAIN": ["Cadena", "Una restricción direccional entre dos gemas.", "La gema al final de la flecha no recibe impulsos hasta que el origen llega a cero.", "Resuelve primero la gema de origen y luego la encadenada."],
    "AREA:BOMB": ["Bomba de área", "Una explosión que afecta a las gemas cercanas.", "Cuando la gema de origen llega a cero, el efecto se aplica a las gemas dentro del alcance indicado.", "Actívala cuando reducir los valores vecinos ayude, sin alejarlos de cero."],
    "AREA:ICE": ["Hielo de área", "Extiende el hielo a las gemas dentro del alcance.", "Cuando la gema de origen llega a cero, los objetivos bloquean el siguiente impulso por cada punto de fuerza.", "Actívalo cuando puedas retrasar con seguridad las operaciones en las gemas cercanas."],
    "AREA:INVERTER": ["Inversor de área", "Invierte los signos de las gemas dentro del alcance.", "Cuando la gema de origen llega a cero, todos los valores afectados cambian de signo enseguida.", "Úsalo para cambiar varios valores al signo útil a la vez."],
  },
  fr: {
    "BASIC:RING": ["L'anneau", "Les sphères de l'anneau portent les valeurs cibles.", "Ramenez chaque valeur à zéro avec les opérateurs de l'engrenage.", "Observez les signes et les grandeurs : chaque flux doit finir sur la bonne sphère."],
    "BASIC:GEAR": ["L'engrenage", "L'engrenage contient des gemmes opératrices et peut tourner.", "En tournant, il aligne un opérateur avec une sphère de l'anneau.", "Faites glisser l'engrenage pour choisir l'opérateur de la prochaine impulsion."],
    "BASIC:FLOWS": ["Les flux", "Les flux relient l'impulsion aux sphères de l'anneau.", "Le vert montre le flux actuel ; le jaune annonce le suivant. Si le jaune est invisible, le flux suivant arrive au même endroit.", "Suivez le trajet coloré avant de confirmer l'opération."],
    "BASIC:IMPULSE": ["L'impulsion", "L'impulsion applique les opérations alignées dans le flux actif.", "Appuyez au centre pour mettre à jour les sphères atteintes par le flux.", "Vérifiez les nouvelles valeurs après chaque impulsion."],
    "GEM:SHIELD": ["Bouclier", "Une protection sur la gemme.", "Absorbe une partie de la valeur du flux entrant.", "Utilisez une valeur assez grande pour franchir le bouclier, puis calculez le reste."],
    "GEM:WALL": ["Mur", "Un obstacle qui bloque le flux.", "Chaque impact réduit sa résistance sans modifier immédiatement le nombre.", "Frappez le mur jusqu'à le briser ; l'opération atteint ensuite la gemme."],
    "GEM:MIRROR": ["Miroir", "Un miroir pour le signe.", "Inverse le signe de la valeur reçue.", "Préparez une opération de signe opposé au résultat souhaité."],
    "GEM:AMPLIFIER": ["Amplificateur", "Une gemme qui augmente l'opération.", "Multiplie la valeur entrante.", "Préférez les petites opérations et vérifiez le résultat après le multiplicateur."],
    "GEM:INVERTER": ["Inverseur", "Un inverseur de signe local.", "Inverse le signe de la gemme après l'opération.", "Prévoyez d'abord la valeur intermédiaire, puis le signe final."],
    "GEM:ICE": ["Mur de glace", "Une barrière élémentaire gelée.", "Un opérateur de feu la traverse sans la consommer ; un opérateur de glace est bloqué sans la consommer ; les autres impacts réduisent sa résistance.", "Utilisez le feu pour passer aussitôt, évitez la glace et brisez-la avec des opérateurs normaux."],
    "GEM:FIRE": ["Mur de feu", "Une barrière élémentaire brûlante.", "Un opérateur de glace la traverse sans la consommer ; un opérateur de feu est bloqué sans la consommer ; les autres impacts réduisent sa résistance.", "Utilisez la glace pour passer aussitôt, évitez le feu et brisez-le avec des opérateurs normaux."],
    "GEM:TIMER": ["Minuteur", "Une échéance locale pour la gemme.", "Il perd un essai uniquement lors d'une impulsion directe sur cette gemme ; atteindre zéro termine le minuteur.", "Ramenez-la à zéro dans le nombre d'essais indiqué : si la dernière impulsion directe échoue, le niveau se termine."],
    "GEM:CORRUPTION": ["Corruption", "Un effet qui empire avec le temps.", "Augmente périodiquement la valeur absolue de la gemme.", "Ramenez-la vite à zéro pour arrêter la corruption."],
    "LINK:ECHO": ["Écho", "Un lien qui prolonge le flux.", "Transmet la même valeur à la gemme liée.", "Tenez compte des deux gemmes : chaque impulsion touche toute la chaîne verte."],
    "LINK:AMPLIFY": ["Lien amplificateur", "Un lien qui renforce la valeur.", "Transmet la valeur multipliée à la gemme liée.", "Utilisez de petits nombres et vérifiez toujours le résultat sur la seconde cible."],
    "LINK:INVERT": ["Lien inverseur", "Un lien qui change le signe.", "Transmet la valeur en inversant son signe.", "Choisissez une opération pour que la valeur inversée reçue soit utile."],
    "LINK:CHAIN": ["Chaîne", "Une contrainte directionnelle entre deux gemmes.", "La gemme à l'arrivée de la flèche ne reçoit aucune impulsion tant que l'origine n'est pas à zéro.", "Résolvez d'abord la gemme d'origine, puis celle qui est enchaînée."],
    "AREA:BOMB": ["Bombe de zone", "Une explosion qui touche les gemmes voisines.", "Quand la gemme source atteint zéro, l'effet s'applique aux gemmes dans le rayon indiqué.", "Déclenchez-la quand la réduction aide les voisines, sans les éloigner de zéro."],
    "AREA:ICE": ["Glace de zone", "Étend le gel aux gemmes dans le rayon.", "Quand la gemme source atteint zéro, les cibles bloquent la prochaine impulsion pour chaque point de puissance.", "Déclenchez-la si vous pouvez retarder sans risque les opérations sur les gemmes voisines."],
    "AREA:INVERTER": ["Inverseur de zone", "Inverse les signes des gemmes dans le rayon.", "Quand la gemme source atteint zéro, toutes les valeurs affectées changent immédiatement de signe.", "Utilisez-le pour donner simultanément un signe utile à plusieurs valeurs."],
  },
};

const TUTORIAL_VALUE_COPY: Record<Exclude<AppLanguage, "it">, Record<string, string>> = {
  en: {
    "GEM:SHIELD": "The number above the shield shows how much of each incoming value it can absorb. A consumable shield's number decreases after each hit.",
    "GEM:WALL": "The number above the wall shows its remaining strength. It decreases by one whenever a hit wears the wall down.",
    "GEM:AMPLIFIER": "The ×N above the effect shows how many times the incoming operation is multiplied.",
    "GEM:ICE": "The number above the ice wall shows its remaining strength. It decreases when an ordinary hit wears the barrier down.",
    "GEM:FIRE": "The number above the fire wall shows its remaining strength. It decreases when an ordinary hit wears the barrier down.",
    "GEM:TIMER": "The number above the timer shows how many direct impulses remain to bring the gem to zero.",
    "GEM:CORRUPTION": "The +N above the effect shows how much the gem's absolute value grows each time corruption activates.",
    "AREA:BOMB": "The signed number above the bomb shows the value added to gems hit by the explosion.",
    "AREA:ICE": "After activation, the number above the ice on each affected gem shows how many incoming flows it will still block.",
  },
  es: {
    "GEM:SHIELD": "El número sobre el escudo indica cuánto puede absorber de cada valor entrante. Si el escudo se consume, el número disminuye después de cada golpe.",
    "GEM:WALL": "El número sobre el muro indica su resistencia restante. Disminuye en uno cada vez que un golpe desgasta el muro.",
    "GEM:AMPLIFIER": "El ×N sobre el efecto indica por cuánto se multiplica la operación entrante.",
    "GEM:ICE": "El número sobre el muro de hielo indica su resistencia restante. Disminuye cuando un golpe normal desgasta la barrera.",
    "GEM:FIRE": "El número sobre el muro de fuego indica su resistencia restante. Disminuye cuando un golpe normal desgasta la barrera.",
    "GEM:TIMER": "El número sobre el temporizador indica cuántos impulsos directos quedan para llevar la gema a cero.",
    "GEM:CORRUPTION": "El +N sobre el efecto indica cuánto aumenta el valor absoluto de la gema cada vez que se activa la corrupción.",
    "AREA:BOMB": "El número con signo sobre la bomba indica el valor que se añade a las gemas alcanzadas por la explosión.",
    "AREA:ICE": "Tras activarse, el número sobre el hielo de cada gema afectada indica cuántos flujos entrantes bloqueará todavía.",
  },
  fr: {
    "GEM:SHIELD": "Le nombre au-dessus du bouclier indique quelle part de chaque valeur reçue il peut absorber. S'il s'use, ce nombre diminue après chaque coup.",
    "GEM:WALL": "Le nombre au-dessus du mur indique sa résistance restante. Il diminue de un chaque fois qu'un coup use le mur.",
    "GEM:AMPLIFIER": "Le ×N au-dessus de l'effet indique par combien l'opération reçue est multipliée.",
    "GEM:ICE": "Le nombre au-dessus du mur de glace indique sa résistance restante. Il diminue lorsqu'un coup ordinaire use la barrière.",
    "GEM:FIRE": "Le nombre au-dessus du mur de feu indique sa résistance restante. Il diminue lorsqu'un coup ordinaire use la barrière.",
    "GEM:TIMER": "Le nombre au-dessus du minuteur indique combien d'impulsions directes il reste pour ramener la gemme à zéro.",
    "GEM:CORRUPTION": "Le +N au-dessus de l'effet indique de combien la valeur absolue de la gemme augmente à chaque activation de la corruption.",
    "AREA:BOMB": "Le nombre signé au-dessus de la bombe indique la valeur ajoutée aux gemmes touchées par l'explosion.",
    "AREA:ICE": "Après activation, le nombre au-dessus de la glace de chaque gemme touchée indique combien de flux entrants elle bloquera encore.",
  },
};

export function effectTutorialTranslation(language: AppLanguage, key: string): string | undefined {
  if (language === "it") return undefined;
  const match = /^tutorial\.(.+)\.(title|summary|behavior|strategy|valueExplanation)$/.exec(key);
  if (!match) return undefined;
  if (match[2] === "valueExplanation") return TUTORIAL_VALUE_COPY[language][match[1]];
  const copy = TUTORIAL_COPY[language][match[1]];
  if (!copy) return undefined;
  const field = { title: 0, summary: 1, behavior: 2, strategy: 3 }[match[2] as keyof TutorialCopy];
  return copy[field];
}
