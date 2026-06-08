import { Router } from 'express';
import { z } from 'zod';
import { supabase } from '../supabase';
import { requireAuth, type AuthedRequest } from '../middleware/auth';
import { asyncHandler, HttpError } from '../lib/http';
import { assertAdmin, assertMember } from '../lib/access';

export const aportesRouter = Router({ mergeParams: true });

const createSchema = z.object({
  participant_id: z.string().uuid(),
  amount: z.number().positive(),
  method: z.enum(['yape', 'plin', 'efectivo', 'transferencia']).optional(),
  receipt_url: z.string().url().optional(),
  note: z.string().optional(),
});

// POST /chanchas/:id/aportes — register a contribution (admin or self)
aportesRouter.post(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const chanchaId = req.params.id;
    await assertMember(chanchaId, req.userId!);
    const body = createSchema.parse(req.body);

    const { data, error } = await supabase
      .from('aportes')
      .insert({
        ...body,
        chancha_id: chanchaId,
        registered_by: req.userId,
        status: 'pending',
      })
      .select('*')
      .single();
    if (error) throw new HttpError(500, error.message);
    res.status(201).json(data);
  }),
);

const patchSchema = z.object({
  status: z.enum(['pending', 'confirmed']),
});

// PATCH /chanchas/:id/aportes/:aid — confirm/verify (admin only)
aportesRouter.patch(
  '/:aid',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertAdmin(req.params.id, req.userId!);
    const body = patchSchema.parse(req.body);

    const { data, error } = await supabase
      .from('aportes')
      .update({ status: body.status })
      .eq('id', req.params.aid)
      .eq('chancha_id', req.params.id)
      .select('*')
      .single();
    if (error) throw new HttpError(500, error.message);

    // Sync the participant's contribution status when confirmed.
    if (body.status === 'confirmed' && data?.participant_id) {
      await supabase
        .from('participants')
        .update({ contribution_status: 'confirmed' })
        .eq('id', data.participant_id);
    }
    res.json(data);
  }),
);

// GET /chanchas/:id/aportes — list
aportesRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertMember(req.params.id, req.userId!);
    const { data, error } = await supabase
      .from('aportes')
      .select('*')
      .eq('chancha_id', req.params.id)
      .order('created_at', { ascending: false });
    if (error) throw new HttpError(500, error.message);
    res.json(data);
  }),
);
