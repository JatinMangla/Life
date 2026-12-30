import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const screens = [
  ['today', /Good to see you/],
  ['resume', 'Resume review'],
  ['tailor', 'Tailor to a job'],
  ['jobs', 'Job matches'],
  ['applications', 'Applications'],
  ['inbox', 'Job inbox'],
  ['interview', 'Mock interview'],
  ['profile', 'Profile'],
] as const;

const open = async (page: Page) => {
  await page.goto('/demo/careerpilot-ai');
  // Clicks before hydration do nothing.
  await page.waitForLoadState('networkidle');
};

/** Below tablet width the navigation is a drawer behind the Menu button. */
const openMenu = async (page: Page) => {
  const menu = page.getByRole('button', { name: /^Menu, current screen/ });
  if (await menu.isVisible()) await menu.click();
};

const nav = async (page: Page, view: string) => {
  await openMenu(page);
  await page
    .getByRole('navigation', { name: 'CareerPilot AI' })
    .locator(`a[href="#/${view}"]`)
    .click();
};

const heading = (page: Page, name: string | RegExp) =>
  page.getByRole('heading', { level: 1, name });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('demo-welcome:careerpilot-ai', 'seen'));
});

test('every screen opens from the navigation', async ({ page }) => {
  await open(page);

  for (const [view, title] of screens) {
    await nav(page, view);
    await expect(heading(page, title)).toBeVisible();
  }
});

test('find a job, tailor it, approve and mark it submitted', async ({ page }) => {
  await open(page);
  await nav(page, 'jobs');
  await page.getByRole('button', { name: /Frontend engineer Harbourlight Health/ }).click();
  await page.getByRole('button', { name: 'Tailor my resume' }).click();

  await page.getByRole('button', { name: 'Propose tailoring plan' }).click();
  await page.getByLabel(/Have you done this/).fill('Ran the accessibility guild for a year');
  await page.getByRole('button', { name: 'Reject Skills change' }).click();
  await page.getByRole('button', { name: 'Write cover letter and answers' }).click();
  await expect(page.getByLabel('Cover letter')).toHaveValue(/Harbourlight Health/);
  await expect(page.getByLabel('Tailored resume lines')).toHaveValue(/accessibility guild/);
  await page.getByRole('button', { name: 'Approve and add to applications' }).click();

  await expect(heading(page, 'Applications')).toBeVisible();
  await page.getByRole('button', { name: 'Open form for Harbourlight Health' }).click();
  const dialog = page.getByRole('dialog', { name: /Harbourlight Health/ });
  await dialog.getByRole('button', { name: 'I submitted it' }).click();

  await expect(
    page.locator('[data-column="Submitted"]').getByText('Harbourlight Health')
  ).toBeVisible();
  await nav(page, 'today');
  await expect(page.getByRole('meter', { name: 'Submitted' })).toHaveAttribute(
    'aria-valuenow',
    '13'
  );

  await nav(page, 'inbox');
  await page.getByRole('button', { name: 'Sync inbox' }).click();
  await expect(page.getByRole('heading', { name: /Your application: Frontend engineer/ })).toBeVisible();
  await page.getByRole('button', { name: 'Record as screening call' }).click();
  await nav(page, 'applications');
  await expect(page.getByLabel('Stage for Harbourlight Health')).toHaveValue('screen');
});

test('reply to an email, practise an answer and accept a rewrite', async ({ page }) => {
  await open(page);
  await nav(page, 'inbox');
  await page.getByRole('button', { name: 'Draft a reply' }).click();
  await expect(page.getByLabel('Your reply')).toHaveValue(/Hi Priya/);
  await page.getByRole('button', { name: 'Send reply' }).click();
  await expect(page.getByRole('button', { name: /^Needs action/ })).toContainText('2');

  await nav(page, 'interview');
  await page.getByRole('button', { name: 'Start interview' }).click();
  await page.getByLabel('Your answer').fill('We did things.');
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await expect(page.getByText(/Can you walk me through that/)).toBeVisible();

  await nav(page, 'resume');
  await page.getByRole('button', { name: /^Accept rewrite: Describes a task/ }).click();
  await expect(page.getByRole('meter', { name: 'Overall' })).toHaveAttribute('aria-valuenow', '70');
});

test('AI calls count down and warn near the free limit', async ({ page }) => {
  await open(page);
  await nav(page, 'resume');

  for (let left = 53; left >= 50; left -= 1) {
    await page.getByRole('button', { name: 'Validate again' }).click();
    await expect(page.getByText(`${left} of 250 AI calls left today`)).toBeAttached();
  }

  await expect(page.getByText(/Approaching the free limit/)).toBeVisible();
});

test('the tour runs from the first step to Finish', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Take the tour' }).click();
  const dialog = page.locator('dialog[open]');

  for (let step = 1; step < 9; step += 1) {
    await expect(dialog.getByText(`${step} of 9`)).toBeVisible();
    await dialog.getByRole('button', { name: 'Next' }).click();
  }

  await dialog.getByRole('button', { name: 'Finish' }).click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('reset restores the sample data', async ({ page }) => {
  await open(page);
  await nav(page, 'applications');
  await page.getByRole('button', { name: 'I submitted it, Pennant Freight' }).click();
  await expect(page.locator('[data-column="Submitted"]').getByText('Pennant Freight')).toBeVisible();

  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(heading(page, /Good to see you/)).toBeVisible();
  await nav(page, 'applications');
  await expect(
    page.getByRole('button', { name: 'I submitted it, Pennant Freight' })
  ).toBeVisible();
});
