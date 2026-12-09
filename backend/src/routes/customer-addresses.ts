import { NextRequest, NextResponse } from '@/http';
import { requireRole } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/store';
import { CustomerAddress } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireRole(['CUSTOMER']);
  if (!auth.ok) return auth.response;

  const db = readDb();
  const customer = db.customers.find((c) => c.id === auth.user.id);
  if (!customer) {
    return NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
  }
  return NextResponse.json({ addresses: customer.addresses || [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(['CUSTOMER']);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const recipientName = String(body.recipientName || '').trim();
  const phone = String(body.phone || '').trim();
  const addressLine = String(body.addressLine || '').trim();
  const city = String(body.city || '').trim();
  const area = String(body.area || '').trim();

  if (!recipientName || !phone || !addressLine || !city || !area) {
    return NextResponse.json(
      { error: 'Recipient name, phone, address line, city, and area are required.' },
      { status: 400 }
    );
  }

  const db = readDb();
  const customer = db.customers.find((c) => c.id === auth.user.id);
  if (!customer) {
    return NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
  }

  const isDefault = Boolean(body.isDefault) || customer.addresses.length === 0;
  if (isDefault) {
    customer.addresses.forEach((a) => {
      a.isDefault = false;
    });
  }

  const newAddress: CustomerAddress = {
    id: `addr-${Date.now()}`,
    label: String(body.label || 'Home').trim() || 'Home',
    recipientName,
    phone,
    addressLine,
    city,
    area,
    deliveryNotes: typeof body.deliveryNotes === 'string' ? body.deliveryNotes.trim() : undefined,
    isDefault,
  };

  customer.addresses.push(newAddress);
  writeDb(db);

  return NextResponse.json({ address: newAddress, addresses: customer.addresses }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(['CUSTOMER']);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const addressId = String(body.addressId || '');
  if (!addressId) {
    return NextResponse.json({ error: 'addressId is required.' }, { status: 400 });
  }

  const db = readDb();
  const customer = db.customers.find((c) => c.id === auth.user.id);
  if (!customer) {
    return NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
  }

  const addr = customer.addresses.find((a) => a.id === addressId);
  if (!addr) {
    return NextResponse.json({ error: 'Address not found.' }, { status: 404 });
  }

  if (typeof body.label === 'string' && body.label.trim()) addr.label = body.label.trim();
  if (typeof body.recipientName === 'string' && body.recipientName.trim()) addr.recipientName = body.recipientName.trim();
  if (typeof body.phone === 'string' && body.phone.trim()) addr.phone = body.phone.trim();
  if (typeof body.addressLine === 'string' && body.addressLine.trim()) addr.addressLine = body.addressLine.trim();
  if (typeof body.city === 'string' && body.city.trim()) addr.city = body.city.trim();
  if (typeof body.area === 'string' && body.area.trim()) addr.area = body.area.trim();
  if (typeof body.deliveryNotes === 'string') addr.deliveryNotes = body.deliveryNotes.trim();
  if (body.isDefault) {
    customer.addresses.forEach((a) => {
      a.isDefault = a.id === addressId;
    });
  }

  writeDb(db);
  return NextResponse.json({ address: addr, addresses: customer.addresses });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireRole(['CUSTOMER']);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const addressId = searchParams.get('addressId');
  if (!addressId) {
    return NextResponse.json({ error: 'addressId is required.' }, { status: 400 });
  }

  const db = readDb();
  const customer = db.customers.find((c) => c.id === auth.user.id);
  if (!customer) {
    return NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
  }

  customer.addresses = customer.addresses.filter((a) => a.id !== addressId);
  if (customer.addresses.length > 0 && !customer.addresses.some((a) => a.isDefault)) {
    customer.addresses[0].isDefault = true;
  }
  writeDb(db);

  return NextResponse.json({ addresses: customer.addresses });
}
