/**
 * Background registry — maps string keys to React background components.
 */

import type { ComponentType } from 'react';
import { GateEntrance } from './GateEntrance';
import { Courtyard } from './Courtyard';
import { AcademyHall } from './AcademyHall';
import { StudyHall } from './StudyHall';
import { Dormitory } from './Dormitory';
import { Library } from './Library';
import { Garden } from './Garden';

const backgroundRegistry: Readonly<Record<string, ComponentType>> = {
  'gate-entrance': GateEntrance,
  'courtyard': Courtyard,
  'academy-hall': AcademyHall,
  'study-hall': StudyHall,
  'dormitory': Dormitory,
  'library': Library,
  'garden': Garden,
  'forbidden-archive': Library,
  'subjunctive-gate': Garden,
  'final-word-chamber': Garden,
};

const backgroundAssetBaseUrl = `${import.meta.env.BASE_URL}art/backgrounds`;

const backgroundAssetRegistry: Readonly<Record<string, string>> = {
  'gate-entrance': `${backgroundAssetBaseUrl}/gate-entrance.png`,
  'courtyard': `${backgroundAssetBaseUrl}/courtyard.png`,
  'academy-hall': `${backgroundAssetBaseUrl}/academy-hall.png`,
  'study-hall': `${backgroundAssetBaseUrl}/study-hall.png`,
  'dormitory': `${backgroundAssetBaseUrl}/dormitory.png`,
  'library': `${backgroundAssetBaseUrl}/library.png`,
  'garden': `${backgroundAssetBaseUrl}/garden.png`,
  'forbidden-archive': `${backgroundAssetBaseUrl}/forbidden-archive.png`,
  'subjunctive-gate': `${backgroundAssetBaseUrl}/subjunctive-gate.png`,
  'final-word-chamber': `${backgroundAssetBaseUrl}/final-word-chamber.png`,
};

/**
 * Look up a background component by key.
 * Returns undefined if no match.
 */
export function getBackgroundComponent(key: string): ComponentType | undefined {
  return backgroundRegistry[key];
}

/**
 * Look up a generated background asset by key.
 * Returns undefined if no generated asset is registered.
 */
export function getBackgroundAssetUrl(key: string): string | undefined {
  return backgroundAssetRegistry[key];
}

/** All registered background keys */
export const backgroundKeys = Object.keys(backgroundRegistry) as readonly string[];

/** All generated background asset keys */
export const backgroundAssetKeys = Object.keys(backgroundAssetRegistry) as readonly string[];
