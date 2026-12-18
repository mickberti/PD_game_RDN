import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";

const root = resolve(import.meta.dirname, "..");
const failures = [];

function readObject(path, name) {
  const source = ts.createSourceFile(path, readFileSync(resolve(root, path), "utf8"), ts.ScriptTarget.Latest, true);
  let object;
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === name && node.initializer && ts.isObjectLiteralExpression(node.initializer)) {
      object = node.initializer;
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  if (!object) throw new Error(`${path}: ${name} not found`);
  return object;
}

function entries(object, context) {
  const values = new Map();
  for (const property of object.properties) {
    if (!ts.isPropertyAssignment(property)) continue;
    const key = property.name.text;
    if (values.has(key)) failures.push(`${context}: duplicate key ${key}`);
    values.set(key, property.initializer);
  }
  return values;
}

function checkCatalog(path, name, languages, referenceKeys) {
  const locales = entries(readObject(path, name), `${name} locales`);
  const expectedLanguages = new Set(languages);
  for (const language of locales.keys()) {
    if (!expectedLanguages.has(language)) failures.push(`${name}: unexpected language ${language}`);
  }
  let reference = referenceKeys;
  for (const language of languages) {
    const locale = locales.get(language);
    if (!locale || !ts.isObjectLiteralExpression(locale)) {
      failures.push(`${name}: missing language ${language}`);
      continue;
    }
    const translations = entries(locale, `${name}.${language}`);
    reference ??= [...translations.keys()];
    for (const key of reference) {
      const value = translations.get(key);
      if (!value) failures.push(`${name}.${language}: missing ${key}`);
      else if (ts.isStringLiteralLike(value) && !value.text.trim()) failures.push(`${name}.${language}: empty ${key}`);
      else if (ts.isArrayLiteralExpression(value) && (value.elements.length !== 4 || value.elements.some((item) => !ts.isStringLiteralLike(item) || !item.text.trim()))) {
        failures.push(`${name}.${language}: incomplete tutorial ${key}`);
      }
    }
    for (const key of translations.keys()) {
      if (!reference.includes(key)) failures.push(`${name}.${language}: extra ${key}`);
    }
    console.log(`${name}.${language}: ${translations.size} keys`);
  }
  return reference;
}

checkCatalog("src/app/core/services/app/i18n/language.service.ts", "TRANSLATIONS", ["en", "es", "fr", "it"]);
checkCatalog("src/app/core/services/app/i18n/scene-text.translations.ts", "SCENE_TEXT", ["en", "es", "fr"]);

const tutorialSource = ts.createSourceFile(
  "effect-tutorial.config.ts",
  readFileSync(resolve(root, "src/app/core/game/phaser/effects/effect-tutorial.config.ts"), "utf8"),
  ts.ScriptTarget.Latest,
  true,
);
let tutorialDefinitions;
const findTutorials = (node) => {
  if (ts.isVariableDeclaration(node) && node.name.getText(tutorialSource) === "EFFECT_TUTORIALS" && node.initializer && ts.isArrayLiteralExpression(node.initializer)) {
    tutorialDefinitions = node.initializer;
  }
  ts.forEachChild(node, findTutorials);
};
findTutorials(tutorialSource);
if (!tutorialDefinitions) throw new Error("EFFECT_TUTORIALS not found");
const tutorialIds = tutorialDefinitions.elements.map((definition) => {
  if (ts.isCallExpression(definition)) {
    const scope = definition.expression.getText(tutorialSource).toUpperCase();
    const type = definition.arguments[0];
    return `${scope}:${ts.isPropertyAccessExpression(type) ? type.name.text : type.text}`;
  }
  const id = entries(definition, "EFFECT_TUTORIALS").get("id");
  return id?.text;
});
checkCatalog("src/app/core/services/app/i18n/effect-tutorial.translations.ts", "TUTORIAL_COPY", ["en", "es", "fr"], tutorialIds);

const statisticTypes = [...entries(readObject("src/app/core/config/statistics-awards.config.ts", "STATISTIC_DEFINITIONS"), "STATISTIC_DEFINITIONS").keys()];
checkCatalog("src/app/core/services/app/i18n/statistic-awards.translations.ts", "TITLES", ["en", "es", "fr"], statisticTypes);

if (failures.length) {
  for (const failure of failures) console.error(failure);
  process.exitCode = 1;
} else {
  console.log("All localization catalogues are complete.");
}
