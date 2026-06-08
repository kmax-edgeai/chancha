import { supabase } from '../supabase';
import { HttpError } from './http';
import type { Chancha } from '@chancha/shared';

/** Loads a chancha or throws 404. */
export async function getChanchaOr404(id: string): Promise<Chancha> {
  const { data, error } = await supabase
    .from('chanchas')
    .select('*')
    .eq('id', id)
    .single();
  if (error || !data) throw new HttpError(404, 'Chancha not found');
  return data as Chancha;
}

/** Throws 403 unless `userId` created the chancha. */
export async function assertAdmin(chanchaId: string, userId: string): Promise<Chancha> {
  const chancha = await getChanchaOr404(chanchaId);
  if (chancha.created_by !== userId) {
    throw new HttpError(403, 'Admin only');
  }
  return chancha;
}

/** Throws 403 unless `userId` participates in the chancha. */
export async function assertMember(chanchaId: string, userId: string): Promise<void> {
  const { data, error } = await supabase
    .from('participants')
    .select('id')
    .eq('chancha_id', chanchaId)
    .eq('user_id', userId)
    .limit(1);
  if (error) throw new HttpError(500, error.message);
  if (!data || data.length === 0) throw new HttpError(403, 'Not a participant');
}
