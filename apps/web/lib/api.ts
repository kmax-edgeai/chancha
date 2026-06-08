const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export interface InvitePayload {
  chancha: {
    id: string;
    name: string;
    description: string | null;
    type: string;
    currency: string;
    goal_amount: number | null;
    amount_per_head: number | null;
    status: string;
    event_date: string | null;
    invite_slug: string;
  };
  participants: Array<{
    id: string;
    display_name: string;
    assigned_amount: number | null;
    contribution_status: string;
  }>;
  progress_pct: number | null;
  total_collected: number;
}

/** Server-side fetch of the public invite payload. */
export async function getInvite(slug: string): Promise<InvitePayload | null> {
  const res = await fetch(`${API_URL}/v1/chanchas/invite/${slug}`, {
    // Always fresh — figures change as people pay.
    cache: 'no-store',
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Invite fetch failed: ${res.status}`);
  return res.json();
}

export interface GuestAporteInput {
  display_name: string;
  amount: number;
  method?: 'yape' | 'plin' | 'efectivo' | 'transferencia';
  note?: string;
}

/** Client-side guest submission of the "Ya pagué" form. */
export async function submitGuestAporte(
  slug: string,
  input: GuestAporteInput,
): Promise<{ ok: boolean; aporte_id?: string; error?: string }> {
  const res = await fetch(`${API_URL}/v1/public/c/${slug}/aportes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: data.error ?? 'Error al enviar' };
  return data;
}
