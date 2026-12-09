import { NextRequest, NextResponse } from '@/http';
import { requireRole } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireRole(['CUSTOMER']);
  if (!auth.ok) return auth.response;

  const db = readDb();
  const tickets = db.supportTickets.filter((t) => t.customerId === auth.user.id);
  return NextResponse.json({ tickets });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(['CUSTOMER']);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const subject = String(body.subject || '').trim();
  const message = String(body.message || '').trim();
  const orderNumber = typeof body.orderNumber === 'string' ? body.orderNumber.trim() : '';

  if (!subject || !message) {
    return NextResponse.json({ error: 'Subject and message are required.' }, { status: 400 });
  }

  const db = readDb();
  if (orderNumber) {
    const ownsOrder = db.orders.some(
      (o) =>
        o.orderNumber.toLowerCase() === orderNumber.toLowerCase() &&
        o.customerId === auth.user.id
    );
    if (!ownsOrder) {
      return NextResponse.json({ error: 'Referenced order does not belong to your account.' }, { status: 403 });
    }
  }

  const supportWorker = db.staffAccounts.find(
    (s) => s.isActive && s.role === 'support_worker'
  );

  const ticket = {
    id: `tkt-${Date.now()}`,
    ticketNumber: `TKT-${501 + db.supportTickets.length}`,
    orderNumber: orderNumber || undefined,
    customerId: auth.user.id,
    customerName: auth.user.fullName,
    customerContact: auth.user.phone || auth.user.email,
    subject,
    message,
    status: 'open' as const,
    assignedSupportWorkerId: supportWorker?.id,
    escalatedToAdmin: false,
    replies: [],
    createdAt: new Date().toISOString(),
  };

  db.supportTickets.unshift(ticket);
  writeDb(db);

  return NextResponse.json({ ticket }, { status: 201 });
}
