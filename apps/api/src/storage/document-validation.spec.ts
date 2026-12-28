/**
 * Shared private-document validation rules — the single allowlist and
 * magic-byte sniffer every upload path (PrivateDocs multipart + confirm,
 * verification multipart + presigned-key submit, payment screenshots) uses.
 */

import { BadRequestException } from '@nestjs/common';
import {
  ALLOWED_DOCUMENT_MIMES,
  MAX_DOCUMENT_BYTES,
  assertDocumentSizeWithinLimit,
  assertPrivateStorageKeyOwnedBy,
  assertSniffedDocumentMime,
  sniffDocumentMime,
} from './document-validation';

const PDF_BUFFER = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(32, 1)]);
const JPEG_BUFFER = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(32, 2)]);
const PNG_BUFFER = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(32, 3)]);

function riffContainer(subtype: string): Buffer {
  return Buffer.concat([
    Buffer.from('RIFF'),
    Buffer.alloc(4),
    Buffer.from(subtype),
    Buffer.alloc(24, 4),
  ]);
}

describe('document-validation allowlist', () => {
  it('allows exactly PDF, JPEG, PNG and WebP', () => {
    expect([...ALLOWED_DOCUMENT_MIMES].sort()).toEqual([
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
    ]);
    expect(MAX_DOCUMENT_BYTES).toBe(10 * 1024 * 1024);
  });
});

describe('document-validation sniffDocumentMime', () => {
  it.each([
    ['pdf', PDF_BUFFER, 'application/pdf'],
    ['jpeg', JPEG_BUFFER, 'image/jpeg'],
    ['png', PNG_BUFFER, 'image/png'],
    ['webp', riffContainer('WEBP'), 'image/webp'],
  ])('sniffs a valid %s buffer', (_label, buffer, mime) => {
    expect(sniffDocumentMime(buffer as Buffer)).toBe(mime);
  });

  it.each([
    ['WAV audio', riffContainer('WAVE')],
    ['AVI video', riffContainer('AVI ')],
    ['unknown', Buffer.from('not-a-document-at-all')],
    ['empty', Buffer.alloc(0)],
  ])('rejects a %s RIFF or unknown buffer as outside the allowlist', (_label, buffer) => {
    expect(sniffDocumentMime(buffer as Buffer)).toBeNull();
    expect(() => assertSniffedDocumentMime(buffer as Buffer)).toThrow(BadRequestException);
  });
});

describe('document-validation assertDocumentSizeWithinLimit', () => {
  it('accepts the ceiling and rejects one byte above it', () => {
    expect(() => assertDocumentSizeWithinLimit(MAX_DOCUMENT_BYTES)).not.toThrow();
    expect(() => assertDocumentSizeWithinLimit(MAX_DOCUMENT_BYTES + 1)).toThrow(
      BadRequestException,
    );
  });
});

describe('document-validation assertPrivateStorageKeyOwnedBy', () => {
  it('accepts a key whose user segment matches the requester', () => {
    expect(() =>
      assertPrivateStorageKeyOwnedBy('private/identity/user-1/1-id.pdf', 'user-1'),
    ).not.toThrow();
    expect(() =>
      assertPrivateStorageKeyOwnedBy('private/ownership/user-1/2-deed.pdf', 'user-1'),
    ).not.toThrow();
  });

  it('rejects a key owned by another user', () => {
    expect(() =>
      assertPrivateStorageKeyOwnedBy('private/identity/user-2/1-id.pdf', 'user-1'),
    ).toThrow(BadRequestException);
  });

  it('rejects malformed and payment screenshot keys', () => {
    expect(() => assertPrivateStorageKeyOwnedBy('private/identity', 'user-1')).toThrow(
      BadRequestException,
    );
    expect(() =>
      assertPrivateStorageKeyOwnedBy('private/payments/pay-1/1-screenshot', 'user-1'),
    ).toThrow(BadRequestException);
  });
});
