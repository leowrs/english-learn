# Resource Expansion Plan - 2026-04-27

## Scope

Create a first resource expansion pass for The Word Keeper's Chronicle:

- Keep the Gemini web Lyria BGM files already installed.
- Add lightweight visual assets that improve the main menu and character presence.
- Add more character expression variants without exceeding art package budgets.
- Add a few practical SFX keys and wire them to real UI events.
- Verify through unit/content tests, full local gate, and packaged Electron smoke.

## Checklist

- [x] Generate lightweight SVG art assets:
  - [x] main menu hero illustration
  - [x] chibi companion sprites for key characters
  - [x] new expression sprite variants for characters that currently alias too many states
- [x] Generate additional SFX files:
  - [x] card reveal
  - [x] achievement unlock
  - [x] save slot
  - [x] quest reward
- [x] Wire visual assets into runtime:
  - [x] update main menu layout
  - [x] add chibi companion row
  - [x] update character expression mappings
- [x] Wire SFX into runtime:
  - [x] add SFX keys and file mappings
  - [x] play achievement unlock sound
  - [x] play save slot sound
  - [x] play card reveal or quest reward where practical
- [x] Add or update tests:
  - [x] main menu renders resource-backed hero/chibi assets
  - [x] story art coverage sees new expression mappings
  - [x] audio manager covers new SFX keys
  - [x] packaged smoke fetches representative visual and audio assets
- [x] Verification:
  - [x] targeted Vitest
  - [x] npm run check:all
  - [x] npm run electron:verify

## Notes

- Prefer SVG for this pass to keep package size controlled.
- Do not rerun local fallback BGM generation over Gemini BGM.
- Avoid adding visible tutorial copy; new visual elements should make the game feel richer without explaining themselves.
