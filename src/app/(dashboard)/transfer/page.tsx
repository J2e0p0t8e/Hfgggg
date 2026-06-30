'use client';

import { useState } from 'react';

export default function TransferPage() {
  const [tab, setTab] = useState<'send' | 'receive'>('send');
  const [invoice, setInvoice] = useState('');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [generated, setGenerated] = useState(false);

  function handlePay(e: React.FormEvent) {
    e.preventDefault();
    // TODO: call /api/pay
    alert(`Paiement en cours : ${invoice.slice(0, 30)}…`);
  }

  function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    // TODO: call /api/invoice
    setGenerated(true);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Transferts</h1>

      {/* Tabs */}
      <div className="flex gap-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-1">
        <button
          onClick={() => setTab('send')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
            tab === 'send'
              ? 'bg-[#f7931a] text-black'
              : 'text-[#888888] hover:text-white'
          }`}
        >
          ⬆ Envoyer
        </button>
        <button
          onClick={() => setTab('receive')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
            tab === 'receive'
              ? 'bg-[#f7931a] text-black'
              : 'text-[#888888] hover:text-white'
          }`}
        >
          ⬇ Recevoir
        </button>
      </div>

      {/* ── Send tab ── */}
      {tab === 'send' && (
        <form onSubmit={handlePay} className="space-y-4">
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-5 space-y-4">
            <div>
              <label className="block text-[#888888] text-xs uppercase tracking-wider mb-2">
                Invoice Lightning (bolt11)
              </label>
              <textarea
                value={invoice}
                onChange={(e) => setInvoice(e.target.value)}
                placeholder="lnbc1…"
                rows={4}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-xl px-4 py-3 text-sm font-mono resize-none focus:outline-none focus:border-[#f7931a] transition-colors placeholder:text-[#444444]"
              />
            </div>

            {invoice && (
              <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-3">
                <p className="text-[#888888] text-xs">Aperçu invoice</p>
                <p className="text-white text-sm font-mono mt-1 break-all">
                  {invoice.slice(0, 60)}…
                </p>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!invoice.trim()}
            className="w-full bg-[#f7931a] text-black font-bold rounded-xl py-3.5 text-sm hover:bg-[#e8841a] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Payer l&apos;invoice ⚡
          </button>
        </form>
      )}

      {/* ── Receive tab ── */}
      {tab === 'receive' && (
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-5 space-y-4">
            <div>
              <label className="block text-[#888888] text-xs uppercase tracking-wider mb-2">
                Montant (sats)
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="ex : 5 000"
                min="1"
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#f7931a] transition-colors placeholder:text-[#444444]"
              />
            </div>

            <div>
              <label className="block text-[#888888] text-xs uppercase tracking-wider mb-2">
                Mémo (optionnel)
              </label>
              <input
                type="text"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="ex : Remboursement café"
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#f7931a] transition-colors placeholder:text-[#444444]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!amount}
            className="w-full bg-[#f7931a] text-black font-bold rounded-xl py-3.5 text-sm hover:bg-[#e8841a] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Générer une invoice
          </button>

          {/* QR code placeholder */}
          {generated && (
            <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-8 flex flex-col items-center gap-4">
              <div className="w-48 h-48 bg-[#2a2a2a] rounded-xl flex items-center justify-center text-6xl select-none">
                ▣
              </div>
              <p className="text-[#888888] text-sm text-center">
                Le QR code apparaîtra ici une fois connecté à LNbits
              </p>
              <div className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-3">
                <p className="text-[#888888] text-xs mb-1">Invoice générée</p>
                <p className="text-white text-xs font-mono break-all">
                  lnbc{amount}n1… (stub — {memo || 'sans mémo'})
                </p>
              </div>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
