import axe from 'axe-core';

/** Runs axe-core on a container and returns the violations (empty array = pass). */
export async function axeViolations(container: Element) {
  const results = await axe.run(container, {
    // jsdom has no layout engine, so colour contrast can't be computed here.
    rules: { 'color-contrast': { enabled: false } },
  });
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`);
}
