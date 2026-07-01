const LNBITS_URL = process.env.LNBITS_URL ?? 'https://culturedlollies2.lnbits.com';

/** Transfère des sats entre deux wallets LNbits (invoice interne). */
export async function internalTransfer(
  fromKey: string,
  toKey: string,
  amountSats: number,
  memo: string,
): Promise<void> {
  const invoiceRes = await fetch(`${LNBITS_URL}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': toKey },
    body: JSON.stringify({ out: false, amount: amountSats, memo }),
  });
  if (!invoiceRes.ok) {
    throw new Error('Impossible de créer invoice de transfert');
  }

  const { payment_request } = (await invoiceRes.json()) as {
    payment_request: string;
  };

  const payRes = await fetch(`${LNBITS_URL}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': fromKey },
    body: JSON.stringify({ out: true, bolt11: payment_request }),
  });
  if (!payRes.ok) {
    throw new Error('Paiement du transfert échoué');
  }
}

export function getTreasuryKey(): string {
  return process.env.LNBITS_TREASURY_KEY ?? '';
}
