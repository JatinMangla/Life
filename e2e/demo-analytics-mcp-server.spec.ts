import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const path = '/demo/analytics-mcp-server';
const view = (page: Page, id: string) => page.locator(`[data-view="${id}"]`);

async function open(page: Page, hash = '') {
  await page.addInitScript(() =>
    sessionStorage.setItem('demo-welcome:analytics-mcp-server', 'seen')
  );
  await page.goto(`${path}${hash}`);
  await expect(page.locator('[data-view]')).toBeVisible();
  // Clicks before hydration would be lost; the session keys are seeded after it.
  await page.waitForLoadState('networkidle');
}

/** Below tablet width the navigation is a drawer behind the Menu button. */
const openMenu = async (page: Page) => {
  const menu = page.getByRole('button', { name: /^Menu, current screen/ });
  if (await menu.isVisible()) await menu.click();
};

const nav = (page: Page, name: string) =>
  page.getByRole('navigation', { includeHidden: true }).getByRole('link', { name: new RegExp(`^${name}`), includeHidden: true });

const visit = async (page: Page, name: string) => {
  await openMenu(page);
  await nav(page, name).click();
};

test('every screen opens from the navigation', async ({ page }) => {
  await open(page);

  for (const [label, id, heading] of [
    ['Tools', 'tools', 'Twelve tools'],
    ['Connect', 'connect', 'Connect Claude'],
    ['Safety rails', 'rails', 'Safety rails'],
    ['Audit log', 'audit', 'Audit log'],
    ['State', 'state', 'Stored state'],
    ['Chat', 'chat', 'Ask about your team'],
  ]) {
    await visit(page, label!);
    await expect(view(page, id!).getByRole('heading', { level: 1 })).toHaveText(heading!);
  }
});

test('ask, preview a claim, confirm it and find it in the audit log', async ({ page }) => {
  await open(page);
  const chat = view(page, 'chat');

  await chat.getByRole('button', { name: 'What did Priya work on yesterday?' }).click();
  await expect(chat.getByText(/Priya Raman tracked/)).toBeVisible();
  await chat.getByText('time_day').click();
  await expect(chat.getByRole('region', { name: 'time_day result' })).toContainText(
    'Priya Raman'
  );

  await chat.getByLabel('Your question').fill('Claim 3 hours for today: site visit');
  await chat.getByRole('button', { name: 'Send' }).click();
  await expect(chat.getByText(/nothing has been written yet/)).toBeVisible();
  await chat.getByRole('button', { name: 'Confirm and submit' }).click();
  await expect(chat.getByText(/Submitted as CL-106/)).toBeVisible();

  await chat.getByRole('button', { name: 'Open the audit log' }).click();
  const audit = view(page, 'audit');
  await expect(audit.getByRole('row', { name: /written.*CL-106/ })).toBeVisible();
  await expect(audit.getByRole('row', { name: /dry run/ })).toBeVisible();
});

test('says what it can answer when it does not understand', async ({ page }) => {
  await open(page);
  await page.getByLabel('Your question').fill('Order me a sandwich');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText(/I cannot answer that in this demo/)).toBeVisible();
});

test('signs in with PKCE and refuses the code a second time', async ({ page }) => {
  await open(page, '#/connect');
  const connect = view(page, 'connect');

  await connect.getByRole('button', { name: 'Register client' }).click();
  await connect.getByRole('button', { name: 'Start authorisation' }).click();
  await connect.getByRole('button', { name: 'Sign in and allow access' }).click();
  await connect.getByRole('button', { name: 'Exchange code for token' }).click();
  await expect(connect.getByRole('heading', { name: 'Connected' })).toBeVisible();
  await connect.getByRole('button', { name: 'Redeem the same code again' }).click();
  await expect(connect.getByRole('alert')).toContainText('invalid_grant');

  await connect.getByRole('button', { name: 'See the stored keys' }).click();
  await expect(view(page, 'state').getByRole('cell', { name: /^token:at_/ })).toHaveCount(2);
});

test('rails refuse, skip and name, and screenshot access is logged', async ({ page }) => {
  await open(page, '#/rails');
  const rails = view(page, 'rails');

  await rails.getByLabel('Give no paths').check();
  await rails.getByRole('button', { name: 'Fetch thumbnails' }).click();
  await expect(rails.getByText(/There is no fetch-all/).first()).toBeVisible();

  await rails.getByLabel(/Ask for all 14 paths/).check();
  await rails.getByRole('button', { name: 'Fetch thumbnails' }).click();
  await expect(rails.getByText('Returned 10, skipped 4.')).toBeVisible();
  await rails.getByRole('button', { name: 'Fetch full size' }).click();
  await expect(
    rails.getByRole('list', { name: 'Skipped paths' }).getByText(/3\.5 MB/).first()
  ).toBeVisible();

  await rails.getByRole('button', { name: 'List as team lead' }).click();
  await expect(rails.getByText(/Ines Duarte, web team lead sees/)).toContainText('4');
  await rails.getByLabel('Durable state store configured').uncheck();
  await expect(rails.getByText('Start-up aborted')).toBeVisible();

  await visit(page, 'Audit log');
  await view(page, 'audit').getByRole('button', { name: /^Screenshots/ }).click();
  await expect(view(page, 'audit').getByText('10 screenshot paths')).toBeVisible();
});

test('runs a tool by hand', async ({ page }) => {
  await open(page, '#/tools');
  const tools = view(page, 'tools');

  await tools.getByRole('button', { name: /claims_submit/ }).click();
  await tools.getByRole('button', { name: 'Run tool' }).click();
  await expect(tools.getByRole('region', { name: 'claims_submit result' })).toContainText(
    '"dryRun": true'
  );
});

test('the tour runs from the first step to Finish', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Take the tour' }).click();
  const tour = page.getByRole('dialog');

  for (let step = 1; step < 8; step += 1) {
    await expect(tour).toContainText(`${step} of 8`);
    await tour.getByRole('button', { name: 'Next' }).click();
  }
  await tour.getByRole('button', { name: 'Finish' }).click();
  await expect(tour).toBeHidden();
});

test('reset restores the sample data', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Which time claims are pending?' }).click();
  await expect(page.getByText('There are 3 pending time claims.')).toBeVisible();
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(page.getByText('Pick a question, or type your own.')).toBeVisible();
  await visit(page, 'Audit log');
  await expect(view(page, 'audit').getByText(/Nothing logged yet/)).toBeVisible();
});
