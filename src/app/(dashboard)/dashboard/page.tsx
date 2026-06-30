import Link from 'next/link';

// ─── Stub data ────────────────────────────────────────────────────────────────

const BALANCE_SATS = 124_500;
const BALANCE_XOF = 74_700;

const GOALS = [
  { id: '1', emoji: '✈️', name: 'Voyage', progress: 35, current: 43_575, target: 124_500 },
  { id: '2', emoji: '📱', name: 'Téléphone', progress: 40, current: 50_000, target: 125_000 },
  { id: '3', emoji: '🏠', name: 'Loyer', progress: 15, current: 18_000, target: 120_000 },
];

const TRANSACTIONS = [
  {
    id: '1',
    icon: '⬇',
    label: 'Paiement reçu',
    amount: '+5 000 sats',
    date: "Aujourd'hui, 14:32",
    positive: true,
  },
  {
    id: '2',
    icon: '⬆',
    label: 'Envoi à Kofi',
    amount: '-2 000 sats',
    date: 'Hier, 09:15',
    positive: false,
  },
  {
    id: '3',
    icon: '🏦',
    label: 'Dépôt épargne Voyage',
    amount: '+10 000 sats',
    date: '28 juin, 11:00',
    positive: true,
  },
  {
    id: '4',
    icon: '⬆',
    label: 'Café ☕',
    amount: '-500 sats',
    date: '27 juin, 18:45',
    positive: false,
  },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Balance card */}
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-6 space-y-4">
        <p className="text-[#888888] text-sm uppercase tracking-wider">Solde disponible</p>
        <div>
          <p className="text-5xl font-bold text-white">
            {BALANCE_SATS.toLocaleString('fr-FR')}{' '}
            <span className="text-2xl text-[#888888]">sats</span>
          </p>
          <p className="text-[#f7931a] text-lg mt-1 font-semibold">
            ≈ {BALANCE_XOF.toLocaleString('fr-FR')} XOF
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 pt-2">
          <Link
            href="/transfer"
            className="flex-1 flex items-center justify-center gap-2 bg-[#f7931a] text-black font-bold rounded-xl py-3 text-sm hover:bg-[#e8841a] transition-colors"
          >
            <span>⬆</span> Envoyer
          </Link>
          <Link
            href="/transfer"
            className="flex-1 flex items-center justify-center gap-2 bg-[#2a2a2a] text-white font-bold rounded-xl py-3 text-sm hover:bg-[#333333] transition-colors"
          >
            <span>⬇</span> Recevoir
          </Link>
        </div>
      </div>

      {/* Savings goals */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white font-bold text-lg">Objectifs d&apos;épargne</h2>
          <Link href="/savings" className="text-[#f7931a] text-sm hover:underline">
            Voir tout
          </Link>
        </div>

        <div className="space-y-3">
          {GOALS.map((goal) => (
            <Link
              key={goal.id}
              href={`/savings/${goal.id}`}
              className="block bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-4 hover:border-[#f7931a]/30 transition-colors"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{goal.emoji}</span>
                  <span className="text-white font-semibold">{goal.name}</span>
                </div>
                <span className="text-[#f7931a] font-bold text-sm">{goal.progress}%</span>
              </div>
              {/* Progress bar */}
              <div className="w-full bg-[#2a2a2a] rounded-full h-2">
                <div
                  className="bg-[#f7931a] h-2 rounded-full transition-all"
                  style={{ width: `${goal.progress}%` }}
                />
              </div>
              <div className="flex justify-between mt-2">
                <span className="text-[#888888] text-xs">
                  {goal.current.toLocaleString('fr-FR')} sats
                </span>
                <span className="text-[#888888] text-xs">
                  {goal.target.toLocaleString('fr-FR')} sats
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent transactions */}
      <section>
        <h2 className="text-white font-bold text-lg mb-4">Dernières transactions</h2>

        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl divide-y divide-[#2a2a2a]">
          {TRANSACTIONS.map((tx) => (
            <div key={tx.id} className="flex items-center gap-4 px-5 py-4">
              <div className="w-9 h-9 rounded-xl bg-[#2a2a2a] flex items-center justify-center text-base shrink-0">
                {tx.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">{tx.label}</p>
                <p className="text-[#888888] text-xs">{tx.date}</p>
              </div>
              <span
                className={`text-sm font-bold shrink-0 ${
                  tx.positive ? 'text-green-400' : 'text-red-400'
                }`}
              >
                {tx.amount}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
