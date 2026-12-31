'use client';

import { useState } from 'react';
import { Printer } from 'lucide-react';

export interface PrintableReceiptSnapshot {
  academy_name: string;
  founder_signatory: string;
  address_line1: string;
  address_line2: string;
  phone: string;
  footer_note: string;
  receipt_number: string;
  student_name: string;
  admission_no: string;
  purpose: string;
  paid_on: string;
  amount: number;
  method: string;
  balance_remaining: number;
}

export function ReceiptPrintButton({ snapshot }: { snapshot: PrintableReceiptSnapshot }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-press rounded-md border border-[var(--border-strong)] px-2.5 py-1 font-mono-num text-xs font-semibold hover:bg-[var(--bg-subtle)]"
      >
        View {snapshot.receipt_number}
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Receipt ${snapshot.receipt_number}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div className="animate-modal-in w-full max-w-lg rounded-2xl border-2 border-[var(--brand-blue)] bg-white p-6 text-[#141a23] shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ded8cb] pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold">{snapshot.academy_name}</h2>
            <p className="text-xs text-[#435061]">
              {snapshot.address_line1}, {snapshot.address_line2} &middot; {snapshot.phone}
            </p>
          </div>
          <div className="text-right font-mono-num text-xs">
            <p className="font-semibold">{snapshot.receipt_number}</p>
            <p className="text-[#606d7d]">Paid on {snapshot.paid_on}</p>
          </div>
        </div>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-[#606d7d]">Student</dt>
            <dd className="font-medium">
              {snapshot.student_name} ({snapshot.admission_no})
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#606d7d]">Purpose</dt>
            <dd>{snapshot.purpose}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#606d7d]">Amount Paid ({snapshot.method})</dt>
            <dd className="font-mono-num text-base font-semibold">₹{snapshot.amount}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#606d7d]">Remaining Balance</dt>
            <dd className="font-mono-num">₹{snapshot.balance_remaining}</dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#ded8cb] pt-4 text-xs">
          <span className="text-[#606d7d]">{snapshot.footer_note}</span>
          <span className="font-semibold">Authorized Signatory: {snapshot.founder_signatory}</span>
        </div>
        <div className="mt-4 flex gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#1b4d8e] px-4 text-xs font-semibold text-white"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="inline-flex h-10 items-center rounded-md border border-[#c8c0af] px-4 text-xs font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
