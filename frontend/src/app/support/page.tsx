'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MessageSquare, Phone, Mail, CheckCircle2 } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

function SupportContent() {
  const searchParams = useSearchParams();
  const { data } = useStore();

  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/support', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderNumber: orderNumber.trim() || undefined,
        customerName,
        customerContact,
        subject,
        message,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      setSubmittedTicket(json.ticket.ticketNumber);
      setSubject('');
      setMessage('');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#1a1713]">Customer Support & Contact Us</h1>
        <p className="text-sm text-[#6f675c] mt-1">
          Link a question, complaint, or return inquiry directly to your order number.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
        <div className="bg-white p-4 rounded-2xl border border-[#e6dfd2] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#dceceb] text-[#0b6658] flex items-center justify-center shrink-0">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#6f675c]">Phone / WhatsApp</p>
            <p className="font-bold text-[#1a1713]">{data?.settings.supportPhone || '+92-300-1112233'}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#e6dfd2] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#eadfcb] text-[#1a1713] flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#6f675c]">Email Support</p>
            <p className="font-bold text-[#1a1713]">{data?.settings.supportEmail || 'support@omnimart.pk'}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#e6dfd2] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#f5e7cd] text-[#8a5d1c] flex items-center justify-center shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#6f675c]">Notification Channels</p>
            <p className="font-bold text-[#1a1713] uppercase text-xs">
              {data?.settings.enabledNotificationChannels.join(' • ') || 'SMS • EMAIL • WHATSAPP'}
            </p>
          </div>
        </div>
      </div>

      {submittedTicket && (
        <div className="bg-[#dceceb] border border-[#b8d8d6] rounded-2xl p-4 flex items-center gap-3 text-sm text-[#1a1713]">
          <CheckCircle2 className="w-5 h-5 text-[#0b6658] shrink-0" />
          <span>
            Support ticket <strong>{submittedTicket}</strong> created! Our Support Worker team will review and respond via your contact channel.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-4">
        <h2 className="font-bold text-lg text-[#1a1713]">Send a Support Message</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-[#3f3930] block mb-1">Your Name *</label>
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2.5 text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#3f3930] block mb-1">Phone or Email *</label>
            <input
              required
              value={customerContact}
              onChange={(e) => setCustomerContact(e.target.value)}
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2.5 text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#3f3930] block mb-1">Order Number (Optional)</label>
            <input
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. ORD-1001"
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2.5 text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#3f3930] block mb-1">Subject *</label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Delivery timing, missing item, refund..."
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2.5 text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-[#3f3930] block mb-1">Message / Complaint Details *</label>
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2.5 text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="bg-[#0b6658] hover:bg-[#085247] text-white font-semibold px-6 py-3 rounded-full text-sm transition"
        >
          Submit Support Request
        </button>
      </form>
    </div>
  );
}

export default function SupportPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto px-4 py-12 text-[#6f675c]">Loading support...</div>}>
      <SupportContent />
    </Suspense>
  );
}
