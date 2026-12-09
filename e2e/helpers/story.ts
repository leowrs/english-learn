import { expect, type Page } from '@playwright/test';

export function dialogueText(page: Page) {
  return page.locator('[data-testid="dialogue-box"] [aria-live="polite"]');
}

export async function expectStoryReady(page: Page): Promise<void> {
  await expect(page.getByTestId('dialogue-box')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByTestId('story-load-error')).toHaveCount(0);
  await expect(page.getByText('Loading chapter...')).toHaveCount(0);
}

export async function enterFirstStoryChapter(page: Page): Promise<void> {
  await page.getByRole('button', { name: /Story Chapters/i }).click();
  await page.getByTestId('chapter-card').first().click();
  await expectStoryReady(page);
}

export async function advanceDialogue(page: Page): Promise<void> {
  const text = dialogueText(page);
  const continuePrompt = page.getByText('Click to continue...');

  if (!(await continuePrompt.isVisible())) {
    await page.keyboard.press('Space');
    await expect(continuePrompt).toBeVisible();
  }

  const completedText = (await text.textContent()) ?? '';

  await page.keyboard.press('Space');
  await expect.poll(async () => {
    if (await page.getByTestId('choice-panel').isVisible()) {
      return 'choice-panel';
    }

    const currentText = (await text.textContent().catch(() => '')) ?? '';
    return currentText !== completedText ? 'dialogue-advanced' : 'waiting';
  }).not.toBe('waiting');
}
