"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const EMOJIS = ["✈️", "📱", "🏠", "🚗", "💍", "📚", "🎯", "💰"];

export default function NewSavingsPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🎯");
  const [target, setTarget] = useState("");
  const [date, setDate] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // TODO: POST /api/savings
    router.push("/savings");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Nouvel objectif</h1>
        <p className="text-[#888888] text-sm mt-1">
          Épargnez en sats, déverrouillez à la date choisie.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Emoji picker */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-5">
          <label className="block text-[#888888] text-xs uppercase tracking-wider mb-3">
            Icône
          </label>
          <div className="flex flex-wrap gap-3">
            {EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setEmoji(e)}
                className={`w-12 h-12 text-2xl rounded-xl flex items-center justify-center transition-colors ${
                  emoji === e
                    ? "bg-[#f7931a]/20 border-2 border-[#f7931a]"
                    : "bg-[#2a2a2a] border-2 border-transparent hover:border-[#f7931a]/30"
                }`}
              >
                {e}
              </button>
            ))}
          </div>

          {/* Preview */}
          <div className="mt-4 flex items-center gap-3">
            <span className="text-4xl">{emoji}</span>
            <span className="text-[#888888] text-sm">
              {name || "Nom de l'objectif"}
            </span>
          </div>
        </div>

        {/* Name */}
        <div>
          <label className="block text-[#888888] text-xs uppercase tracking-wider mb-2">
            Nom de l&apos;objectif
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ex : Voyage à Dakar"
            required
            className="w-full bg-[#1a1a1a] border border-[#2a2a2a] text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#f7931a] transition-colors placeholder:text-[#444444]"
          />
        </div>

        {/* Target amount */}
        <div>
          <label className="block text-[#888888] text-xs uppercase tracking-wider mb-2">
            Montant cible (sats)
          </label>
          <input
            type="number"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="ex : 100 000"
            min="1"
            required
            className="w-full bg-[#1a1a1a] border border-[#2a2a2a] text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#f7931a] transition-colors placeholder:text-[#444444]"
          />
          {target && (
            <p className="text-[#888888] text-xs mt-1.5">
              ≈ {Math.round(Number(target) * 0.6).toLocaleString("fr-FR")} XOF
            </p>
          )}
        </div>

        {/* Lock date */}
        <div>
          <label className="block text-[#888888] text-xs uppercase tracking-wider mb-2">
            Bloqué jusqu&apos;au
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full bg-[#1a1a1a] border border-[#2a2a2a] text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#f7931a] transition-colors [color-scheme:dark]"
          />
          <p className="text-[#888888] text-xs mt-1.5">
            Vos sats seront verrouillés jusqu&apos;à cette date.
          </p>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={!name || !target || !date}
          className="w-full bg-[#f7931a] text-black font-bold rounded-xl py-3.5 text-sm hover:bg-[#e8841a] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Créer l&apos;objectif {emoji}
        </button>
      </form>
    </div>
  );
}
