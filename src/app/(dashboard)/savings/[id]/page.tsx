'use client';

import { useState } from 'react';
import Link from 'next/link';

// ─── Stub data ────────────────────────────────────────────────────────────────

const STUB = {
  id: '1',
  emoji: '✈️',
  name: 'Voyage',
  current: 43_575,
  target: 124_500,
  progress: 35,
  lockedUntil: '2025-12-31',
  daysLeft: 184,
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SavingsDetailPage() {
  const [depositAmount, setDepositAmount] = useState('');
  const goal = STUB; // In real app: fetch by params.id

  function handleDeposit(e: React.FormEvent) {
    e.preventDefault();
    // TODO: POST /api/savings/[id]/deposit
    alert(`Dépôt de ${depositAmount} sats en cours…`);
    setDepositAmount('');
  }

  const remaining = goal.target - goal.current;

  return (
    <div className="space-y-6">
      {/* Back */}
      <Link href="/savings" className="text-[#888888] text-sm hover:text-white transition-colors flex items-center gap-1">
        ← Mes objectifs
      </Link>

      {/* Hero */}
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-6 text-center space-y-3">
        <span className="text-6xl">{goal.emoji}</span>
        <h1 className="text-3xl font-bold text-white">{goal.name}</h1>

        {/* Big progress */}
        <div className="mt-4">
          <div className="flex justify-between text-sm text-[#888888] mb-2">
            <span>{goal.current.toLocaleString('fr-FR')} sats</span>
            <span>{goal.target.toLocaleString('fr-FR')} sats</span>
          </div>
          <div className="w-full bg-[#2a2a2a] rounded-full h-3">
            <div
              className="bg-[#f7931a] h-3 rounded-full transition-all"
              style={{ width: `${goal.progress}%` }}
            />
          </div>
          <p className="text-[#f7931a] font-bold text-xl mt-2">{goal.progress}%</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-4 text-center">
          <p className="text-[#888888] text-xs mb-1">Actuel</p>
          <p className="text-white font-bold text-sm">
            {goal.current.toLocaleString('fr-FR')}
          </p>
          <p className="text-[#888888] text-xs">sats</p>
        </div>
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-4 text-center">
          <p className="text-[#888888] text-xs mb-1">Restant</p>
          <p className="text-white font-bold text-sm">
            {remaining.toLocaleString('fr-FR')}
          </p>
          <p className="text-[#888888] text-xs">sats</p>
        </div>
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-4 text-center">
          <p className="text-[#888888] text-xs mb-1">Jours</p>
          <p className="text-white font-bold text-sm">{goal.daysLeft}</p>
          <p className="text-[#888888] text-xs">restants</p>
        </div>
      </div>

      {/* Deposit form */}
      <form onSubmit={handleDeposit} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-5 space-y-4">
        <h2 className="text-white font-bold">Déposer des sats</h2>
        <input
          type="number"
          value={depositAmount}
          onChange={(e) => setDepositAmount(e.target.value)}
          placeholder="Montant en sats"
          min="1"
          className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#f7931a] transition-colors placeholder:text-[#444444]"
        />
        <button
          type="submit"
          disabled={!depositAmount}
          className="w-full bg-[#f7931a] text-black font-bold rounded-xl py-3 text-sm hover:bg-[#e8841a] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          ⬆ Déposer {depositAmount ? `${Number(depositAmount).toLocaleString('fr-FR')} sats` : ''}
        </button>
      </form>

      {/* Withdraw button (locked) */}
      <div className="relative group">
        <button
          disabled
          className="w-full bg-[#1a1a1a] border border-[#2a2a2a] text-[#888888] font-bold rounded-xl py-3 text-sm cursor-not-allowed opacity-60"
        >
          🔒 Retirer des sats
        </button>
        {/* Tooltip */}
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-[#2a2a2a] border border-[#444444] rounded-lg text-xs text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          Bloqué jusqu&apos;au {goal.lockedUntil}
        </div>
      </div>
    </div>
  );
}
