import type {
  Request,
  Response,
  RequestHandler
} from 'express';

let queue: Promise<void> = Promise.resolve();
let failed = false;
let pending = 0;
const MAX_PENDING = 256;

type Handler = (
  req: Request,
  res: Response
) => Promise<unknown>;

export function serialized(
  handler: Handler
): RequestHandler {
  return (req, res) => {
    if (pending >= MAX_PENDING) {
      res.setHeader('Retry-After', '2');
      res.status(503).json({
        error: 'Server busy. Please retry shortly.'
      });
      return;
    }

    pending += 1;

    const execute = async () => {
      if (res.destroyed) return;
      if (failed) {
        res.status(503).json({
          error: 'Storage unavailable. Please retry later.'
        });
        return;
      }

      try {
        await handler(req, res);
      } catch {
        failed = true;

        console.error(
          '[BLACKSITE] Request failed; restarting for safe recovery'
        );

        if (!res.headersSent) {
          res.status(503).json({
            error: 'Operation interrupted. Please reconnect.'
          });
        }

        setTimeout(() => process.exit(1), 1000);
      }
    };

    queue = queue
      .then(execute, execute)
      .finally(() => {
        pending -= 1;
      });
  };
}
