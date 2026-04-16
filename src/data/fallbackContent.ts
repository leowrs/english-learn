/**
 * Fallback content — used when content JSON is not yet available.
 */

import type { ChapterData, Character } from '../types/story';

export const FALLBACK_CHARACTERS: readonly Character[] = [
  {
    id: 'shenhe',
    name: 'Shen He',
    nameZh: '\u6C88\u9E64',
    role: 'mentor',
    description: 'The youngest instructor at the Academy.',
    portraits: { default: '', smile: '', serious: '' },
  },
  {
    id: 'luyan',
    name: 'Lu Yan',
    nameZh: '\u9646\u781A',
    role: 'rival',
    description: 'A talented student with exceptional listening skills.',
    portraits: { default: '', excited: '', worried: '' },
  },
];

export const FALLBACK_CHAPTER: ChapterData = {
  id: 'chapter-01',
  number: 1,
  title: 'The First Word',
  titleZh: '\u5165\u5B66\u8BD5\u70BC',
  requiredSkills: {},
  characters: ['shenhe', 'luyan'],
  nodes: [
    {
      id: 'start',
      text: 'You stand before the grand gates of the Academy of Linguistic Arts. The ancient stone archway shimmers with faintly glowing inscriptions.',
      background: 'gate-entrance',
      nextNodeId: 'meet-shenhe',
    },
    {
      id: 'meet-shenhe',
      characterId: 'shenhe',
      expression: 'default',
      text: 'Welcome, new student. I am Shen He, an instructor here at the Academy. I sense something... unusual about you.',
      nextNodeId: 'shenhe-explain',
    },
    {
      id: 'shenhe-explain',
      characterId: 'shenhe',
      expression: 'serious',
      text: 'You possess a rare gift \u2014 the ability to Resonate with the deep structure of language. But your foundation is weak. We have much work to do.',
      choices: [
        { text: 'I\'m ready to learn.', nextNodeId: 'meet-luyan' },
        { text: 'What exactly is Resonance?', nextNodeId: 'resonance-explain' },
      ],
    },
    {
      id: 'resonance-explain',
      characterId: 'shenhe',
      expression: 'smile',
      text: 'Resonance is the ability to perceive the underlying patterns of language \u2014 grammar, rhythm, meaning. Most students must learn these by rote. You can feel them. But feeling and mastery are very different things.',
      nextNodeId: 'meet-luyan',
    },
    {
      id: 'meet-luyan',
      characterId: 'luyan',
      expression: 'excited',
      text: 'Hey! You must be the new recruit everyone is talking about. I\'m Lu Yan \u2014 we\'re in the same year. Want to grab some tea before the entrance exam?',
      choices: [
        { text: 'Sure, let\'s go.', nextNodeId: 'end' },
        { text: 'I\'d rather prepare on my own.', nextNodeId: 'end' },
      ],
    },
    {
      id: 'end',
      text: 'To be continued... Full story content is loading.',
    },
  ],
};
