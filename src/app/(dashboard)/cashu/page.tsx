'use client';

import { useState } from 'react';

export default function CashuPage() {
  const [generateAmount, setGenerateAmount] = useState('');
  const [generatedToken, setGeneratedToken] = useState('');
  const [redeemToken, setRedeemToken] = useState('');
  const [redeemed, setRedeemed] = useState(false);

  function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    // TODO: call /api/cashu/mint
    setGeneratedToken(
      `cashuAeyJ0b2tlbiI6W3sicHJvb2ZzIjpbeyJhbW91bnQiOiR7Z2VuZXJhdGVBbW91bnR9LCJzZWNyZXQiOiJzdHViX3NlY3JldCIsIkMiOiJzdHViX0MiLCJpZCI6InN0dWJfaWQifV0sIm1pbnQiOiJodHRwczovL21hdHJ1c3QubWludC5leGFtcGxlIn1dfQ==`,
    );
  }

  function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    // TODO: call /api/cashu/redeem
    setRedeemed(true);
    setRedeemToken('');
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Cashu eCash</h1>
        <p className="text-[#888888] text-sm mt-1 italic">
          Les vouchers Cashu permettent d&apos;envoyer des Bitcoin sans connexion internet.
        </p>
      </div>

      {/* ── Generate ── */}
      <section className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="text-white font-bold">Générer un voucher</h2>
          <p className="text-[#888888] text-xs mt-0.5">
            Convertissez des sats en token Cashu hors-ligne.
          </p>
        </div>

        <form onSubmit={handleGenerate} className="space-y-3">
          <input
            type="number"
            value={generateAmount}
            onChange={(e) => setGenerateAmount(e.target.value)}
            placeholder="Montant en sats"
            min="1"
            className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#f7931a] transition-colors placeholder:text-[#444444]"
          />
          <button
            type="submit"
            disabled={!generateAmount}
            className="w-full bg-[#f7931a] text-black font-bold rounded-xl py-3 text-sm hover:bg-[#e8841a] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Générer le voucher 🪙
          </button>
        </form>

        {/* Token display */}
        {generatedToken && (
          <div className="space-y-2 pt-2 border-t border-[#2a2a2a]">
            <div className="flex items-center justify-between">
              <p className="text-[#888888] text-xs uppercase tracking-wider">Token généré</p>
              <button
                onClick={() => navigator.clipboard.writeText(generatedToken)}
                className="text-[#f7931a] text-xs hover:underline"
              >
                Copier
              </button>
            </div>
            <textarea
              readOnly
              value={generatedToken}
              rows={4}
              className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-[#888888] rounded-xl px-4 py-3 text-xs font-mono resize-none focus:outline-none select-all"
            />
            <p className="text-[#888888] text-xs text-center">
              ✅ {generateAmount} sats encodés — partagez ce token hors-ligne
            </p>
          </div>
        )}
      </section>

      {/* ── Redeem ── */}
      <section className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="text-white font-bold">Racheter un voucher</h2>
          <p className="text-[#888888] text-xs mt-0.5">
            Collez un token Cashu reçu pour récupérer vos sats.
          </p>
        </div>

        {redeemed ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <span className="text-5xl">✅</span>
            <p className="text-white font-bold">Voucher racheté !</p>
            <p className="text-[#888888] text-sm text-center">
              Les sats ont été crédités sur votre wallet.
            </p>
            <button
              onClick={() => setRedeemed(false)}
              className="text-[#f7931a] text-sm hover:underline mt-2"
            >
              Racheter un autre voucher
            </button>
          </div>
        ) : (
          <form onSubmit={handleRedeem} className="space-y-3">
            <textarea
              value={redeemToken}
              onChange={(e) => setRedeemToken(e.target.value)}
              placeholder="cashuA…"
              rows={4}
              className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-xl px-4 py-3 text-sm font-mono resize-none focus:outline-none focus:border-[#f7931a] transition-colors placeholder:text-[#444444]"
            />
            <button
              type="submit"
              disabled={!redeemToken.trim()}
              className="w-full bg-[#2a2a2a] text-white font-bold rounded-xl py-3 text-sm hover:bg-[#333333] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Racheter le voucher ⚡
            </button>
          </form>
        )}
      </section>

      {/* Info box */}
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-4 flex gap-3">
        <span className="text-2xl shrink-0">ℹ️</span>
        <div className="space-y-1">
          <p className="text-white text-sm font-semibold">Comment ça marche ?</p>
          <ul className="text-[#888888] text-xs space-y-1 list-disc list-inside">
            <li>Générez un token depuis votre solde Lightning</li>
            <li>Partagez-le par SMS, papier ou oralement</li>
            <li>Le destinataire le rachète même sans internet</li>
            <li>Idéal pour les zones à faible connectivité</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
