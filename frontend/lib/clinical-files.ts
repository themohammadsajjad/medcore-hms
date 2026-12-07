import { validateAttachment, type Attachment } from '@/lib/clinical-demo';
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('medcore-fictional-attachments', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('files');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new Error('Local attachment storage unavailable.'));
  });
}
export async function storeFile(
  file: File,
  kind: 'document' | 'report' | 'signature',
): Promise<Attachment> {
  validateAttachment(file, kind);
  const id = crypto.randomUUID();
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('files', 'readwrite');
      tx.objectStore('files').put(file, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error('Attachment could not be saved.'));
      tx.onabort = () => reject(new Error('Attachment storage aborted.'));
    });
  } finally {
    db.close();
  }
  return { id, name: file.name, type: file.type, size: file.size };
}
export async function downloadAttachment(file: Attachment) {
  const db = await database();
  try {
    const blob = await new Promise<Blob>((resolve, reject) => {
      const req = db.transaction('files').objectStore('files').get(file.id);
      req.onsuccess = () =>
        req.result instanceof Blob
          ? resolve(req.result)
          : reject(new Error('Attachment is unavailable in this browser.'));
      req.onerror = () => reject(new Error('Attachment could not be loaded.'));
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } finally {
    db.close();
  }
}
// Use text nodes rather than injecting clinical notes as HTML.
export function printClinical(title: string, lines: string[]) {
  const win = window.open('', '_blank', 'width=850,height=900');
  if (!win) throw new Error('Allow popups to print or save a PDF.');
  win.opener = null;
  win.document.title = title;
  const h = win.document.createElement('h1');
  h.textContent = title;
  win.document.body.append(h);
  for (const line of lines) {
    const p = win.document.createElement('p');
    p.textContent = line;
    win.document.body.append(p);
  }
  win.print();
}
