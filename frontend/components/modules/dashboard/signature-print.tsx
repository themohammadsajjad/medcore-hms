'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import type { Attachment } from '@/lib/clinical-demo';
import { readAttachmentBlob } from '@/lib/clinical-files';

export function SignaturePrint({
  signature,
  onPrint,
}: {
  signature?: Attachment;
  onPrint: (url?: string) => void;
}) {
  const [preview, setPreview] = useState<{ id: string; url?: string; error?: string } | null>(null);
  useEffect(() => {
    if (!signature) return;
    let active = true;
    let url: string | undefined;
    void readAttachmentBlob(signature)
      .then((blob) => {
        if (!active) return;
        if (!['image/png', 'image/svg+xml'].includes(blob.type))
          throw new Error('Invalid stored signature image.');
        url = URL.createObjectURL(blob);
        setPreview({ id: signature.id, url });
      })
      .catch(() => {
        if (active)
          setPreview({ id: signature.id, error: 'Signature unavailable in this browser.' });
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [signature]);
  const current = signature && preview?.id === signature.id ? preview : null;
  return (
    <div className="mt-3 space-y-2">
      {signature && (
        <div className="rounded-lg border p-3">
          <p className="text-xs font-medium">Fictional doctor signature preview</p>
          {current?.url ? (
            <Image
              unoptimized
              src={current.url}
              alt="Fictional doctor signature"
              width={220}
              height={100}
              className="mt-2 h-auto max-h-24 w-auto max-w-full object-contain"
            />
          ) : (
            <p role="status" className="mt-2 text-xs text-slate-600">
              {current?.error ?? 'Loading signature...'}
            </p>
          )}
        </div>
      )}
      <Button
        type="button"
        variant="outline"
        disabled={!!signature && !current?.url}
        onClick={() => onPrint(current?.url)}
      >
        Print / save prescription PDF
      </Button>
    </div>
  );
}
