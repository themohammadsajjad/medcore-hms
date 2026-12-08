import { webcrypto } from 'node:crypto';
import { storeFile, downloadAttachment, printClinical } from '@/lib/clinical-files';
import type { Attachment } from '@/lib/clinical-demo';

const saved = new Map<string, Blob>();
const close = jest.fn();
const createObjectStore = jest.fn();
let mode: 'ok' | 'open' | 'write' | 'abort' | 'read' = 'ok';
type Handler = (() => void) | undefined;
const originals = new Map<string, PropertyDescriptor | undefined>();
function install(name: string, value: unknown) {
  originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}
const db = {
  close,
  createObjectStore,
  transaction: () => {
    const tx: {
      oncomplete?: Handler;
      onerror?: Handler;
      onabort?: Handler;
      objectStore: () => unknown;
    } = {
      objectStore: () => ({
        put: (blob: Blob, id: string) =>
          queueMicrotask(() => {
            if (mode === 'write') tx.onerror?.();
            else if (mode === 'abort') tx.onabort?.();
            else {
              saved.set(id, blob);
              tx.oncomplete?.();
            }
          }),
        get: (id: string) => {
          const req: { result?: Blob; onsuccess?: Handler; onerror?: Handler } = {
            result: saved.get(id),
          };
          queueMicrotask(() => {
            if (mode === 'read') req.onerror?.();
            else req.onsuccess?.();
          });
          return req;
        },
      }),
    };
    return tx;
  },
};
const open = jest.fn(() => {
  const req: {
    result: typeof db;
    onupgradeneeded?: Handler;
    onsuccess?: Handler;
    onerror?: Handler;
  } = { result: db };
  queueMicrotask(() => {
    if (mode === 'open') req.onerror?.();
    else {
      req.onupgradeneeded?.();
      req.onsuccess?.();
    }
  });
  return req;
});
const click = jest.fn();
const anchor = { href: '', download: '', click };
const children: { textContent: string }[] = [];
const popup = {
  opener: {},
  document: {
    title: '',
    createElement: () => ({ textContent: '' }),
    body: { append: (el: { textContent: string }) => children.push(el) },
  },
  print: jest.fn(),
};
const popupOpen = jest.fn<unknown, []>(() => popup);
const file = () =>
  new File(['%PDF-1.4\nFictional report'], 'demo.pdf', { type: 'application/pdf' });
const missing: Attachment = { id: 'missing', name: 'demo.pdf', type: 'application/pdf', size: 20 };
beforeAll(() => {
  install('crypto', webcrypto);
  install('indexedDB', { open });
  install('document', { createElement: () => anchor });
  install('window', { open: popupOpen });
});
afterAll(() => {
  for (const [name, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
});
beforeEach(() => {
  mode = 'ok';
  saved.clear();
  children.length = 0;
  popupOpen.mockImplementation(() => popup);
});
test('valid PDF is persisted with metadata and can be downloaded', async () => {
  const attachment = await storeFile(file(), 'report');
  expect(attachment).toMatchObject({ name: 'demo.pdf', type: 'application/pdf' });
  expect(saved.get(attachment.id)?.type).toBe('application/pdf');
  expect(createObjectStore).toHaveBeenCalledWith('files');
  await downloadAttachment(attachment);
  expect(anchor.download).toBe('demo.pdf');
  expect(click).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledTimes(2);
});
test('rejects disguised PDF and invalid attachment metadata', async () => {
  await expect(
    storeFile(new File(['not PDF'], 'fake.pdf', { type: 'application/pdf' }), 'report'),
  ).rejects.toThrow('File contents');
  await expect(
    storeFile(new File(['text'], 'fake.txt', { type: 'text/plain' }), 'report'),
  ).rejects.toThrow('Invalid file');
  expect(open).not.toHaveBeenCalled();
});
test('handles database opening failure', async () => {
  mode = 'open';
  await expect(storeFile(file(), 'report')).rejects.toThrow('storage unavailable');
});
test('handles write failure and closes the database', async () => {
  mode = 'write';
  await expect(storeFile(file(), 'report')).rejects.toThrow('could not be saved');
  expect(close).toHaveBeenCalledTimes(1);
});
test('handles aborted transaction and closes the database', async () => {
  mode = 'abort';
  await expect(storeFile(file(), 'report')).rejects.toThrow('storage aborted');
  expect(close).toHaveBeenCalledTimes(1);
});
test('missing attachments and read errors are reported', async () => {
  await expect(downloadAttachment(missing)).rejects.toThrow('unavailable in this browser');
  mode = 'read';
  await expect(downloadAttachment(missing)).rejects.toThrow('could not be loaded');
  expect(close).toHaveBeenCalledTimes(2);
});
test('printing uses text nodes, not injected markup', () => {
  printClinical('Demo report', ['<script>test</script>', 'Result']);
  expect(children.map((c) => c.textContent)).toEqual([
    'Demo report',
    '<script>test</script>',
    'Result',
  ]);
  expect(popup.print).toHaveBeenCalled();
  expect(popup.opener).toBeNull();
});
test('blocked print popup produces an actionable error', () => {
  popupOpen.mockReturnValue(null);
  expect(() => printClinical('Demo', [])).toThrow('Allow popups');
});
