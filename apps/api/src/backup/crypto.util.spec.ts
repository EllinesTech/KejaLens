import { encryptBuffer, decryptBuffer, sha256Hex } from './crypto.util';

const HEX_KEY = 'a'.repeat(64); // 32 zero bytes in hex (all 'a')

describe('crypto.util', () => {
  describe('encryptBuffer / decryptBuffer', () => {
    it('round-trips a plaintext buffer', () => {
      const plaintext = Buffer.from('Hello, KejaLens backup!', 'utf8');
      const encrypted = encryptBuffer(plaintext, HEX_KEY);
      const decrypted = decryptBuffer(encrypted, HEX_KEY);
      expect(decrypted.equals(plaintext)).toBe(true);
    });

    it('produces different ciphertext on each call (random IV)', () => {
      const plaintext = Buffer.from('same plaintext');
      const enc1 = encryptBuffer(plaintext, HEX_KEY);
      const enc2 = encryptBuffer(plaintext, HEX_KEY);
      expect(enc1.equals(enc2)).toBe(false);
    });

    it('encrypted output starts with 12-byte IV', () => {
      const plaintext = Buffer.from('test');
      const encrypted = encryptBuffer(plaintext, HEX_KEY);
      // IV (12) + AuthTag (16) + ciphertext >= 1 byte
      expect(encrypted.byteLength).toBeGreaterThanOrEqual(29);
    });

    it('throws on tampered ciphertext', () => {
      const plaintext = Buffer.from('tamper test');
      const encrypted = encryptBuffer(plaintext, HEX_KEY);
      encrypted[encrypted.byteLength - 1] ^= 0xff; // flip last byte
      expect(() => decryptBuffer(encrypted, HEX_KEY)).toThrow();
    });
  });

  describe('sha256Hex', () => {
    it('returns a 64-char hex string', () => {
      const result = sha256Hex(Buffer.from('kejalens'));
      expect(result).toHaveLength(64);
      expect(result).toMatch(/^[0-9a-f]+$/);
    });

    it('produces consistent output for the same input', () => {
      const buf = Buffer.from('consistent');
      expect(sha256Hex(buf)).toBe(sha256Hex(buf));
    });

    it('produces different output for different inputs', () => {
      expect(sha256Hex(Buffer.from('a'))).not.toBe(sha256Hex(Buffer.from('b')));
    });
  });
});
