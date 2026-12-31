// Playground: @bcgov/srs-ui next to real Bootstrap 5.3, as in CATS and SITE.
// The stylesheets are injected as <style> elements so the load order can be switched.
import '@bcgov/bc-sans/css/BC_Sans.css';
import tokensCss from '@bcgov/design-tokens/css/variables.css?inline';
import bootstrapCss from 'bootstrap/dist/css/bootstrap.min.css?inline';
import srsUiCss from '../src/css/index.css?inline';
import '../src/index';
import './react-demo';

const sheets = {
  bootstrap: style('bootstrap', bootstrapCss),
  tokens: style('tokens', tokensCss),
  srsUi: style('srs-ui', srsUiCss),
};

function style(name: string, css: string) {
  const el = document.createElement('style');
  el.dataset.sheet = name;
  el.textContent = css;
  return el;
}

function applySheets() {
  const withBootstrap = (document.getElementById('opt-bootstrap') as HTMLInputElement).checked;
  const srsFirst = (document.getElementById('opt-order') as HTMLInputElement).checked;
  const withTokens = (document.getElementById('opt-tokens') as HTMLInputElement).checked;
  Object.values(sheets).forEach((s) => s.remove());
  const order = [
    withTokens && sheets.tokens,
    srsFirst && sheets.srsUi,
    withBootstrap && sheets.bootstrap,
    !srsFirst && sheets.srsUi,
  ].filter(Boolean) as HTMLStyleElement[];
  document.head.append(...order);
}

document.querySelectorAll<HTMLInputElement>('.controls input').forEach((input) =>
  input.addEventListener('change', () => {
    if (input.id === 'opt-theme') {
      document.getElementById('demo')!.classList.toggle('theme-override', input.checked);
    } else {
      applySheets();
    }
  }),
);
applySheets();

// Table sorting is app logic; this shows the expected aria-sort handling.
document
  .querySelectorAll<HTMLButtonElement>('th[aria-sort] button, th[data-sortable] button')
  .forEach((button) =>
    button.addEventListener('click', () => {
      const th = button.closest('th')!;
      const next = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
      th.closest('tr')!
        .querySelectorAll('th')
        .forEach((h) => h.removeAttribute('aria-sort'));
      th.setAttribute('aria-sort', next);
      const tbody = th.closest('table')!.tBodies[0];
      const col = th.cellIndex;
      const rows = Array.from(tbody.rows).sort((a, b) =>
        a.cells[col].textContent!.localeCompare(b.cells[col].textContent!, undefined, {
          numeric: true,
        }),
      );
      if (next === 'descending') rows.reverse();
      tbody.append(...rows);
    }),
  );

document.querySelector('srs-tabs')!.addEventListener('srs-tab-change', (e) => {
  document.getElementById('tab-log')!.textContent =
    `srs-tab-change: index ${(e as CustomEvent<{ index: number }>).detail.index}`;
});
