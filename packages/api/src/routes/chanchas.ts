import { Router } from 'express';
import { z } from 'zod';
import { generateSlug, computeBalance } from '@chancha/shared';
import { supabase } from '../supabase';
import { requireAuth, type AuthedRequest } from '../middleware/auth';
import { asyncHandler, HttpError } from '../lib/http';
import { assertAdmin, getChanchaOr404, assertMember } from '../lib/access';
import { logNotification, TEMPLATES } from '../services/notifications';

export const chanchasRouter = Router();

const createSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  type: z.enum(['split_fijo', 'meta_libre', 'gasto_corriente', 'acumulativa']),
  currency: z.string().default('PEN'),
  goal_amount: z.number().positive().optional(),
  amount_per_head: z.number().positive().optional(),
  event_date: z.string().optional(),
});

// POST /chanchas — create
chanchasRouter.post(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = createSchema.parse(req.body);
    const { data, error } = await supabase
      .from('chanchas')
      .insert({
        ...body,
        invite_slug: generateSlug(body.name),
        status: 'activa',
        created_by: req.userId,
      })
      .select('*')
      .single();
    if (error) throw new HttpError(500, error.message);

    // Creator becomes admin participant.
    await supabase.from('participants').insert({
      chancha_id: data.id,
      user_id: req.userId,
      display_name: 'Admin',
      role: 'admin',
    });

    res.status(201).json(data);
  }),
);

// GET /chanchas — list for current user
chanchasRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const { data: parts, error: pErr } = await supabase
      .from('participants')
      .select('chancha_id')
      .eq('user_id', req.userId);
    if (pErr) throw new HttpError(500, pErr.message);

    const ids = [...new Set((parts ?? []).map((p) => p.chancha_id))];
    if (ids.length === 0) return res.json([]);

    const { data, error } = await supabase
      .from('chanchas')
      .select('*')
      .in('id', ids)
      .order('created_at', { ascending: false });
    if (error) throw new HttpError(500, error.message);
    res.json(data);
  }),
);

// GET /chanchas/invite/:slug — PUBLIC, no auth
chanchasRouter.get(
  '/invite/:slug',
  asyncHandler(async (req, res) => {
    const { data: chancha, error } = await supabase
      .from('chanchas')
      .select(
        'id, name, description, type, currency, goal_amount, amount_per_head, status, event_date, invite_slug',
      )
      .eq('invite_slug', req.params.slug)
      .single();
    if (error || !chancha) throw new HttpError(404, 'Invite not found');

    const { data: participants } = await supabase
      .from('participants')
      .select('id, display_name, assigned_amount, contribution_status')
      .eq('chancha_id', chancha.id);

    const { data: aportes } = await supabase
      .from('aportes')
      .select('amount, status')
      .eq('chancha_id', chancha.id);

    const balance = computeBalance(
      (aportes ?? []) as never,
      [],
      chancha.goal_amount,
    );

    res.json({
      chancha,
      participants: participants ?? [],
      progress_pct: balance.progress_pct,
      total_collected: balance.total_collected,
    });
  }),
);

// GET /chanchas/:id — detail + participants + balance
chanchasRouter.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertMember(req.params.id, req.userId!);
    const chancha = await getChanchaOr404(req.params.id);

    const [{ data: participants }, { data: aportes }, { data: gastos }] =
      await Promise.all([
        supabase.from('participants').select('*').eq('chancha_id', chancha.id),
        supabase.from('aportes').select('*').eq('chancha_id', chancha.id),
        supabase.from('gastos').select('*').eq('chancha_id', chancha.id),
      ]);

    const balance = computeBalance(
      (aportes ?? []) as never,
      (gastos ?? []) as never,
      chancha.goal_amount,
    );

    res.json({
      ...chancha,
      participants: participants ?? [],
      balance: {
        ...balance,
        pending_participants: (participants ?? []).filter(
          (p) => p.contribution_status === 'pending',
        ),
      },
    });
  }),
);

const patchSchema = createSchema.partial();

// PATCH /chanchas/:id — admin only
chanchasRouter.patch(
  '/:id',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertAdmin(req.params.id, req.userId!);
    const body = patchSchema.parse(req.body);
    const { data, error } = await supabase
      .from('chanchas')
      .update(body)
      .eq('id', req.params.id)
      .select('*')
      .single();
    if (error) throw new HttpError(500, error.message);
    res.json(data);
  }),
);

// POST /chanchas/:id/close — admin only
chanchasRouter.post(
  '/:id/close',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const chancha = await assertAdmin(req.params.id, req.userId!);

    const [{ data: aportes }, { data: gastos }, { data: participants }] =
      await Promise.all([
        supabase.from('aportes').select('amount, status').eq('chancha_id', chancha.id),
        supabase.from('gastos').select('amount').eq('chancha_id', chancha.id),
        supabase.from('participants').select('id, display_name').eq('chancha_id', chancha.id),
      ]);

    const balance = computeBalance(
      (aportes ?? []) as never,
      (gastos ?? []) as never,
      chancha.goal_amount,
    );

    const { data, error } = await supabase
      .from('chanchas')
      .update({ status: 'cerrada' })
      .eq('id', chancha.id)
      .select('*')
      .single();
    if (error) throw new HttpError(500, error.message);

    // Notify participants of closure (best-effort).
    const msg = TEMPLATES.cierre({
      chanchaName: chancha.name,
      collected: balance.total_collected,
      spent: balance.total_spent,
      surplus: balance.surplus,
      deficit: balance.deficit,
    });
    for (const p of participants ?? []) {
      await logNotification({
        chanchaId: chancha.id,
        participantId: p.id,
        type: 'cierre',
        channel: 'whatsapp',
        status: 'queued',
      });
    }
    void msg; // dispatched via queue worker in production

    res.json({ ...data, balance });
  }),
);
