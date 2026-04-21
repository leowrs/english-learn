/**
 * SettingsScreen — Audio, display, and data settings.
 */

import { useSettingsStore } from '../stores/settingsStore';

function SettingsSlider({
  label,
  value,
  onChange,
}: {
  readonly label: string;
  readonly value: number;
  readonly onChange: (v: number) => void;
}) {
  return (
    <div>
      <label className="text-sm mb-1 block" style={{ color: 'var(--color-academy-muted)' }}>
        {label}: {Math.round(value * 100)}%
      </label>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(value * 100)}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="w-full"
      />
    </div>
  );
}

export interface SettingsScreenProps {
  readonly onBack: () => void;
}

export function SettingsScreen({ onBack }: SettingsScreenProps) {
  const {
    musicVolume, sfxVolume, textSpeed, dailyNewWordLimit, autoPlayDialogue,
    setMusicVolume, setSfxVolume, setTextSpeed, setDailyNewWordLimit, setAutoPlayDialogue,
  } = useSettingsStore();

  return (
    <div className="flex-1 flex flex-col items-center px-4 py-8">
      <div className="w-full max-w-md">
        <button
          className="mb-6 text-sm cursor-pointer"
          style={{ color: 'var(--color-academy-muted)' }}
          onClick={onBack}
        >
          &larr; Back to Menu
        </button>

        <h2 className="text-2xl font-bold mb-6" style={{ color: 'var(--color-academy-text)' }}>
          Settings
        </h2>

        <div className="flex flex-col gap-5">
          <SettingsSlider label="Music Volume" value={musicVolume} onChange={setMusicVolume} />
          <SettingsSlider label="SFX Volume" value={sfxVolume} onChange={setSfxVolume} />

          <div>
            <label className="text-sm mb-1 block" style={{ color: 'var(--color-academy-muted)' }}>
              Text Speed
            </label>
            <div className="flex gap-2">
              {(['slow', 'normal', 'fast', 'instant'] as const).map((speed) => (
                <button
                  key={speed}
                  className="px-3 py-1 rounded text-sm cursor-pointer"
                  style={{
                    backgroundColor: textSpeed === speed ? 'var(--color-academy-primary)' : 'var(--color-academy-surface)',
                    color: textSpeed === speed ? '#1a1a2e' : 'var(--color-academy-text)',
                  }}
                  onClick={() => setTextSpeed(speed)}
                >
                  {speed.charAt(0).toUpperCase() + speed.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <label className="text-sm mb-1 block" style={{ color: 'var(--color-academy-muted)' }}>
                Auto Advance Dialogue
              </label>
              <p className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
                Automatically continue after each fully revealed story line.
              </p>
            </div>
            <button
              type="button"
              className="px-3 py-1 rounded text-sm cursor-pointer"
              style={{
                backgroundColor: autoPlayDialogue ? 'var(--color-academy-primary)' : 'var(--color-academy-surface)',
                color: autoPlayDialogue ? '#1a1a2e' : 'var(--color-academy-text)',
              }}
              onClick={() => setAutoPlayDialogue(!autoPlayDialogue)}
            >
              {autoPlayDialogue ? 'On' : 'Off'}
            </button>
          </div>

          <div>
            <label className="text-sm mb-1 block" style={{ color: 'var(--color-academy-muted)' }}>
              Daily New Words: {dailyNewWordLimit}
            </label>
            <input
              type="range"
              min={5}
              max={50}
              step={5}
              value={dailyNewWordLimit}
              onChange={(e) => setDailyNewWordLimit(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
