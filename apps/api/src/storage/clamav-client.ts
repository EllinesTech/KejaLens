import * as net from 'net';
import { getEnv } from '../config/env';

export type ScanResult = 'CLEAN' | 'INFECTED' | 'FAILED';
/**
 * Streaming outcomes add SKIPPED_TOO_LARGE: the caller streamed more bytes
 * than the configured scan cap, so the object was never handed to ClamAV.
 * Rows flagged that way are excluded from every CLEAN-gated read path and
 * from the retry sweep — they stay unserved until an operator resolves them.
 */
export type StreamScanResult = ScanResult | 'SKIPPED_TOO_LARGE';

/** INSTREAM chunk cap: ClamAV refuses very large single chunks. */
const INSTREAM_CHUNK_BYTES = 64 * 1024;

function parseResponse(response: string): ScanResult {
  if (response.includes('FOUND')) return 'INFECTED';
  if (response.includes('OK')) return 'CLEAN';
  return 'FAILED';
}

/** Await actual socket flush so streaming applies natural backpressure. */
function writeChunk(socket: net.Socket, payload: Buffer): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    socket.write(payload, (err) => (err ? reject(err) : resolve()));
  });
}

/**
 * Scan a bounded buffer in a single INSTREAM session. Used for verification
 * and private-document uploads, whose objects are capped far below the
 * streaming scan size limit.
 */
export async function scanBuffer(buf: Buffer): Promise<ScanResult> {
  const env = getEnv();
  const host = env.CLAMAV_HOST;
  const port = 3310;

  return new Promise<ScanResult>((resolve) => {
    const socket = new net.Socket();
    let response = '';
    const timeout = setTimeout(() => {
      socket.destroy();
      resolve('FAILED');
    }, 30_000);

    socket.connect(port, host, () => {
      // INSTREAM protocol: prefix with chunk length (4-byte big-endian), terminate with 0-length chunk
      const instreamCmd = Buffer.from('zINSTREAM\0');
      const lengthBuf = Buffer.allocUnsafe(4);
      lengthBuf.writeUInt32BE(buf.length, 0);
      const terminator = Buffer.alloc(4, 0);
      socket.write(Buffer.concat([instreamCmd, lengthBuf, buf, terminator]));
    });

    socket.on('data', (data) => {
      response += data.toString();
    });

    socket.on('end', () => {
      clearTimeout(timeout);
      resolve(parseResponse(response));
    });

    socket.on('error', () => {
      clearTimeout(timeout);
      resolve('FAILED');
    });
  });
}

/**
 * Scan an object stream in chunked INSTREAM writes so arbitrarily large R2
 * objects are never buffered whole in memory. Bytes are counted as they are
 * streamed; once the caller-configured CLAMAV_MAX_SCAN_BYTES cap is exceeded
 * the session is aborted and SKIPPED_TOO_LARGE is returned without sending
 * the remainder to ClamAV.
 */
export async function scanStream(
  source: AsyncIterable<Buffer | Uint8Array>,
  maxScanBytes = getEnv().CLAMAV_MAX_SCAN_BYTES,
): Promise<StreamScanResult> {
  const env = getEnv();
  const host = env.CLAMAV_HOST;
  const port = 3310;

  return new Promise<StreamScanResult>((resolve) => {
    const socket = new net.Socket();
    let response = '';
    let settled = false;

    const finish = (result: StreamScanResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      socket.destroy();
      resolve(result);
    };

    // Streaming a multi-hundred-megabyte object legitimately takes longer
    // than a buffered scan; keep a generous cap rather than 30 s.
    const timeout = setTimeout(() => finish('FAILED'), 10 * 60_000);

    socket.connect(port, host, () => {
      (async () => {
        try {
          await writeChunk(socket, Buffer.from('zINSTREAM\0'));
          let scanned = 0;
          for await (const raw of source) {
            const chunk = Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
            scanned += chunk.length;
            if (scanned > maxScanBytes) {
              finish('SKIPPED_TOO_LARGE');
              return;
            }
            for (let offset = 0; offset < chunk.length; offset += INSTREAM_CHUNK_BYTES) {
              const piece = chunk.subarray(
                offset,
                Math.min(offset + INSTREAM_CHUNK_BYTES, chunk.length),
              );
              const lengthBuf = Buffer.allocUnsafe(4);
              lengthBuf.writeUInt32BE(piece.length, 0);
              await writeChunk(socket, Buffer.concat([lengthBuf, piece]));
            }
          }
          // Terminate the session with a zero-length chunk so ClamAV answers.
          await writeChunk(socket, Buffer.alloc(4, 0));
        } catch {
          finish('FAILED');
        }
      })();
    });

    socket.on('data', (data) => {
      response += data.toString();
    });

    socket.on('end', () => {
      finish(parseResponse(response));
    });

    socket.on('error', () => {
      finish('FAILED');
    });
  });
}
