'use client';

import { useState } from 'react';
import { submitGuestAporte } from '@/lib/api';

export function PayForm({
  slug,
  defaultName,
  defaultAmount,
}: {
  slug: string;
  defaultName: string;
  defaultAmount?: number;
}) {
  const [name, setName] = useState(defaultName);
  const [amount, setAmount] = useState(defaultAmount ? String(defaultAmount) : '');
  const [method, setMethod] = useState('yape');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const value = Number(amount);
    if (!name.trim()) return setError('Pon tu nombre');
    if (!value || value <= 0) return setError('Pon un monto válido');

    setLoading(true);
    const res = await submitGuestAporte(slug, {
      display_name: name.trim(),
      amount: value,
      method: method as 'yape' | 'plin' | 'efectivo' | 'transferencia',
      note: note.trim() || undefined,
    });
    setLoading(false);

    if (res.ok) setDone(true);
    else setError(res.error ?? 'Algo salió mal');
  }

  if (done) {
    return (
      <div className="success">
        <div className="check">✅</div>
        <p>
          ¡Listo, {name}! Tu aporte quedó registrado. El admin lo va a confirmar.
        </p>
        <p className="cta">
          ¿Quieres crear tu propia chancha? <a href="/">Empieza acá →</a>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <label htmlFor="name">Tu nombre</label>
      <input
        id="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Renzo"
      />

      <label htmlFor="amount">Monto (S/)</label>
      <input
        id="amount"
        type="number"
        inputMode="decimal"
        step="0.01"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="15.00"
      />

      <label htmlFor="method">Método</label>
      <select id="method" value={method} onChange={(e) => setMethod(e.target.value)}>
        <option value="yape">Yape</option>
        <option value="plin">Plin</option>
        <option value="efectivo">Efectivo</option>
        <option value="transferencia">Transferencia</option>
      </select>

      <label htmlFor="note">Nota (opcional)</label>
      <textarea
        id="note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="te mandé el yape 🤙"
      />

      {error && (
        <p style={{ color: '#ff6b6b', fontSize: 14, marginTop: 12 }}>{error}</p>
      )}

      <button className="primary" type="submit" disabled={loading}>
        {loading ? 'Enviando…' : 'Confirmar aporte'}
      </button>
    </form>
  );
}
