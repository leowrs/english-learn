export interface MainMenuHeroAsset {
  readonly src: string;
  readonly alt: string;
}

export interface MainMenuChibiCompanion {
  readonly id: string;
  readonly name: string;
  readonly src: string;
}

export const mainMenuHeroAsset: MainMenuHeroAsset = {
  src: './art/ui/main-menu-hero.svg',
  alt: 'Academy main view',
};

export const mainMenuChibiCompanions: readonly MainMenuChibiCompanion[] = [
  { id: 'shenhe', name: 'Shen He', src: './art/chibi/shenhe.svg' },
  { id: 'luyan', name: 'Lu Yan', src: './art/chibi/luyan.svg' },
  { id: 'suwan', name: 'Su Wan', src: './art/chibi/suwan.svg' },
  { id: 'jibai', name: 'Ji Bai', src: './art/chibi/jibai.svg' },
  { id: 'peizheng', name: 'Pei Zheng', src: './art/chibi/peizheng.svg' },
];

function toArtManifestPath(assetPath: string): string {
  return assetPath.replace(/^\.\/art\//, './');
}

export function getMainMenuArtManifestPaths(): readonly string[] {
  return [
    toArtManifestPath(mainMenuHeroAsset.src),
    ...mainMenuChibiCompanions.map((companion) => toArtManifestPath(companion.src)),
  ];
}
