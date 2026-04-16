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
};

/**
 * Look up a background component by key.
 * Returns undefined if no match.
 */
export function getBackgroundComponent(key: string): ComponentType | undefined {
  return backgroundRegistry[key];
}

/** All registered background keys */
export const backgroundKeys = Object.keys(backgroundRegistry) as readonly string[];
