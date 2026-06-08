import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { supabase } from '../supabase';
import { asyncHandler, HttpError } from '../lib/http';
import { logNotification } from '../services/notifications';

export const publicRouter = Router();

// Rate limit guest submissions by IP.
const guestLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

const guestAporteSchema = z.object({
  display_name: z.string().min(1),
  amount: z.number().positive(),
  method: z.enum(['yape', 'plin', 'efectivo', 'transferencia']).optional(),
  note: z.string().max(280).optional(),
});

// POST /public/c/:slug/aportes — guest "Ya pagué". No auth. Creates a PENDING
// aporte that the admin later confirms. Also creates a guest participant.
publicRouter.post(
  '/c/:slug/aportes',
  guestLimiter,
  asyncHandler(async (req, res) => {
    const body = guestAporteSchema.parse(req.body);

    const { data: chancha, error } = await supabase
      .from('chanchas')
      .select('id, status')
      .eq('invite_slug', req.params.slug)
      .single();
    if (error || !chancha) throw new HttpError(404, 'Invite not found');
    if (chancha.status !== 'activa') throw new HttpError(409, 'Chancha is not active');

    // Find or create a guest participant by display name.
    let participantId: string;
    const { data: existing } = await supabase
      .from('participants')
      .select('id')
      .eq('chancha_id', chancha.id)
      .eq('display_name', body.display_name)
      .limit(1)
      .maybeSingle();

    if (existing) {
      participantId = existing.id;
    } else {
      const { data: created, error: pErr } = await supabase
        .from('participants')
        .insert({
          chancha_id: chancha.id,
          display_name: body.display_name,
          role: 'member',
        })
        .select('id')
        .single();
      if (pErr) throw new HttpError(500, pErr.message);
      participantId = created.id;
    }

    const { data: aporte, error: aErr } = await supabase
      .from('aportes')
      .insert({
        chancha_id: chancha.id,
        participant_id: participantId,
        amount: body.amount,
        method: body.method,
        note: body.note,
        status: 'pending',
      })
      .select('*')
      .single();
    if (aErr) throw new HttpError(500, aErr.message);

    await logNotification({
      chanchaId: chancha.id,
      participantId,
      type: 'reminder',
      channel: 'whatsapp',
      status: 'queued',
    });

    res.status(201).json({ ok: true, aporte_id: aporte.id });
  }),
);
