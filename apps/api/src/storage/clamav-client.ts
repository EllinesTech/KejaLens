import * as net from 'net';
import { getEnv } from '../config/env';

export type ScanResult = 'CLEAN' | 'INFECTED' | 'FAILED';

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
      if (response.includes('OK')) {
        resolve('CLEAN');
      } else if (response.includes('FOUND')) {
        resolve('INFECTED');
      } else {
        resolve('FAILED');
      }
    });

    socket.on('error', () => {
      clearTimeout(timeout);
      resolve('FAILED');
    });
  });
}
