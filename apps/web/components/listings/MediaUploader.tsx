'use client';

import React, { useCallback, useRef, useState } from 'react';
import { getEnv } from '../../lib/env';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Props {
  listingId: string;
  onUploaded?: (media: { storageKey: string; previewUrl: string }) => void;
}

type UploadStatus = 'idle' | 'uploading' | 'done' | 'error';

interface FileEntry {
  id: string;
  file: File;
  status: UploadStatus;
  progress: number; // 0–100
  previewUrl: string | null;
  error: string | null;
  storageKey: string | null;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4'];

function uniqueId(): string {
  return Math.random().toString(36).slice(2);
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function MediaUploader({ listingId, onUploaded }: Props) {
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const updateEntry = useCallback(
    (id: string, patch: Partial<Omit<FileEntry, 'id' | 'file'>>) => {
      setEntries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      );
    },
    [],
  );

  const uploadFile = useCallback(
    async (entry: FileEntry) => {
      const { file, id } = entry;
      const apiBase = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');

      try {
        // 1. Get presigned URL
        const presignRes = await fetch(`${apiBase}/api/v1/listings/media/presign`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            listingId,
            filename: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
          }),
        });

        if (!presignRes.ok) {
          const data = (await presignRes.json().catch(() => ({}))) as { message?: string };
          throw new Error(
            typeof data.message === 'string' ? data.message : 'Failed to get upload URL',
          );
        }

        const { presignedUrl, storageKey } = (await presignRes.json()) as {
          presignedUrl: string;
          storageKey: string;
        };

        // 2. PUT file bytes directly to R2 with XHR for progress
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.upload.addEventListener('progress', (evt) => {
            if (evt.lengthComputable) {
              const pct = Math.round((evt.loaded / evt.total) * 100);
              updateEntry(id, { progress: pct });
            }
          });
          xhr.addEventListener('load', () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve();
            } else {
              reject(new Error(`Storage upload failed (HTTP ${xhr.status})`));
            }
          });
          xhr.addEventListener('error', () => reject(new Error('Network error during upload')));
          xhr.open('PUT', presignedUrl);
          xhr.setRequestHeader('Content-Type', file.type);
          xhr.send(file);
        });

        // 3. Confirm upload
        const confirmRes = await fetch(`${apiBase}/api/v1/listings/media/confirm`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            listingId,
            storageKey,
            mimeType: file.type,
            sizeBytes: file.size,
          }),
        });

        if (!confirmRes.ok) {
          const data = (await confirmRes.json().catch(() => ({}))) as { message?: string };
          throw new Error(
            typeof data.message === 'string' ? data.message : 'Failed to confirm upload',
          );
        }

        // 4. Preview URL for images
        const previewUrl =
          file.type !== 'video/mp4' ? URL.createObjectURL(file) : null;

        updateEntry(id, { status: 'done', progress: 100, storageKey, previewUrl });
        onUploaded?.({ storageKey, previewUrl: previewUrl ?? '' });
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Upload failed. Please try again.';
        updateEntry(id, { status: 'error', error: msg });
      }
    },
    [listingId, onUploaded, updateEntry],
  );

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files) return;
      const newEntries: FileEntry[] = [];
      for (const file of Array.from(files)) {
        if (!ACCEPTED_TYPES.includes(file.type)) continue;
        const entry: FileEntry = {
          id: uniqueId(),
          file,
          status: 'uploading',
          progress: 0,
          previewUrl: null,
          error: null,
          storageKey: null,
        };
        newEntries.push(entry);
      }
      if (newEntries.length === 0) return;
      setEntries((prev) => [...prev, ...newEntries]);
      for (const entry of newEntries) {
        void uploadFile(entry);
      }
    },
    [uploadFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragging(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles],
  );

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => setDragging(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    // Reset so the same file can be re-added after removal
    e.target.value = '';
  };

  const removeEntry = (id: string) => {
    setEntries((prev) => {
      const entry = prev.find((e) => e.id === id);
      if (entry?.previewUrl) URL.revokeObjectURL(entry.previewUrl);
      return prev.filter((e) => e.id !== id);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Drop zone */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload photos or videos"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        className={[
          'flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 cursor-pointer',
          'text-sm text-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary',
          dragging
            ? 'border-primary bg-primary/5'
            : 'border-surface hover:border-primary hover:bg-primary/5',
        ].join(' ')}
      >
        {/* Upload icon */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-8 w-8 text-muted"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
          />
        </svg>
        <p className="font-medium text-ink">
          {dragging ? 'Drop files here' : 'Drag & drop or click to upload'}
        </p>
        <p className="text-xs">JPEG, PNG, WebP up to 15 MB · MP4 up to 500 MB</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_TYPES.join(',')}
        className="sr-only"
        onChange={handleInputChange}
      />

      {/* File list */}
      {entries.length > 0 && (
        <ul className="flex flex-col gap-3">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center gap-3 rounded-lg border border-surface bg-white px-3 py-2.5"
            >
              {/* Thumbnail / placeholder */}
              <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-md bg-surface/50">
                {entry.previewUrl ? (
                  <img
                    src={entry.previewUrl}
                    alt={entry.file.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    {entry.file.type === 'video/mp4' ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-6 w-6 text-muted"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9A2.25 2.25 0 0013.5 5.25h-9A2.25 2.25 0 002.25 7.5v9A2.25 2.25 0 004.5 18.75z"
                        />
                      </svg>
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-6 w-6 text-muted"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5M3 3h18M3 7.5h18"
                        />
                      </svg>
                    )}
                  </div>
                )}
              </div>

              {/* Info + progress */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{entry.file.name}</p>
                <p className="text-xs text-muted">
                  {(entry.file.size / (1024 * 1024)).toFixed(1)} MB
                </p>

                {entry.status === 'uploading' && (
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-200"
                      style={{ width: `${entry.progress}%` }}
                    />
                  </div>
                )}

                {entry.status === 'done' && (
                  <p className="mt-0.5 text-xs text-green-600 font-medium">Uploaded</p>
                )}

                {entry.status === 'error' && entry.error && (
                  <p className="mt-0.5 text-xs text-error">{entry.error}</p>
                )}
              </div>

              {/* Remove button */}
              {entry.status !== 'uploading' && (
                <button
                  type="button"
                  onClick={() => removeEntry(entry.id)}
                  aria-label={`Remove ${entry.file.name}`}
                  className="flex-shrink-0 rounded-md p-1 text-muted hover:text-error focus:outline-none focus:ring-2 focus:ring-error"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
