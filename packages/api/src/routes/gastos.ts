import { Router } from 'express';
import { z } from 'zod';
import { supabase } from '../supabase';
import { requireAuth, type AuthedRequest } from '../middleware/auth';
import { asyncHandler, HttpError } from '../lib/http';
import { assertAdmin, assertMember } from '../lib/access';

export const gastosRouter = Router({ mergeParams: true });

const createSchema = z.object({
  description: z.string().min(1),
  amount: z.number().positive(),
  paid_by: z.string().uuid().optional(),
  category: z.enum(['comida', 'transporte', 'local', 'bebidas', 'otros']).optional(),
  receipt_url: z.string().url().optional(),
});

// POST /chanchas/:id/gastos — register an expense
gastosRouter.post(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const chanchaId = req.params.id;
    await assertMember(chanchaId, req.userId!);
    const body = createSchema.parse(req.body);

    const { data, error } = await supabase
      .from('gastos')
      .insert({ ...body, chancha_id: chanchaId, registered_by: req.userId })
      .select('*')
      .single();
    if (error) throw new HttpError(500, error.message);
    res.status(201).json(data);
  }),
);

// GET /chanchas/:id/gastos — list
gastosRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertMember(req.params.id, req.userId!);
    const { data, error } = await supabase
      .from('gastos')
      .select('*')
      .eq('chancha_id', req.params.id)
      .order('created_at', { ascending: false });
    if (error) throw new HttpError(500, error.message);
    res.json(data);
  }),
);

// DELETE /chanchas/:id/gastos/:gid — admin only
gastosRouter.delete(
  '/:gid',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertAdmin(req.params.id, req.userId!);
    const { error } = await supabase
      .from('gastos')
      .delete()
      .eq('id', req.params.gid)
      .eq('chancha_id', req.params.id);
    if (error) throw new HttpError(500, error.message);
    res.status(204).end();
  }),
);
