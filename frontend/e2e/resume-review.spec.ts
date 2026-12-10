import { expect, test } from '@playwright/test';
import { startFixtureSuite } from './fixture';

test.beforeAll(async ({ request }) => { await startFixtureSuite(request); });

test('resume bullet uses the user’s words and becomes the preferred evidence', async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await context.route('**/api/**', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.goto('/login');
  await page.getByLabel('Email address').fill('ui-student@example.test');
  await page.getByLabel('Password', { exact: true }).fill('Fictional browser test passphrase!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('link', { name: 'Resume Review', exact: true }).click();
  await page.getByLabel('What do you want to do?').selectOption('tailor');
  const resume = page.getByLabel('Resume text', { exact: true });
  await resume.fill('Skills: SQL');
  await page.getByLabel('Job description', { exact: true }).fill('Required skills:\n- SQL\n\nNice to have:\n- Docker\n\nResponsibilities:\n- Use Git.');
  await page.getByRole('button', { name: 'Suggest skill phrases' }).click();
  await expect(page.getByLabel('SQL priority')).toHaveValue('required');
  await expect(page.getByLabel('Docker priority')).toHaveValue('preferred');
  await expect(page.getByLabel('Git priority')).toHaveValue('unspecified');
  await page.getByLabel('Git priority').selectOption('required');
  await page.getByRole('button', { name: 'Review resume' }).click();
  const findings = page.getByRole('region', { name: 'Review findings' });
  await expect(findings.getByText('Mention found')).toBeVisible();
  const sql = findings.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'SQL', exact: true }) });
  const docker = findings.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Docker', exact: true }) });
  const git = findings.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Git', exact: true }) });
  await expect(sql.getByText('Job priority · Required')).toBeVisible();
  await expect(docker.getByText('Job priority · Nice to have')).toBeVisible();
  await expect(git.getByText('Job priority · Required')).toBeVisible();
  await sql.getByRole('button', { name: 'Draft a resume bullet' }).click();
  await page.getByLabel('Describe how you used SQL').fill('Built a SQL report for a fictional project.');
  await findings.getByRole('button', { name: 'Add bullet to resume text' }).click();
  await expect(resume).toHaveValue('Skills: SQL\n• Built a SQL report for a fictional project.');
  await expect(findings.getByText('Found in an action line')).toBeVisible();
  await expect(findings.locator('blockquote')).toHaveText('• Built a SQL report for a fictional project.');
  await expect(git.getByText('Job priority · Required')).toBeVisible();
});
