import { expect, type Page } from '@playwright/test';

export async function expectChallengeSelect(page: Page): Promise<void> {
  await expect(page.getByText('Choose your challenge type')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByRole('button', { name: /Grammar Quiz/i })).toBeVisible();
}

export async function expectChallengeSessionReady(page: Page, title?: RegExp | string): Promise<void> {
  await expect(page.getByRole('button', { name: 'Back to Menu' })).toBeVisible({ timeout: 5_000 });
  if (title) {
    await expect(page.getByText(title)).toBeVisible();
  }
  await expect(page.getByTestId('quiz-option').first()).toBeEnabled({ timeout: 5_000 });
}

export async function answerCurrentQuizStep(page: Page): Promise<'summary' | 'next-question'> {
  const firstOption = page.getByTestId('quiz-option').first();
  const continueButton = page.getByTestId('quiz-continue');

  await expect(firstOption).toBeEnabled({ timeout: 5_000 });
  await firstOption.click();
  await expect(continueButton).toBeVisible({ timeout: 5_000 });
  await continueButton.click();

  const summary = page.getByRole('button', { name: 'Continue' });
  const nextQuestion = page.getByTestId('quiz-option').first();

  await expect.poll(async () => {
    if (await summary.isVisible()) return 'summary';
    if (await nextQuestion.isEnabled()) {
      return 'next-question';
    }
    return 'waiting';
  }).not.toBe('waiting');

  return (await summary.isVisible()) ? 'summary' : 'next-question';
}
