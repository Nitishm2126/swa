import { constantTimeEqual, signHmacHex } from './hmac';

export function getRazorpayConfig(): {
  keyId: string;
  keySecret: string;
  webhookSecret: string | null;
} | null {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (
    !keyId ||
    !keySecret ||
    keyId.includes('your_key_id') ||
    keySecret.includes('your_razorpay_key_secret')
  ) {
    return null;
  }
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  return {
    keyId,
    keySecret,
    webhookSecret:
      webhookSecret && !webhookSecret.includes('your_razorpay_webhook_secret')
        ? webhookSecret
        : null,
  };
}

export function isRazorpayConfigured(): boolean {
  return getRazorpayConfig() !== null;
}

/**
 * Verifies Razorpay Checkout callback signature:
 *   HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, key_secret)
 */
export async function verifyRazorpayPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  keySecret: string,
): Promise<boolean> {
  if (!orderId || !paymentId || !signature) return false;
  const expected = await signHmacHex(`${orderId}|${paymentId}`, keySecret);
  return constantTimeEqual(expected, signature.toLowerCase());
}

/**
 * Verifies Razorpay Webhook signature against the exact raw request body.
 */
export async function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string,
  webhookSecret: string,
): Promise<boolean> {
  if (!rawBody || !signatureHeader || !webhookSecret) return false;
  const expected = await signHmacHex(rawBody, webhookSecret);
  return constantTimeEqual(expected, signatureHeader.toLowerCase());
}

export interface RazorpayOrderResult {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

/**
 * Creates a Razorpay order via REST API (fetch-based, Workers-native).
 * Amount MUST come strictly from server DB in integer paise.
 */
export async function createRazorpayOrder(params: {
  keyId: string;
  keySecret: string;
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ ok: true; order: RazorpayOrderResult } | { ok: false; error: string }> {
  const auth = btoa(`${params.keyId}:${params.keySecret}`);
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: 'INR',
      receipt: params.receipt.slice(0, 40),
      notes: params.notes ?? {},
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    return { ok: false, error: `Razorpay order creation failed (${response.status}): ${errText}` };
  }

  const order = (await response.json()) as RazorpayOrderResult;
  return { ok: true, order };
}
