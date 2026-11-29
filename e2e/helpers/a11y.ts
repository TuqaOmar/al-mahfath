import { type Page, type TestInfo, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// WCAG 2.2 AA is cumulative: keep the 2.0 and 2.1 tags alongside wcag22aa.
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

export interface A11yOptions {
  expectedURL: string | RegExp;
  /** Assert the screen/state you mean to scan is really on screen (a blank or error page can pass axe). */
  ready: () => Promise<void>;
  exclude?: string[];
  disableRules?: string[];
}

export async function scanAccessibility(page: Page, testInfo: TestInfo, options: A11yOptions) {
  await expect(page).toHaveURL(options.expectedURL);
  await options.ready();

  let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  for (const sel of options.exclude ?? []) builder = builder.exclude(sel);
  if (options.disableRules?.length) builder = builder.disableRules(options.disableRules);

  const results = await builder.analyze();
  await testInfo.attach('a11y-results', { body: JSON.stringify(results, null, 2), contentType: 'application/json' });

  expect(results.passes.length + results.violations.length + results.incomplete.length, 'axe evaluated no rules')
    .toBeGreaterThan(0);

  return results.violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    elements: v.nodes.map((n) => n.target.join(' ')).slice(0, 5),
  }));
}

export async function checkAccessibility(page: Page, testInfo: TestInfo, options: A11yOptions) {
  const violations = await scanAccessibility(page, testInfo, options);
  expect(violations, `${violations.length} a11y violations:\n${JSON.stringify(violations, null, 2)}`).toHaveLength(0);
}
