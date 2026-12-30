import { test, expect } from '@playwright/test';
import { demoPath, getDemo, hostedDemos } from '../app/data/demos';
import { projects, projectPath } from '../app/data/projects';

for (const slug of hostedDemos) {
  test(`${slug} demo welcomes a visitor once and hides the site navbar`, async ({ page }) => {
    await page.goto(demoPath(slug));

    const welcome = page.getByRole('dialog', { name: /welcome to the/i });

    await expect(welcome).toBeVisible();
    await page.getByRole('button', { name: 'Explore on my own' }).click();
    await expect(welcome).toBeHidden();
    await expect(page.getByRole('link', { name: 'Tech Stack' })).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(welcome).toBeHidden();
  });

  test(`${slug} demo screens work with Back, and lead to the case study`, async ({ page }) => {
    await page.addInitScript(key => sessionStorage.setItem(key, 'seen'), `demo-welcome:${slug}`);
    await page.goto(demoPath(slug));

    const view = page.locator('[data-view]');
    const first = await view.getAttribute('data-view');
    const menu = page.getByRole('button', { name: /^Menu/ });

    // Below tablet width the navigation is a drawer.
    await expect(async () => {
      if (await menu.isVisible()) await menu.click();
      await page.locator('#demo-menu nav a').nth(1).click({ timeout: 2_000 });
      await expect(view).not.toHaveAttribute('data-view', first!, { timeout: 2_000 });
    }).toPass({ timeout: 20_000 });

    await page.goBack();
    await expect(view).toHaveAttribute('data-view', first!);

    await page.getByRole('link', { name: /^Case study/ }).click();
    await expect(page).toHaveURL(new RegExp(`${projectPath(slug)}$`));
  });
}

test('every case study offers its demo, when there is one', async ({ page }) => {
  for (const project of projects) {
    const demo = getDemo(project.slug);

    await page.goto(projectPath(project.slug));

    if (demo) {
      await expect(page.getByRole('link', { name: demo.label })).toHaveAttribute('href', demo.href);
    } else {
      await expect(page.getByRole('link', { name: /try the .*demo/i })).toHaveCount(0);
    }
  }
});
