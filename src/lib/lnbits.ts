/**
 * LNbits client — Next.js server-side version.
 * Uses LNBITS_URL env var. Never import this in client components.
 */

const LNBITS_URL = process.env.LNBITS_URL ?? '';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Invoice {
  payment_hash: string;
  payment_request: string;
  checking_id: string;
}

export interface Transaction {
  id: string;
  type: 'SEND' | 'RECEIVE';
  amount_sats: number;
  memo: string;
  bolt11: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  created_at: string;
}

interface LNbitsPayment {
  checking_id: string;
  amount: number; // millisats, negative = outgoing
  memo: string;
  bolt11: string;
  status: string;
  time: number;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function authHeaders(apiKey: string) {
  return {
    'Content-Type': 'application/json',
    'X-Api-Key': apiKey,
  };
}

async function lnbitsGet<T>(path: string, apiKey: string): Promise<T> {
  const res = await fetch(`${LNBITS_URL}${path}`, {
    headers: authHeaders(apiKey),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`LNbits GET ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

async function lnbitsPost<T>(path: string, apiKey: string, body: unknown): Promise<T> {
  const res = await fetch(`${LNBITS_URL}${path}`, {
    method: 'POST',
    headers: authHeaders(apiKey),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`LNbits POST ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

function mapPayment(p: LNbitsPayment): Transaction {
  const isOutgoing = p.amount < 0;
  return {
    id: p.checking_id,
    type: isOutgoing ? 'SEND' : 'RECEIVE',
    amount_sats: Math.abs(Math.floor(p.amount / 1000)),
    memo: p.memo,
    bolt11: p.bolt11,
    status:
      p.status === 'complete'
        ? 'COMPLETED'
        : p.status === 'pending'
          ? 'PENDING'
          : 'FAILED',
    created_at: new Date(p.time * 1000).toISOString(),
  };
}

// ─── Wallet ───────────────────────────────────────────────────────────────────

export async function getWalletBalance(apiKey: string): Promise<number> {
  const data = await lnbitsGet<{ balance: number }>('/api/v1/wallet', apiKey);
  return Math.floor(data.balance / 1000); // millisats → sats
}

// ─── Invoices ─────────────────────────────────────────────────────────────────

export async function createInvoice(
  apiKey: string,
  amount: number,
  memo: string,
): Promise<Invoice> {
  const data = await lnbitsPost<{
    payment_hash: string;
    payment_request: string;
    checking_id?: string;
  }>('/api/v1/payments', apiKey, { out: false, amount, memo });

  return {
    payment_hash: data.payment_hash,
    payment_request: data.payment_request,
    checking_id: data.checking_id ?? data.payment_hash,
  };
}

export async function payInvoice(
  apiKey: string,
  bolt11: string,
): Promise<{ payment_hash: string }> {
  const data = await lnbitsPost<{ payment_hash: string }>(
    '/api/v1/payments',
    apiKey,
    { out: true, bolt11 },
  );
  return { payment_hash: data.payment_hash };
}

// ─── Transactions ─────────────────────────────────────────────────────────────

export async function getTransactions(apiKey: string): Promise<Transaction[]> {
  const data = await lnbitsGet<LNbitsPayment[]>('/api/v1/payments', apiKey);
  return data.map(mapPayment);
}
