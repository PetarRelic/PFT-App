import { saveFile } from './saveFile';

describe('saveFile', () => {
  it('PRIV-01b: the browser saves the file under its name and the temporary address is released', () => {
    const createObjectURL = vi.fn(() => 'blob:export');
    const revokeObjectURL = vi.fn();
    const clicked: { download: string; href: string }[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push({ download: this.download, href: this.href });
    });

    saveFile({ fileName: 'pft-export-2026-12-01.json', content: new Blob(['{}']) }, { createObjectURL, revokeObjectURL });

    expect(clicked).toEqual([{ download: 'pft-export-2026-12-01.json', href: 'blob:export' }]);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:export');
    expect(document.querySelector('a[download]')).toBeNull();
    click.mockRestore();
  });
});
