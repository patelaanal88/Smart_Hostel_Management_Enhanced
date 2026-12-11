import type { PaymentItem } from '../services/contracts.ts';

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export function receiptHtml(payment: PaymentItem, demonstration: boolean) {
  if (payment.status !== 'SUCCESSFUL' || !Number.isFinite(payment.amount)) {
    throw new Error('A receipt is available only for a verified payment.');
  }
  const fields = [
    ['Transaction reference', payment.transactionId || 'Unavailable'],
    ['Payment date', payment.paymentDate || 'Unavailable'],
    ['Recorded amount', new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(payment.amount)],
    ['Verification', 'Verified'],
  ];
  const rows = fields.map(([label, value]) => `<tr><th>${label}</th><td>${escapeHtml(value)}</td></tr>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Smart Hostel payment receipt</title>
  <style>body{font:16px sans-serif;margin:48px;color:#18233c}h1{color:#3246a8}
  table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:12px;border-bottom:1px solid #dce3ef}</style>
  </head><body><h1>Smart Hostel payment receipt</h1>
  ${demonstration ? '<p><strong>DEMONSTRATION · SYNTHETIC PAYMENT RECORD</strong></p>' : ''}
  <table>${rows}</table></body></html>`;
}
