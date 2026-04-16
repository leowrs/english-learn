/**
 * Portrait registry — maps characterId + expression to SVG portrait components.
 */

import type { ComponentType } from 'react';
import { ShenHe, shenHeExpressions } from './ShenHe';
import { LuYan, luYanExpressions } from './LuYan';
import { SuWan, suWanExpressions } from './SuWan';
import { JiBai, jiBaiExpressions } from './JiBai';
import { PeiZheng, peiZhengExpressions } from './PeiZheng';

export interface PortraitProps {
  readonly expression?: string;
}

interface PortraitEntry {
  readonly component: ComponentType<PortraitProps>;
  readonly expressions: readonly string[];
}

const portraitRegistry: Readonly<Record<string, PortraitEntry>> = {
  shenhe: { component: ShenHe, expressions: shenHeExpressions },
  luyan: { component: LuYan, expressions: luYanExpressions },
  suwan: { component: SuWan, expressions: suWanExpressions },
  jibai: { component: JiBai, expressions: jiBaiExpressions },
  peizheng: { component: PeiZheng, expressions: peiZhengExpressions },
};

/**
 * Get portrait component for a character.
 * Returns undefined if character not registered.
 */
export function getPortraitComponent(characterId: string): PortraitEntry | undefined {
  return portraitRegistry[characterId];
}

/** All registered character IDs for portraits */
export const portraitCharacterIds = Object.keys(portraitRegistry) as readonly string[];
