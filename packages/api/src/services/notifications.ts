import twilio from 'twilio';
import { config } from '../config';
import { supabase } from '../supabase';
import type { NotificationType } from '@chancha/shared';

interface InviteData { name: string; adminName: string; chanchaName: string; amount: number; link: string }
interface ReminderData { name: string; amount: number; chanchaName: string; pct: number; link: string }
interface GastoData { chanchaName: string; description: string; amount: number; paidBy: string }
interface CierreData { chanchaName: string; collected: number; spent: number; surplus: number; deficit: number }

export const TEMPLATES = {
  invite: (d: InviteData) =>
    `Hola ${d.name}! 👋 ${d.adminName} te invita a la chancha "${d.chanchaName}". Te toca poner S/${d.amount}. Entra acá: ${d.link}`,
  reminder: (d: ReminderData) =>
    `Hola ${d.name} 🤙 Falta tu aporte de S/${d.amount} para "${d.chanchaName}". Ya pusieron ${d.pct}% del total. ${d.link}`,
  new_gasto: (d: GastoData) =>
    `[${d.chanchaName}] Nuevo gasto registrado: ${d.description} — S/${d.amount} (pagado por ${d.paidBy})`,
  cierre: (d: CierreData) =>
    `✅ Chancha "${d.chanchaName}" cerrada. Recaudado: S/${d.collected} | Gastado: S/${d.spent} | ${d.surplus > 0 ? `Sobra: S/${d.surplus}` : `Falta: S/${d.deficit}`}`,
};

const client = config.twilio.enabled
  ? twilio(config.twilio.accountSid, config.twilio.authToken)
  : null;

/** Sends a WhatsApp message. No-ops (logs) when Twilio is not configured. */
export async function sendWhatsApp(to: string, message: string): Promise<void> {
  if (!client) {
    console.log(`[whatsapp:dev] -> ${to}: ${message}`);
    return;
  }
  await client.messages.create({
    from: config.twilio.whatsappFrom,
    to: `whatsapp:${to}`,
    body: message,
  });
}

/** Records a notification attempt in notifications_log. */
export async function logNotification(params: {
  chanchaId: string;
  participantId: string | null;
  type: NotificationType;
  channel: string;
  status: string;
}): Promise<void> {
  await supabase.from('notifications_log').insert({
    chancha_id: params.chanchaId,
    participant_id: params.participantId,
    type: params.type,
    channel: params.channel,
    status: params.status,
    sent_at: params.status === 'sent' ? new Date().toISOString() : null,
  });
}
