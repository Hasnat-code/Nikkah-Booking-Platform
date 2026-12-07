import { Request } from 'express';

export function captureRawBody(
  req: Request,
  _res: unknown,
  buf: Buffer
): void {
  if (buf && buf.length > 0) {
    req.rawBody = buf;
  }
}
