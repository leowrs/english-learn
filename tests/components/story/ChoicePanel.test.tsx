import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ChoicePanel } from '../../../src/components/story/ChoicePanel';
import { SFX_KEYS } from '../../../src/systems/audio/audioKeys';
import type { SkillProfile } from '../../../src/types/game';
import type { DialogueChoice } from '../../../src/types/story';

const audioMocks = vi.hoisted(() => ({
  playSfx: vi.fn(),
}));

vi.mock('../../../src/systems/audio/audioManager', () => ({
  playSfx: audioMocks.playSfx,
}));

vi.mock('framer-motion', () => ({
  motion: {
    button: ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, transition, whileHover, whileTap, ...rest } = props;
      return <button {...rest}>{children}</button>;
    },
  },
}));

const fullSkills: SkillProfile = {
  hearing: { level: 1, xp: 0, maxXp: 100 },
  reading: { level: 1, xp: 0, maxXp: 100 },
  grammar: { level: 1, xp: 0, maxXp: 100 },
  lexicon: { level: 1, xp: 0, maxXp: 100 },
  expression: { level: 1, xp: 0, maxXp: 100 },
  synthesis: { level: 1, xp: 0, maxXp: 100 },
};

const choices: readonly DialogueChoice[] = [
  { text: 'Take the left path', nextNodeId: 'left' },
  { text: 'Take the right path', nextNodeId: 'right' },
];

const gatedChoices: readonly DialogueChoice[] = [
  {
    text: 'Open the grammar gate',
    nextNodeId: 'gate',
    requiredSkill: 'grammar',
    requiredLevel: 2,
  },
];

describe('ChoicePanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('plays choice-select audio for keyboard selection', () => {
    const onChoose = vi.fn();

    render(<ChoicePanel choices={choices} skills={fullSkills} onChoose={onChoose} />);
    fireEvent.keyDown(window, { key: '1' });

    expect(onChoose).toHaveBeenCalledWith(0);
    expect(audioMocks.playSfx).toHaveBeenCalledWith(SFX_KEYS.CHOICE_SELECT);
  });

  it('plays choice-select audio for mouse selection', () => {
    const onChoose = vi.fn();

    render(<ChoicePanel choices={choices} skills={fullSkills} onChoose={onChoose} />);
    fireEvent.click(screen.getByText('Take the right path'));

    expect(onChoose).toHaveBeenCalledWith(1);
    expect(audioMocks.playSfx).toHaveBeenCalledWith(SFX_KEYS.CHOICE_SELECT);
  });

  it('ignores unavailable skill-gated choices for keyboard and mouse selection', () => {
    const onChoose = vi.fn();

    render(<ChoicePanel choices={gatedChoices} skills={fullSkills} onChoose={onChoose} />);
    fireEvent.keyDown(window, { key: '1' });
    fireEvent.click(screen.getByText('Open the grammar gate'));

    expect(onChoose).not.toHaveBeenCalled();
    expect(audioMocks.playSfx).not.toHaveBeenCalled();
  });
});
