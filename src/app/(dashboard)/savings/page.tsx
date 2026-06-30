import Link from 'next/link';

// ─── Stub data ────────────────────────────────────────────────────────────────

const GOALS = [
  {
    id: '1',
    emoji: '✈️',
    name: 'Voyage',
    progress: 35,
    current: 43_575,
    target: 124_500,
    lockedUntil: '2025-12-31',
  },
  {
    id: '2',
    emoji: '📱',
    name: 'Téléphone',
    progress: 40,
    current: 50_000,
    target: 125_000,
    lockedUntil: '2025-09-01',
  },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SavingsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Mes objectifs</h1>
        <Link
          href="/savings/new"
          className="flex items-center gap-1.5 bg-[#f7931a] text-black font-bold rounded-xl px-4 py-2.5 text-sm hover:bg-[#e8841a] transition-colors"
        >
          <span className="text-lg leading-none">+</span> Nouvel objectif
        </Link>
      </div>

      {/* Goal cards */}
      <div className="space-y-4">
        {GOALS.map((goal) => (
          <Link
            key={goal.id}
            href={`/savings/${goal.id}`}
            className="block bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-5 hover:border-[#f7931a]/40 transition-colors"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{goal.emoji}</span>
                <div>
                  <p className="text-white font-bold">{goal.name}</p>
                  <p className="text-[#888888] text-xs">Bloqué jusqu&apos;au {goal.lockedUntil}</p>
                </div>
              </div>
              <span className="text-[#f7931a] font-bold text-lg">{goal.progress}%</span>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-[#2a2a2a] rounded-full h-2.5 mb-3">
              <div
                className="bg-[#f7931a] h-2.5 rounded-full"
                style={{ width: `${goal.progress}%` }}
              />
            </div>

            <div className="flex justify-between text-xs text-[#888888]">
              <span>{goal.current.toLocaleString('fr-FR')} sats</span>
              <span>objectif : {goal.target.toLocaleString('fr-FR')} sats</span>
            </div>
          </Link>
        ))}
      </div>

      {/* Create new goal card */}
      <Link
        href="/savings/new"
        className="block border-2 border-dashed border-[#2a2a2a] rounded-2xl p-8 flex flex-col items-center gap-3 hover:border-[#f7931a]/50 hover:bg-[#f7931a]/5 transition-colors group"
      >
        <span className="text-4xl text-[#2a2a2a] group-hover:text-[#f7931a]/50 transition-colors">
          +
        </span>
        <p className="text-[#888888] font-medium group-hover:text-white transition-colors">
          Créer un objectif
        </p>
      </Link>
    </div>
  );
}
