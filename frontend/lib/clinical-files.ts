import DOMPurify from 'dompurify';
import { hasFileHeader } from '@/lib/file-content';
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
  let stored: Blob = file;
  if (file.type === 'image/svg+xml') {
    const original = await file.text();
    const sanitized = DOMPurify.sanitize(original, {
      USE_PROFILES: { svg: true, svgFilters: false },
      FORBID_TAGS: ['script', 'foreignObject', 'image', 'use', 'a', 'style'],
      FORBID_ATTR: ['href', 'xlink:href', 'style'],
    });
    const parsed = new DOMParser().parseFromString(sanitized, 'image/svg+xml');
    if (parsed.documentElement.localName !== 'svg' || parsed.querySelector('parsererror')) {
      throw new Error('Invalid SVG signature.');
    }
    stored = new Blob([sanitized], { type: file.type });
  } else if (!hasFileHeader(file.type, new Uint8Array(await file.slice(0, 16).arrayBuffer()))) {
    throw new Error('File contents do not match the declared type.');
  }
  const id = crypto.randomUUID();
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('files', 'readwrite');
      tx.objectStore('files').put(stored, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error('Attachment could not be saved.'));
      tx.onabort = () => reject(new Error('Attachment storage aborted.'));
    });
  } finally {
    db.close();
  }
  return { id, name: file.name, type: file.type, size: file.size };
}
export async function readAttachmentBlob(file: Attachment): Promise<Blob> {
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
    return blob;
  } finally {
    db.close();
  }
}
export async function downloadAttachment(file: Attachment) {
  const blob = await readAttachmentBlob(file);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// Use text nodes rather than injecting clinical notes as HTML.
export function printClinical(title: string, lines: string[], signatureUrl?: string) {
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
  if (!signatureUrl) {
    win.print();
    return;
  }
  // Wait for the stored signature image before opening the print dialog.
  const caption = win.document.createElement('p');
  caption.textContent = 'Fictional doctor signature image — not a cryptographic signature.';
  const signature = win.document.createElement('img');
  signature.alt = 'Fictional doctor signature';
  signature.style.maxWidth = '220px';
  signature.style.maxHeight = '100px';
  signature.onload = () => win.print();
  signature.onerror = () => {
    caption.textContent = 'Signature image could not be loaded. Close this preview and try again.';
  };
  win.document.body.append(caption, signature);
  signature.src = signatureUrl;
}
