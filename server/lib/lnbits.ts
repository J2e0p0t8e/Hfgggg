import { LNBITS_URL, LNBITS_TREASURY_KEY } from './config';

/** Transfère des sats entre deux wallets LNbits (invoice interne). */
export async function internalTransfer(
  fromKey: string,
  toKey: string,
  amountSats: number,
  memo: string,
): Promise<void> {
  // Créer une invoice sur le wallet destinataire
  const invoiceRes = await fetch(`${LNBITS_URL}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': toKey },
    body: JSON.stringify({ out: false, amount: amountSats, memo }),
  });
  if (!invoiceRes.ok) {
    const errBody = (await invoiceRes.json().catch(() => ({}))) as { detail?: string };
    throw new Error(`Impossible de créer invoice de transfert : ${errBody.detail ?? invoiceRes.status}`);
  }

  const { payment_request } = (await invoiceRes.json()) as {
    payment_request: string;
  };

  // Payer l'invoice depuis le wallet source
  const payRes = await fetch(`${LNBITS_URL}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': fromKey },
    body: JSON.stringify({ out: true, bolt11: payment_request }),
  });
  if (!payRes.ok) {
    const errBody = (await payRes.json().catch(() => ({}))) as { detail?: string };
    throw new Error(`Paiement du transfert échoué : ${errBody.detail ?? payRes.status}`);
  }
}

export function getTreasuryKey(): string {
  return LNBITS_TREASURY_KEY;
}
