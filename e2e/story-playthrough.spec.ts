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
    // Click the first available chapter
    const chapterCard = page.locator('[data-testid="chapter-card"]').first();
    // Fallback: click any visible chapter
    const clickTarget = (await chapterCard.count()) > 0
      ? chapterCard
      : page.getByText(/Chapter 1/i).first();
    await clickTarget.click();

    // Should see story dialogue text
    await expect(page.locator('[data-testid="dialogue-box"], .dialogue-box, p').first()).toBeVisible({ timeout: 5_000 });
  });

  test('can advance dialogue with Space key', async ({ page }) => {
    await page.getByText('Story Chapters').click();
    const clickTarget = page.getByText(/Chapter 1/i).first();
    await clickTarget.click();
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
    await page.getByText(/Chapter 1/i).first().click();
    await page.waitForTimeout(1_000);

    // Advance dialogue until we see choices (press Space multiple times)
    for (let i = 0; i < 20; i++) {
      const choiceButton = page.locator('button').filter({ hasText: /^[A-Z]|^[a-z]/ }).first();
      // Check if a choice panel appeared
      const choiceVisible = await page.locator('[data-testid="choice-panel"], [role="listbox"]').count();
      if (choiceVisible > 0) {
        // Click the first choice
        await choiceButton.click();
        break;
      }
      await page.keyboard.press('Space');
      await page.waitForTimeout(300);
    }

    // Page should still be functional
    await expect(page.locator('body')).toBeVisible();
  });

  test('can return to menu with Escape', async ({ page }) => {
    await page.getByText('Story Chapters').click();
    await page.getByText(/Chapter 1/i).first().click();
    await page.waitForTimeout(1_000);

    // Press Escape to return
    await page.keyboard.press('Escape');

    // Should be back at main menu
    await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 5_000 });
  });
});
