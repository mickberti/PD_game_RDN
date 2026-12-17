import { ACTIVE_RDN_CATALOGUE_VERSION } from "./active-catalogue.config";
import { RDN_CATALOGUE_CONTRACT as v004Contract } from "./v004/catalogue.contract";
import * as v004Builder from "./v004/catalog.builder";

import { RDN_CATALOGUE_CONTRACT as v005Contract } from "./v005/catalogue.contract";
import * as v005Builder from "./v005/catalog.builder";

import { RDN_CATALOGUE_CONTRACT as v006Contract } from "./v006/catalogue.contract";
import * as v006Builder from "./v006/catalog.builder";

import { RDN_CATALOGUE_CONTRACT as v007Contract } from "./v007/catalogue.contract";
import * as v007Builder from "./v007/catalog.builder";

import { RDN_CATALOGUE_CONTRACT as v008Contract } from "./v008/catalogue.contract";
import * as v008Builder from "./v008/catalog.builder";

import * as v004Levels from "./v004/levels.config";
import * as v005Levels from "./v005/levels.config";
import * as v006Levels from "./v006/levels.config";
import * as v007Levels from "./v007/levels.config";
import * as v008Levels from "./v008/levels.config";
import * as v004Progression from "./v004/progression-rules.config";
import * as v005Progression from "./v005/progression-rules.config";
import * as v006Progression from "./v006/progression-rules.config";
import * as v007Progression from "./v007/progression-rules.config";
import * as v008Progression from "./v008/progression-rules.config";
import * as v004Effects from "./v004/effect-progression.config";
import * as v005Effects from "./v005/effect-progression.config";
import * as v006Effects from "./v006/effect-progression.config";
import * as v007Effects from "./v007/effect-progression.config";
import * as v008Effects from "./v008/effect-progression.config";
import * as v004Release from "./v004/rdn-release.config";
import * as v005Release from "./v005/rdn-release.config";
import * as v006Release from "./v006/rdn-release.config";
import * as v007Release from "./v007/rdn-release.config";
import * as v008Release from "./v008/rdn-release.config";



import { RDN_CATALOGUE_CONTRACT as v009Contract } from "./v009/catalogue.contract";
import * as v009Builder from "./v009/catalog.builder";
import * as v009Levels from "./v009/levels.config";
import * as v009Progression from "./v009/progression-rules.config";
import * as v009Effects from "./v009/effect-progression.config";
import * as v009Release from "./v009/rdn-release.config";

import { RDN_CATALOGUE_CONTRACT as v010Contract } from "./v010/catalogue.contract";
import * as v010Builder from "./v010/catalog.builder";
import * as v010Levels from "./v010/levels.config";
import * as v010Progression from "./v010/progression-rules.config";
import * as v010Effects from "./v010/effect-progression.config";
import * as v010Release from "./v010/rdn-release.config";

import { RDN_CATALOGUE_CONTRACT as v011Contract } from "./v011/catalogue.contract";
import * as v011Builder from "./v011/catalog.builder";
import * as v011Levels from "./v011/levels.config";
import * as v011Progression from "./v011/progression-rules.config";
import * as v011Effects from "./v011/effect-progression.config";
import * as v011Release from "./v011/rdn-release.config";

import { RDN_CATALOGUE_CONTRACT as v012Contract } from "./v012/catalogue.contract";
import * as v012Builder from "./v012/catalog.builder";
import * as v012Levels from "./v012/levels.config";
import * as v012Progression from "./v012/progression-rules.config";
import * as v012Effects from "./v012/effect-progression.config";
import * as v012Release from "./v012/rdn-release.config";

const catalogueRuntimes = {
  v004: {
    contract: v004Contract,
    generateRdnPuzzle: v004Builder.generateRdnPuzzle,
    prepareRdnCatalogueLevel: v004Builder.prepareRdnCatalogueLevel,
    builder: v004Builder, levels: v004Levels, progression: v004Progression, effects: v004Effects, release: v004Release,
  },
  v005: {
    contract: v005Contract,
    generateRdnPuzzle: v005Builder.generateRdnPuzzle,
    prepareRdnCatalogueLevel: v005Builder.prepareRdnCatalogueLevel,
    builder: v005Builder, levels: v005Levels, progression: v005Progression, effects: v005Effects, release: v005Release,
  },
  v006: {
    contract: v006Contract,
    generateRdnPuzzle: v006Builder.generateRdnPuzzle,
    prepareRdnCatalogueLevel: v006Builder.prepareRdnCatalogueLevel,
    builder: v006Builder, levels: v006Levels, progression: v006Progression, effects: v006Effects, release: v006Release,
  },
  v007: {
    contract: v007Contract,
    generateRdnPuzzle: v007Builder.generateRdnPuzzle,
    prepareRdnCatalogueLevel: v007Builder.prepareRdnCatalogueLevel,
    builder: v007Builder, levels: v007Levels, progression: v007Progression, effects: v007Effects, release: v007Release,
  },
  v008: {
    contract: v008Contract,
    generateRdnPuzzle: v008Builder.generateRdnPuzzle,
    prepareRdnCatalogueLevel: v008Builder.prepareRdnCatalogueLevel,
    builder: v008Builder, levels: v008Levels, progression: v008Progression, effects: v008Effects, release: v008Release,
  },
  v009: {
    contract: v009Contract,
    generateRdnPuzzle: v009Builder.generateRdnPuzzle,
    prepareRdnCatalogueLevel: v009Builder.prepareRdnCatalogueLevel,
    builder: v009Builder, levels: v009Levels, progression: v009Progression, effects: v009Effects, release: v009Release,
  },
  v010: {
    contract: v010Contract,
    generateRdnPuzzle: v010Builder.generateRdnPuzzle,
    prepareRdnCatalogueLevel: v010Builder.prepareRdnCatalogueLevel,
    builder: v010Builder, levels: v010Levels, progression: v010Progression, effects: v010Effects, release: v010Release,
  },
  v011: {
    contract: v011Contract,
    generateRdnPuzzle: v011Builder.generateRdnPuzzle,
    prepareRdnCatalogueLevel: v011Builder.prepareRdnCatalogueLevel,
    builder: v011Builder, levels: v011Levels, progression: v011Progression, effects: v011Effects, release: v011Release,
  },
  v012: {
    contract: v012Contract,
    generateRdnPuzzle: v012Builder.generateRdnPuzzle,
    prepareRdnCatalogueLevel: v012Builder.prepareRdnCatalogueLevel,
    builder: v012Builder, levels: v012Levels, progression: v012Progression, effects: v012Effects, release: v012Release,
  },
} as const;

export type RdnCatalogueVersion = keyof typeof catalogueRuntimes;
export type RdnCatalogueRuntime = typeof catalogueRuntimes[RdnCatalogueVersion];

export const getRdnCatalogueRuntime = (version: string): RdnCatalogueRuntime => {
  const runtime = catalogueRuntimes[version as RdnCatalogueVersion];
  if (!runtime) throw new Error(`Motore catalogo RDN non disponibile per la versione ${version}.`);
  return runtime;
};

export const activeRdnCatalogueRuntime = getRdnCatalogueRuntime(ACTIVE_RDN_CATALOGUE_VERSION);
