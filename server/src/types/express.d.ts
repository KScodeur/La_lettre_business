import type { AuthPayload } from "../middleware/auth.js";
import type { Logger } from "pino";

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
      id: string;
      log: Logger;
      csrfToken: () => string;
    }
  }
}

export {};
