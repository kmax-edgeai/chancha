import { notFound } from 'next/navigation';
import { getInvite } from '@/lib/api';
import { PayForm } from './PayForm';

export const dynamic = 'force-dynamic';

function money(currency: string, n: number | null | undefined): string {
  const symbol = currency === 'PEN' ? 'S/' : '';
  return `${symbol}${Number(n ?? 0).toFixed(2)}`;
}

export default async function InvitePage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { name?: string };
}) {
  const data = await getInvite(params.slug);
  if (!data) notFound();

  const { chancha, participants, progress_pct, total_collected } = data;
  const pct = progress_pct ?? 0;

  return (
    <main className="wrap">
      <div className="card">
        <h1 className="title">{chancha.name}</h1>
        {chancha.description && <p className="muted">{chancha.description}</p>}
        {chancha.event_date && (
          <p className="muted">📅 {chancha.event_date}</p>
        )}

        {chancha.goal_amount && (
          <>
            <div className="progress">
              <span style={{ width: `${Math.min(pct, 100)}%` }} />
            </div>
            <p className="muted">
              {money(chancha.currency, total_collected)} de{' '}
              {money(chancha.currency, chancha.goal_amount)} · {Math.round(pct)}%
            </p>
          </>
        )}

        {chancha.amount_per_head && (
          <p className="muted">
            Te toca poner:{' '}
            <strong style={{ color: 'var(--text)' }}>
              {money(chancha.currency, chancha.amount_per_head)}
            </strong>
          </p>
        )}
      </div>

      <div className="card">
        <h2 className="title" style={{ fontSize: 16 }}>
          Participantes ({participants.length})
        </h2>
        {participants.map((p) => (
          <div className="row" key={p.id}>
            <span>{p.display_name}</span>
            <span
              className={`pill ${
                p.contribution_status === 'pending' ? 'pending' : 'confirmed'
              }`}
            >
              {p.contribution_status === 'pending' ? 'Pendiente' : 'Pagó'}
            </span>
          </div>
        ))}
        {participants.length === 0 && (
          <p className="muted">Sé el primero en aportar 👇</p>
        )}
      </div>

      <div className="card">
        <h2 className="title" style={{ fontSize: 16 }}>
          Ya pagué
        </h2>
        <PayForm
          slug={chancha.invite_slug}
          defaultName={searchParams.name ?? ''}
          defaultAmount={chancha.amount_per_head ?? undefined}
        />
      </div>
    </main>
  );
}
