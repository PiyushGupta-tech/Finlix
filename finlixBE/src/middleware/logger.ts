import morgan from 'morgan';
import { Request, Response } from 'express';

// Custom token for request ID
morgan.token('id', (req: Request) => {
  const requestId = req.headers['x-request-id'];
  return Array.isArray(requestId) ? requestId[0] : requestId || 'unknown';
});

// Custom format for development
const devFormat = ':method :url :status :response-time ms - :res[content-length] - :id';

// Custom format for production
const prodFormat = ':remote-addr - :remote-user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" - :id';

export const logger = morgan(process.env.NODE_ENV === 'production' ? prodFormat : devFormat);
