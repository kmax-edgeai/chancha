import { Router } from 'express';
import { computeBalance } from '@chancha/shared';
import { supabase } from '../supabase';
import { requireAuth, type AuthedRequest } from '../middleware/auth';
import { asyncHandler } from '../lib/http';
import { assertMember, getChanchaOr404 } from '../lib/access';

export const balanceRouter = Router({ mergeParams: true });

// GET /chanchas/:id/balance — computed, never stored
balanceRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const chanchaId = req.params.id;
    await assertMember(chanchaId, req.userId!);
    const chancha = await getChanchaOr404(chanchaId);

    const [{ data: aportes }, { data: gastos }, { data: participants }] =
      await Promise.all([
        supabase.from('aportes').select('amount, status').eq('chancha_id', chanchaId),
        supabase.from('gastos').select('amount').eq('chancha_id', chanchaId),
        supabase
          .from('participants')
          .select('*')
          .eq('chancha_id', chanchaId)
          .eq('contribution_status', 'pending'),
      ]);

    const balance = computeBalance(
      (aportes ?? []) as never,
      (gastos ?? []) as never,
      chancha.goal_amount,
    );

    res.json({ ...balance, pending_participants: participants ?? [] });
  }),
);
