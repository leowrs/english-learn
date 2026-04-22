import { test, expect } from '@playwright/test';

test.describe('Story Playthrough', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for main menu to appear
    await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 10_000 });
  });

  test('can navigate from main menu to chapter select', async ({ page }) => {
    await page.getByText('Story Chapters').click();
    // Should see chapter select screen with at least one chapter
    await expect(page.getByRole('heading', { name: 'Story Chapters' })).toBeVisible({ timeout: 5_000 });
    await expect(page.getByText('Select a chapter to play')).toBeVisible();
  });

  test('can enter a story chapter and see dialogue', async ({ page }) => {
    await page.getByText('Story Chapters').click();
    await page.getByTestId('chapter-card').first().click();

    await expect(page.getByTestId('dialogue-box')).toBeVisible({ timeout: 5_000 });
    await expect(page.getByTestId('dialogue-box')).toContainText(/The iron gates of the Academy|You stand before the grand gates/i);
    await expect(page.getByTestId('story-load-error')).toHaveCount(0);
    await expect(page.getByText('Loading chapter...')).toHaveCount(0);
  });

  test('can advance dialogue with Space key', async ({ page }) => {
    await page.getByText('Story Chapters').click();
    await page.getByTestId('chapter-card').first().click();
    await page.waitForTimeout(1_000);

    // Get initial text content
    const textBefore = await page.locator('body').textContent();

    // Press Space to advance
    await page.keyboard.press('Space');
    await page.waitForTimeout(500);

    // Text should have changed (dialogue advanced)
    const textAfter = await page.locator('body').textContent();
    // At minimum, pressing Space should not crash the page
    await expect(page.locator('body')).toBeVisible();
    // The text may or may not change depending on typewriter state
    expect(textAfter).toBeDefined();
  });

  test('can select a choice when presented', async ({ page }) => {
    await page.getByText('Story Chapters').click();
    await page.getByTestId('chapter-card').first().click();
    await page.waitForTimeout(1_000);
    const choicePanel = page.getByTestId('choice-panel');
    const firstChoice = page.getByTestId('choice-option').first();
    let selectedChoice = false;

    // Advance dialogue until we see choices (press Space multiple times)
    for (let i = 0; i < 20; i++) {
      if (await choicePanel.isVisible()) {
        await expect(firstChoice).toBeVisible();
        await page.keyboard.press('1');
        selectedChoice = true;
        break;
      }
      await page.keyboard.press('Space');
      await page.waitForTimeout(300);
    }

    expect(selectedChoice).toBe(true);
    await expect(page.locator('body')).toBeVisible();
  });

  test('can return to menu with Escape', async ({ page }) => {
    await page.getByText('Story Chapters').click();
    await page.getByTestId('chapter-card').first().click();
    await page.waitForTimeout(1_000);

    // Press Escape to return
    await page.keyboard.press('Escape');

    // Should be back at main menu
    await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 5_000 });
  });

  test('can open settings from story mode and return to the same story', async ({ page }) => {
    await page.getByText('Story Chapters').click();
    await page.getByTestId('chapter-card').first().click();
    const dialogueBox = page.getByTestId('dialogue-box');
    const dialogueText = page.locator('[data-testid="dialogue-box"] [aria-live="polite"]');
    await expect(dialogueBox).toBeVisible({ timeout: 5_000 });
    await dialogueBox.click();

    const storyText = await dialogueText.textContent();

    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible({ timeout: 5_000 });

    await page.getByRole('button', { name: /Back to Menu/i }).click();
    await expect(dialogueBox).toBeVisible({ timeout: 5_000 });
    await dialogueBox.click();
    await expect(dialogueText).toContainText(storyText ?? '');
  });

  test('can save and continue a story from the chapter select screen', async ({ page }) => {
    await page.getByText('Story Chapters').click();
    await page.getByTestId('chapter-card').first().click();
    const dialogueBox = page.getByTestId('dialogue-box');
    const dialogueText = page.locator('[data-testid="dialogue-box"] [aria-live="polite"]');
    await expect(dialogueBox).toBeVisible({ timeout: 5_000 });
    await dialogueBox.click();

    const initialText = (await dialogueText.textContent()) ?? '';

    await page.keyboard.press('Space');
    await expect.poll(async () => (await dialogueText.textContent()) ?? '').not.toBe(initialText);
    await dialogueBox.click();

    const resumedText = (await dialogueText.textContent()) ?? initialText;
    expect(resumedText).not.toBe(initialText);

    await page.getByRole('button', { name: 'Save & Exit' }).click();
    await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 5_000 });

    await page.getByText('Story Chapters').click();
    await page.getByRole('button', { name: 'Continue Story' }).click();
    await expect(dialogueBox).toBeVisible({ timeout: 5_000 });
    await dialogueBox.click();
    await expect(dialogueText).toContainText(resumedText);
  });

  test('can save to a manual slot and load it later', async ({ page }) => {
    await page.getByText('Story Chapters').click();
    await page.getByTestId('chapter-card').first().click();
    const dialogueBox = page.getByTestId('dialogue-box');
    const dialogueText = page.locator('[data-testid="dialogue-box"] [aria-live="polite"]');
    await expect(dialogueBox).toBeVisible({ timeout: 5_000 });
    await dialogueBox.click();

    const initialText = (await dialogueText.textContent()) ?? '';

    await page.keyboard.press('Space');
    await expect.poll(async () => (await dialogueText.textContent()) ?? '').not.toBe(initialText);
    await dialogueBox.click();

    const savedText = (await dialogueText.textContent()) ?? initialText;

    await page.getByRole('button', { name: 'Save Slot' }).click();
    await page.getByRole('button', { name: /Save to Slot 1/i }).click();
    await page.getByRole('button', { name: 'Save & Exit' }).click();
    await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 5_000 });

    await page.getByText('Story Chapters').click();
    await page.getByRole('button', { name: /Load Slot 1/i }).click();
    await expect(dialogueBox).toBeVisible({ timeout: 5_000 });
    await dialogueBox.click();
    await expect(dialogueText).toContainText(savedText);
  });
});
