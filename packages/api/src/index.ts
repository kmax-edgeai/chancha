import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import { ZodError } from 'zod';
import { config } from './config';
import { HttpError } from './lib/http';
import { chanchasRouter } from './routes/chanchas';
import { participantsRouter } from './routes/participants';
import { aportesRouter } from './routes/aportes';
import { gastosRouter } from './routes/gastos';
import { balanceRouter } from './routes/balance';
import { notifyRouter } from './routes/notify';
import { publicRouter } from './routes/public';

const app = express();
app.use(cors());
app.use(express.json());

// Health check (used by Fly.io)
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// Public, no-auth routes (guest invite flow)
app.use('/v1/public', publicRouter);

// Authed v1 routes
const v1 = express.Router();
v1.use('/chanchas', chanchasRouter);
v1.use('/chanchas/:id/participants', participantsRouter);
v1.use('/chanchas/:id/aportes', aportesRouter);
v1.use('/chanchas/:id/gastos', gastosRouter);
v1.use('/chanchas/:id/balance', balanceRouter);
v1.use('/chanchas/:id/notify', notifyRouter);
app.use('/v1', v1);

// 404
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// Error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'Validation failed', details: err.errors });
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
});

app.listen(config.port, () => {
  console.log(`Chancha API listening on :${config.port} (${config.nodeEnv})`);
});

export { app };
