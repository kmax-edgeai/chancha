import { Router } from 'express';
import { computeBalance } from '@chancha/shared';
import { supabase } from '../supabase';
import { requireAuth, type AuthedRequest } from '../middleware/auth';
import { asyncHandler } from '../lib/http';
import { assertAdmin } from '../lib/access';
import { config } from '../config';
import {
  TEMPLATES,
  sendWhatsApp,
  logNotification,
} from '../services/notifications';

export const notifyRouter = Router({ mergeParams: true });

// POST /chanchas/:id/notify — WhatsApp reminders to pending participants (admin)
notifyRouter.post(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const chanchaId = req.params.id;
    const chancha = await assertAdmin(chanchaId, req.userId!);

    const [{ data: aportes }, { data: pending }] = await Promise.all([
      supabase.from('aportes').select('amount, status').eq('chancha_id', chanchaId),
      supabase
        .from('participants')
        .select('id, display_name, assigned_amount, user_id')
        .eq('chancha_id', chanchaId)
        .eq('contribution_status', 'pending'),
    ]);

    const balance = computeBalance(
      (aportes ?? []) as never,
      [],
      chancha.goal_amount,
    );
    const pct = balance.progress_pct ?? 0;
    const link = `${config.publicWebUrl}/c/${chancha.invite_slug}`;

    let sent = 0;
    for (const p of pending ?? []) {
      // Resolve phone from the linked user, if any.
      let phone: string | null = null;
      if (p.user_id) {
        const { data: u } = await supabase
          .from('users')
          .select('phone')
          .eq('id', p.user_id)
          .single();
        phone = u?.phone ?? null;
      }

      const message = TEMPLATES.reminder({
        name: p.display_name,
        amount: Number(p.assigned_amount ?? 0),
        chanchaName: chancha.name,
        pct: Math.round(pct),
        link,
      });

      try {
        if (phone) {
          await sendWhatsApp(phone, message);
          await logNotification({
            chanchaId,
            participantId: p.id,
            type: 'reminder',
            channel: 'whatsapp',
            status: 'sent',
          });
          sent++;
        } else {
          await logNotification({
            chanchaId,
            participantId: p.id,
            type: 'reminder',
            channel: 'whatsapp',
            status: 'skipped_no_phone',
          });
        }
      } catch (err) {
        await logNotification({
          chanchaId,
          participantId: p.id,
          type: 'reminder',
          channel: 'whatsapp',
          status: 'failed',
        });
      }
    }

    res.json({ pending: (pending ?? []).length, sent });
  }),
);
