import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const screens = [
  ['assistant', 'Assistant'],
  ['day', 'My day'],
  ['clients', 'Clients'],
  ['plans', 'Plans'],
  ['sending', 'Sending'],
  ['practice', 'Sales practice'],
  ['team', 'Team report'],
  ['safety', 'Safety'],
] as const;

const open = async (page: Page) => {
  await page.goto('/demo/insurance-voice-assistant');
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
    .getByRole('navigation', { name: 'Voice Assistant' })
    .locator(`a[href="#/${view}"]`)
    .click();
};

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });

const messages = (page: Page) => page.getByRole('log', { name: 'Messages' });

const type = async (page: Page, text: string) => {
  const input = page.getByRole('textbox', { name: 'Type here' });
  await input.fill(text);
  await input.press('Enter');
  await expect(input).toHaveValue('');
  await expect(messages(page).getByText('Understanding')).toHaveCount(0);
};

const speak = async (page: Page, expected: RegExp) => {
  await page.getByRole('button', { name: 'Tap to speak (simulated voice)' }).click();
  await expect(page.getByText('Listening (simulated voice)')).toBeVisible();
  await expect(messages(page).getByText(expected).last()).toBeVisible({ timeout: 15_000 });
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem('demo-welcome:insurance-voice-assistant', 'seen')
  );
});

test('every screen opens from the navigation', async ({ page }) => {
  await open(page);

  for (const [view, title] of [...screens].reverse()) {
    await nav(page, view);
    await expect(heading(page, title)).toBeVisible();
  }
});

test('the spoken story reaches every screen', async ({ page }) => {
  await open(page);
  await speak(page, /Saved Hira as a new client/);
  await speak(page, /look at Meadow Term Shield/);
  await speak(page, /remind you to call Hira tomorrow at 5:00 pm/);
  await speak(page, /Nothing is sent until you say yes/);

  const yes = page.getByRole('button', { name: 'Yes, send it' });
  await expect(yes).toBeDisabled();
  await page.getByRole('checkbox', { name: /Hira agreed to receive it/ }).check();
  await yes.click();
  await expect(
    messages(page).getByText(/Sent the Meadow Term Shield brochure to Hira/)
  ).toBeVisible();

  await nav(page, 'day');
  await expect(page.getByRole('checkbox', { name: /Call Hira/ })).toBeVisible();
  await nav(page, 'clients');
  await page.getByRole('button', { name: /Hira Life cover/ }).click();
  await expect(page.getByText('Consent recorded')).toBeVisible();
  await expect(page.getByText('Meadow Term Shield brochure')).toBeVisible();
  await nav(page, 'sending');
  await expect(page.locator('[data-send="Hira"]')).toContainText('Sent (simulated)');
  await nav(page, 'team');
  const agents = page.getByRole('region', { name: 'Agents' });
  await expect(agents.getByRole('row', { name: /Anita Rao/ }).getByRole('cell').nth(1)).toHaveText(
    '5'
  );
});

test('Hindi and Hinglish are answered in kind, and rules refuse', async ({ page }) => {
  await open(page);
  await type(page, 'आज मैं नई क्लाइंट हीरा से मिली, उम्र 27, जीवन बीमा चाहिए');
  await expect(messages(page).getByText(/नए क्लाइंट के रूप में सहेज लिया/)).toHaveAttribute(
    'lang',
    'hi'
  );
  await type(page, 'Usko kal shaam 5 baje call karna hai');
  await expect(messages(page).getByText(/call karne ki yaad dilaunga/)).toBeVisible();

  await type(page, 'Remind me to call Meera today at 9 am');
  await expect(messages(page).getByText(/already passed/)).toBeVisible();
  await type(page, 'Send Devraj the brochure');
  await expect(messages(page).getByText(/Devraj is not your client/)).toBeVisible();
  await type(page, 'Book me a flight');
  await expect(messages(page).getByText(/I did not understand/)).toBeVisible();

  await page.getByRole('group', { name: 'Assistant language' }).getByRole('button', { name: 'हिन्दी' }).click();
  await expect(page.getByRole('textbox', { name: 'यहाँ लिखें' })).toBeVisible();

  await nav(page, 'safety');
  await page.getByRole('button', { name: 'Promise a return' }).click();
  await page.getByRole('button', { name: /^Refused/ }).click();
  await expect(page.getByText('A promised return or pressure was asked for.')).toBeVisible();
});

test('plans, timed sends and sales practice work', async ({ page }) => {
  await open(page);
  await nav(page, 'plans');
  await page.getByRole('button', { name: /^Meadow Young Scholar/ }).click();
  await page.getByLabel('Brochure for').selectOption({ label: 'Meera Joshi' });
  await page.getByRole('button', { name: 'Prepare to send' }).click();
  await expect(page.getByRole('button', { name: 'Yes, send it' })).toBeEnabled();

  await nav(page, 'sending');
  await page.getByRole('button', { name: 'Move the send to Rohan Das' }).click();
  const dialog = page.getByRole('dialog', { name: 'Move to another time' });
  await dialog.getByLabel('Time', { exact: true }).fill('15:30');
  await dialog.getByRole('button', { name: 'Move send' }).click();
  await expect(page.locator('[data-send="Rohan Das"]')).toContainText('3:30 pm');
  await page.getByRole('button', { name: 'Cancel the send to Rohan Das' }).click();
  await expect(page.locator('[data-send="Rohan Das"]')).toContainText('Cancelled');

  await nav(page, 'practice');
  await page.getByRole('button', { name: 'Start talk: Too expensive' }).click();
  await page.getByLabel('Your answer').fill('Buy today only, hurry.');
  await page.getByRole('button', { name: 'Reply' }).click();
  await expect(page.getByText(/Please do not rush me/)).toBeVisible();
  await page.getByRole('button', { name: 'Finish and get feedback' }).click();
  await expect(page.getByText(/Some words pushed the client/)).toBeVisible();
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
  await type(page, 'Add Kavya as a client');
  await nav(page, 'clients');
  await expect(page.getByRole('button', { name: /Kavya/ })).toBeVisible();

  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(heading(page, 'Assistant')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Namaste, Anita' })).toBeVisible();
  await nav(page, 'clients');
  await expect(page.getByRole('button', { name: /Kavya/ })).toHaveCount(0);
});
