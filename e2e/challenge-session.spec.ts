import { test, expect } from '@playwright/test';
import { expectMainMenu, gotoMainMenu } from './helpers/mainMenu';
import { answerCurrentQuizStep, expectChallengeSelect, expectChallengeSessionReady } from './helpers/challenge';

test.describe('Challenge Session', () => {
  test.beforeEach(async ({ page }) => {
    await gotoMainMenu(page);
  });

  test('can navigate to challenge select screen', async ({ page }) => {
    await page.getByRole('button', { name: /Challenge Arena/i }).click();
    await expectChallengeSelect(page);
    await expect(page.getByText(/Reading Challenge/i)).toBeVisible();
    await expect(page.getByText(/Vocabulary Quiz/i)).toBeVisible();
    await expect(page.getByText(/Fill in the Blank/i)).toBeVisible();
  });

  test('can start a grammar challenge and answer questions', async ({ page }) => {
    await page.getByRole('button', { name: /Challenge Arena/i }).click();
    await expectChallengeSelect(page);
    await page.getByRole('button', { name: /Grammar Quiz/i }).click();
    await expectChallengeSessionReady(page, 'Grammar Quiz');

    await page.getByTestId('quiz-option').first().click();

    await expect(page.getByTestId('quiz-continue')).toBeVisible({ timeout: 5_000 });
  });

  test('can complete a grammar challenge and see results', async ({ page }) => {
    await page.getByRole('button', { name: /Challenge Arena/i }).click();
    await expectChallengeSelect(page);
    await page.getByRole('button', { name: /Grammar Quiz/i }).click();
    await expectChallengeSessionReady(page, 'Grammar Quiz');

    for (let i = 0; i < 15; i++) {
      if (await page.getByRole('button', { name: 'Continue' }).isVisible()) {
        break;
      }
      const result = await answerCurrentQuizStep(page);
      if (result === 'summary') {
        break;
      }
    }

    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible({ timeout: 5_000 });
    await expect(page.getByText('Question Breakdown')).toBeVisible();
  });

  test('can return from challenge select with back button', async ({ page }) => {
    await page.getByRole('button', { name: /Challenge Arena/i }).click();
    await expectChallengeSelect(page);

    await page.getByRole('button', { name: 'Back to Menu' }).click();

    await expectMainMenu(page);
  });

  test('vocabulary challenge loads when available', async ({ page }) => {
    await page.getByRole('button', { name: /Challenge Arena/i }).click();
    await expectChallengeSelect(page);
    const vocabButton = page.getByRole('button', { name: /Vocabulary Quiz/i });
    await expect(vocabButton).toBeVisible();

    const isDisabled = await vocabButton.isDisabled().catch(() => false);
    if (!isDisabled) {
      await vocabButton.click();
      await expectChallengeSessionReady(page, 'Vocabulary Quiz');
    }
  });

  test('cloze challenge loads when available', async ({ page }) => {
    await page.getByRole('button', { name: /Challenge Arena/i }).click();
    await expectChallengeSelect(page);
    const clozeButton = page.getByRole('button', { name: /Fill in the Blank/i });
    await expect(clozeButton).toBeVisible();

    const isDisabled = await clozeButton.isDisabled().catch(() => false);
    if (!isDisabled) {
      await clozeButton.click();
      await expectChallengeSessionReady(page, 'Fill in the Blank');
    }
  });
});
