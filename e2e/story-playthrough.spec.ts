import { test, expect } from '@playwright/test';
import { expectMainMenu, gotoMainMenu } from './helpers/mainMenu';
import { advanceDialogue, dialogueText, enterFirstStoryChapter, expectStoryReady } from './helpers/story';

test.describe('Story Playthrough', () => {
  test.beforeEach(async ({ page }) => {
    await gotoMainMenu(page);
  });

  test('can navigate from main menu to chapter select', async ({ page }) => {
    await page.getByText('Story Chapters').click();
    // Should see chapter select screen with at least one chapter
    await expect(page.getByRole('heading', { name: 'Story Chapters' })).toBeVisible({ timeout: 5_000 });
    await expect(page.getByText('Select a chapter to play')).toBeVisible();
  });

  test('can enter a story chapter and see dialogue', async ({ page }) => {
    await enterFirstStoryChapter(page);

    await expect(page.getByTestId('dialogue-box')).toContainText(/The iron gates of the Academy|You stand before the grand gates/i);
  });

  test('can advance dialogue with Space key', async ({ page }) => {
    await enterFirstStoryChapter(page);

    const textBefore = await dialogueText(page).textContent();

    await advanceDialogue(page);

    await expect(dialogueText(page)).not.toContainText(textBefore ?? '');
  });

  test('can select a choice when presented', async ({ page }) => {
    await enterFirstStoryChapter(page);
    const choicePanel = page.getByTestId('choice-panel');
    const firstChoice = page.getByTestId('choice-option').first();
    let selectedChoice = false;

    for (let i = 0; i < 20; i++) {
      if (await choicePanel.isVisible()) {
        await expect(firstChoice).toBeVisible();
        await page.keyboard.press('1');
        selectedChoice = true;
        break;
      }
      await advanceDialogue(page);
    }

    expect(selectedChoice).toBe(true);
    await expect(page.locator('body')).toBeVisible();
  });

  test('can return to menu with Escape', async ({ page }) => {
    await enterFirstStoryChapter(page);

    await page.keyboard.press('Escape');

    await expectMainMenu(page);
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
    await expectStoryReady(page);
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
    await expectMainMenu(page);
    await page.reload();
    await expectMainMenu(page);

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
    await expectMainMenu(page);
    await page.reload();
    await expectMainMenu(page);

    await page.getByText('Story Chapters').click();
    await page.getByRole('button', { name: /Load Slot 1/i }).click();
    await expect(dialogueBox).toBeVisible({ timeout: 5_000 });
    await dialogueBox.click();
    await expect(dialogueText).toContainText(savedText);
  });
});
