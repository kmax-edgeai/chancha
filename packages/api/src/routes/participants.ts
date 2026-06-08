import { Router } from 'express';
import { z } from 'zod';
import { supabase } from '../supabase';
import { requireAuth, type AuthedRequest } from '../middleware/auth';
import { asyncHandler, HttpError } from '../lib/http';
import { assertAdmin } from '../lib/access';

// mergeParams so :id (chancha) from the parent router is available here.
export const participantsRouter = Router({ mergeParams: true });

const addSchema = z.object({
  display_name: z.string().min(1),
  user_id: z.string().uuid().optional(),
  role: z.enum(['admin', 'member']).default('member'),
  assigned_amount: z.number().nonnegative().optional(),
});

// POST /chanchas/:id/participants — admin only
participantsRouter.post(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const chanchaId = req.params.id;
    await assertAdmin(chanchaId, req.userId!);
    const body = addSchema.parse(req.body);

    const { data, error } = await supabase
      .from('participants')
      .insert({ ...body, chancha_id: chanchaId })
      .select('*')
      .single();
    if (error) throw new HttpError(500, error.message);
    res.status(201).json(data);
  }),
);

// DELETE /chanchas/:id/participants/:pid — admin only
participantsRouter.delete(
  '/:pid',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertAdmin(req.params.id, req.userId!);
    const { error } = await supabase
      .from('participants')
      .delete()
      .eq('id', req.params.pid)
      .eq('chancha_id', req.params.id);
    if (error) throw new HttpError(500, error.message);
    res.status(204).end();
  }),
);
