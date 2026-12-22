import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const gradlePath = fileURLToPath(new URL('../android/app/build.gradle', import.meta.url));
const appVersionPath = fileURLToPath(new URL('../src/app/app-version.ts', import.meta.url));
const checkOnly = process.argv.slice(2).includes('--check');

const gradle = readFileSync(gradlePath, 'utf8');
const versionNames = [...gradle.matchAll(/^\s*versionName\s+["']([^"']+)["']/gm)];
const versionCodes = [...gradle.matchAll(/^\s*versionCode\s+(\d+)\s*$/gm)];
if (versionNames.length !== 1 || versionCodes.length !== 1) {
  throw new Error('Attesi un solo versionName e un solo versionCode in android/app/build.gradle.');
}
const version = versionNames[0][1];
const code = Number(versionCodes[0][1]);
if (!/^\d+\.\d+\.\d+$/.test(version) || !Number.isSafeInteger(code) || code <= 0) {
  throw new Error(`Versione Android non valida: ${version} (${code}).`);
}

const current = readFileSync(appVersionPath, 'utf8');
const declaration = /^export const APP_VERSION = ["']([^"']+)["'];$/gm;
const matches = [...current.matchAll(declaration)];
if (matches.length !== 1) {
  throw new Error('Attesa una sola dichiarazione APP_VERSION in src/app/app-version.ts.');
}
if (matches[0][1] === version) {
  console.log(`Versione app e Android allineata: ${version} (code ${code}).`);
} else if (checkOnly) {
  throw new Error(`Versione app ${matches[0][1]} diversa da Android ${version} (code ${code}).`);
} else {
  writeFileSync(appVersionPath, current.replace(declaration, `export const APP_VERSION = "${version}";`));
  console.log(`Versione app aggiornata a ${version} (code ${code}).`);
}
