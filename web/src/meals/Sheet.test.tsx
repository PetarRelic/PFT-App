import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { renderWithI18n } from '../test/renderWithI18n';
import { Sheet } from './Sheet';

function Opener() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      {open && (
        <Sheet title="Dinner" onClose={() => setOpen(false)}>
          <button type="button">First action</button>
          <button type="button">Last action</button>
        </Sheet>
      )}
    </>
  );
}

async function openSheet() {
  await renderWithI18n(<Opener />);
  await userEvent.click(screen.getByRole('button', { name: 'Open' }));
  return screen.getByRole('dialog', { name: 'Dinner' });
}

describe('Sheet', () => {
  it('A11Y-4: opening moves focus into the sheet', async () => {
    const dialog = await openSheet();

    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  it('A11Y-4: Escape closes it and focus returns to the button that opened it', async () => {
    await openSheet();

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
  });

  it('A11Y-4: Tab stays inside the sheet', async () => {
    const dialog = await openSheet();
    screen.getByRole('button', { name: 'Last action' }).focus();

    await userEvent.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();

    await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Last action' })).toHaveFocus();
  });

  it('A11Y-4: Close returns focus too', async () => {
    await openSheet();

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
  });

  it('UI-7: the sheet is placed over the whole page, so no bar of the screen below shows above it', async () => {
    const { container } = await renderWithI18n(<Opener />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));

    expect(container).not.toContainElement(screen.getByRole('dialog', { name: 'Dinner' }));
  });

  it('UI-7: a tap beside the sheet leaves it open', async () => {
    await openSheet();

    await userEvent.click(screen.getByTestId('sheet-backdrop'));

    expect(screen.getByRole('dialog', { name: 'Dinner' })).toBeInTheDocument();
  });
});

describe('Popup', () => {
  function PopupOpener() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
        {open && (
          <Sheet title="How to" layout="popup" onClose={() => setOpen(false)}>
            <p>Steps</p>
          </Sheet>
        )}
      </>
    );
  }

  it('HOW-2: a tap beside the popup closes it and focus returns to the button that opened it', async () => {
    await renderWithI18n(<PopupOpener />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));

    await userEvent.click(screen.getByTestId('sheet-backdrop'));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
  });

  it('HOW-2: a tap inside the popup leaves it open', async () => {
    await renderWithI18n(<PopupOpener />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));

    await userEvent.click(screen.getByText('Steps'));

    expect(screen.getByRole('dialog', { name: 'How to' })).toBeInTheDocument();
  });
});
