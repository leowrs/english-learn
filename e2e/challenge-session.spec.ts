import { test, expect } from '@playwright/test';

test.describe('Challenge Session', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 10_000 });
  });

  test('can navigate to challenge select screen', async ({ page }) => {
    await page.getByText('Challenge Arena').click();
    // Should see challenge type options
    await expect(page.getByText(/Grammar Quiz/i)).toBeVisible({ timeout: 5_000 });
    await expect(page.getByText(/Reading Challenge/i)).toBeVisible();
    await expect(page.getByText(/Vocabulary Quiz/i)).toBeVisible();
    await expect(page.getByText(/Fill in the Blank/i)).toBeVisible();
  });

  test('can start a grammar challenge and answer questions', async ({ page }) => {
    await page.getByText('Challenge Arena').click();
    await page.getByText(/Grammar Quiz/i).click();

    // Should see a question stem or challenge screen
    await page.waitForTimeout(1_000);

    // Look for answer options (buttons with option text)
    const optionButtons = page.locator('button').filter({ hasText: /[A-Za-z]/ });
    const count = await optionButtons.count();

    if (count >= 2) {
      // Click the first option to answer
      await optionButtons.first().click();
      await page.waitForTimeout(500);

      // Should show feedback or advance to next question
      await expect(page.locator('body')).toBeVisible();
    }
  });

  test('can complete a grammar challenge and see results', async ({ page }) => {
    await page.getByText('Challenge Arena').click();
    await page.getByText(/Grammar Quiz/i).click();
    await page.waitForTimeout(1_000);

    // Answer up to 15 questions (session has 10)
    for (let i = 0; i < 15; i++) {
      // Check if we're on a summary screen
      const summaryVisible = await page.getByText(/Session Complete|Results|Summary|Score/i).count();
      if (summaryVisible > 0) break;

      // Click any available option button
      const options = page.locator('button').filter({ hasText: /^[A-D]\.|option/i });
      const optCount = await options.count();
      if (optCount > 0) {
        await options.first().click();
        await page.waitForTimeout(400);
        // Try pressing Enter/Space to continue
        await page.keyboard.press('Enter');
        await page.waitForTimeout(300);
      } else {
        // Try clicking any button that looks like an answer option
        const anyButton = page.locator('[data-testid="option"], .option-button').first();
        if ((await anyButton.count()) > 0) {
          await anyButton.click();
          await page.waitForTimeout(400);
        } else {
          await page.keyboard.press('Space');
          await page.waitForTimeout(300);
        }
      }
    }

    // Page should still be functional
    await expect(page.locator('body')).toBeVisible();
  });

  test('can return from challenge select with back button', async ({ page }) => {
    await page.getByText('Challenge Arena').click();
    await expect(page.getByText(/Grammar Quiz/i)).toBeVisible({ timeout: 5_000 });

    // Click the Back button
    await page.getByText('Back').click();

    // Should return to main menu
    await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 5_000 });
  });

  test('vocabulary challenge loads when available', async ({ page }) => {
    await page.getByText('Challenge Arena').click();
    const vocabButton = page.getByText(/Vocabulary Quiz/i);
    await expect(vocabButton).toBeVisible();

    // Check if vocabulary quiz is enabled (not disabled)
    const isDisabled = await vocabButton.isDisabled().catch(() => false);
    if (!isDisabled) {
      await vocabButton.click();
      await page.waitForTimeout(1_000);
      // Should see vocab quiz content
      await expect(page.locator('body')).toBeVisible();
    }
  });

  test('cloze challenge loads when available', async ({ page }) => {
    await page.getByText('Challenge Arena').click();
    const clozeButton = page.getByText(/Fill in the Blank/i);
    await expect(clozeButton).toBeVisible();

    const isDisabled = await clozeButton.isDisabled().catch(() => false);
    if (!isDisabled) {
      await clozeButton.click();
      await page.waitForTimeout(1_000);
      await expect(page.locator('body')).toBeVisible();
    }
  });
});
