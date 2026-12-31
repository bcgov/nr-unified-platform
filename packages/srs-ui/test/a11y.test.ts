import { axeViolations } from '../src/test-utils/axe';

// The documented markup for each component must pass axe as written.
const samples: Record<string, string> = {
  buttons: `
    <button type="button">Save</button>
    <button type="button" data-variant="secondary">Cancel</button>
    <button type="button" data-variant="tertiary">Show more</button>
    <button type="button" data-variant="danger">Delete site</button>
    <button type="button" data-size="small">Edit</button>
    <button type="button" disabled>Submit</button>
    <a href="/sites/new" data-variant="primary">New site</a>`,
  alerts: `
    <div role="status" data-variant="info">Draft saved.</div>
    <div role="status" data-variant="success">Site 182 updated.</div>
    <div role="status" data-variant="warning"><strong>Pending review.</strong> A registrar must approve.</div>
    <div role="alert" data-variant="danger"><strong>Could not save.</strong> Try again.</div>`,
  table: `
    <div data-scroll="x">
      <table data-variant="striped">
        <caption>Participants</caption>
        <thead><tr>
          <th scope="col" aria-sort="ascending"><button type="button">Name</button></th>
          <th scope="col">Role</th>
          <th scope="col" data-align="end">Site ID</th>
        </tr></thead>
        <tbody>
          <tr><td>Jane Doe</td><td>Owner</td><td data-align="end">182</td></tr>
          <tr><td>Acme Ltd.</td><td>Operator</td><td data-align="end">4021</td></tr>
        </tbody>
      </table>
    </div>`,
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe.each(Object.entries(samples))('%s markup', (_, html) => {
  it('has no axe violations', async () => {
    const root = document.createElement('main');
    root.className = 'srs-ui';
    root.innerHTML = html;
    document.body.append(root);
    expect(await axeViolations(root)).toEqual([]);
  });
});
