/**
 * document-validation.ts
 *
 * Shared validation rules for every private document upload path
 * (PrivateDocs multipart + presigned confirm, verification multipart +
 * presigned-key submit, and payment screenshots).
 *
 * One allowlist, one magic-byte sniffer — no per-service copies that can
 * drift. The WebP check matches the RIFF container *and* its WEBP subtype
 * tag at bytes 8–11, so WAV/AVI RIFF containers never pass as image/webp.
 */

import { BadRequestException } from '@nestjs/common';

export const ALLOWED_DOCUMENT_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB

/** Magic-byte sniff; returns the detected MIME or null for unknown content. */
export function sniffDocumentMime(buf: Buffer): string | null {
  if (buf.subarray(0, 4).equals(Buffer.from('%PDF'))) return 'application/pdf';
  if (buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return 'image/png';
  if (
    buf.subarray(0, 4).equals(Buffer.from('RIFF')) &&
    buf.subarray(8, 12).equals(Buffer.from('WEBP'))
  ) {
    return 'image/webp';
  }
  return null;
}

/** Reject buffers whose sniffed MIME is outside the shared allowlist. */
export function assertSniffedDocumentMime(buf: Buffer): string {
  const sniffed = sniffDocumentMime(buf);
  if (!sniffed || !ALLOWED_DOCUMENT_MIMES.has(sniffed)) {
    throw new BadRequestException(
      'File failed magic-byte validation. Permitted types: PDF, JPEG, PNG, WebP.',
    );
  }
  return sniffed;
}

/** Reject anything above the shared 10 MB ceiling. */
export function assertDocumentSizeWithinLimit(bytes: number): void {
  if (bytes > MAX_DOCUMENT_BYTES) {
    throw new BadRequestException('File exceeds the 10 MB limit.');
  }
}

/**
 * Require a private/ storage key's user segment to match the requester.
 * Verification document keys are private/{kindPrefix}/{userId}/{ts}-{name};
 * payment screenshot keys (private/payments/{paymentId}/…) are never valid
 * here because screenshots can only be attached through the payment flow
 * that already owns the payment.
 */
export function assertPrivateStorageKeyOwnedBy(storageKey: string, userId: string): void {
  const segments = storageKey.split('/');
  const kindPrefix = segments[1];
  const ownerSegment = segments[2];

  if (kindPrefix === 'payments') {
    throw new BadRequestException(
      'Payment screenshot storage keys cannot be confirmed as verification documents.',
    );
  }
  if (!ownerSegment || ownerSegment !== userId) {
    throw new BadRequestException('storageKey does not belong to the requesting user.');
  }
}
