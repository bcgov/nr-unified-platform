// React part of the playground: the Radix-style components from @bcgov/srs-ui/react, and BC
// Design System components inside and outside a .srs-ui region (ADR 0006, "Combining with BC DS").
import { Button as BcButton, DatePicker, InlineAlert } from '@bcgov/design-system-react-components';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Alert, Button, Tabs } from '../src/react';

function SrsReactDemo() {
  const [tab, setTab] = useState('summary');
  return (
    <>
      <h2 id="h-react">React components (Radix style)</h2>
      <p>
        <code>@bcgov/srs-ui/react</code>: compound parts, <code>asChild</code>, controlled state.
        Same markup and CSS as above.
      </p>
      <div className="demo-row">
        <Button>Save</Button>
        <Button variant="secondary">Cancel</Button>
        <Button variant="danger" size="small">
          Delete
        </Button>
        <Button asChild variant="secondary">
          <a href="#sites/new">New site (asChild link)</a>
        </Button>
      </div>
      <Alert variant="success">Saved through the React Alert.</Alert>
      <Tabs.Root value={tab} onValueChange={setTab} activationMode="manual">
        <Tabs.List aria-label="Site details (React)">
          <Tabs.Trigger value="summary">Summary</Tabs.Trigger>
          <Tabs.Trigger value="participants">Participants</Tabs.Trigger>
          <Tabs.Trigger value="documents" disabled>
            Documents
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="summary">
          <p>
            Controlled by the parent: current tab is "{tab}". Manual activation: arrows move, Enter
            selects.
          </p>
        </Tabs.Content>
        <Tabs.Content value="participants">
          <p>Participants panel.</p>
        </Tabs.Content>
      </Tabs.Root>
    </>
  );
}

function BcdsDemo({ where }: { where: string }) {
  return (
    <div className="demo-row" data-bcds-demo={where}>
      <BcButton variant="primary">BC DS primary</BcButton>
      <BcButton variant="secondary">BC DS secondary</BcButton>
      <BcButton variant="tertiary">BC DS tertiary</BcButton>
      <BcButton variant="primary" danger>
        BC DS danger
      </BcButton>
      <DatePicker label={`Date (${where})`} />
      <InlineAlert
        variant="warning"
        title="BC DS InlineAlert"
        description="Same variant names as ours."
      />
    </div>
  );
}

createRoot(document.getElementById('react-demo')!).render(
  <>
    <SrsReactDemo />
    <h2 id="h-bcds">BC Design System inside .srs-ui</h2>
    <p>
      Every srs-ui selector skips <code>bcds-*</code> elements and their children, so these should
      look exactly like the ones outside the region below.
    </p>
    <BcdsDemo where="inside" />
  </>,
);

createRoot(document.getElementById('bcds-outside')!).render(<BcdsDemo where="outside" />);
