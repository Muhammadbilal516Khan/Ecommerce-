"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.GET = GET;
exports.POST = POST;
exports.PATCH = PATCH;
exports.DELETE = DELETE;
const http_1 = require("../http.js");
const auth_1 = require("../lib/auth.js");
const store_1 = require("../lib/store.js");
exports.dynamic = 'force-dynamic';
async function GET() {
    const auth = await (0, auth_1.requireRole)(['CUSTOMER']);
    if (!auth.ok)
        return auth.response;
    const db = (0, store_1.readDb)();
    const customer = db.customers.find((c) => c.id === auth.user.id);
    if (!customer) {
        return http_1.NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
    }
    return http_1.NextResponse.json({ addresses: customer.addresses || [] });
}
async function POST(req) {
    const auth = await (0, auth_1.requireRole)(['CUSTOMER']);
    if (!auth.ok)
        return auth.response;
    const body = await req.json().catch(() => ({}));
    const recipientName = String(body.recipientName || '').trim();
    const phone = String(body.phone || '').trim();
    const addressLine = String(body.addressLine || '').trim();
    const city = String(body.city || '').trim();
    const area = String(body.area || '').trim();
    if (!recipientName || !phone || !addressLine || !city || !area) {
        return http_1.NextResponse.json({ error: 'Recipient name, phone, address line, city, and area are required.' }, { status: 400 });
    }
    const db = (0, store_1.readDb)();
    const customer = db.customers.find((c) => c.id === auth.user.id);
    if (!customer) {
        return http_1.NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
    }
    const isDefault = Boolean(body.isDefault) || customer.addresses.length === 0;
    if (isDefault) {
        customer.addresses.forEach((a) => {
            a.isDefault = false;
        });
    }
    const newAddress = {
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
    (0, store_1.writeDb)(db);
    return http_1.NextResponse.json({ address: newAddress, addresses: customer.addresses }, { status: 201 });
}
async function PATCH(req) {
    const auth = await (0, auth_1.requireRole)(['CUSTOMER']);
    if (!auth.ok)
        return auth.response;
    const body = await req.json().catch(() => ({}));
    const addressId = String(body.addressId || '');
    if (!addressId) {
        return http_1.NextResponse.json({ error: 'addressId is required.' }, { status: 400 });
    }
    const db = (0, store_1.readDb)();
    const customer = db.customers.find((c) => c.id === auth.user.id);
    if (!customer) {
        return http_1.NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
    }
    const addr = customer.addresses.find((a) => a.id === addressId);
    if (!addr) {
        return http_1.NextResponse.json({ error: 'Address not found.' }, { status: 404 });
    }
    if (typeof body.label === 'string' && body.label.trim())
        addr.label = body.label.trim();
    if (typeof body.recipientName === 'string' && body.recipientName.trim())
        addr.recipientName = body.recipientName.trim();
    if (typeof body.phone === 'string' && body.phone.trim())
        addr.phone = body.phone.trim();
    if (typeof body.addressLine === 'string' && body.addressLine.trim())
        addr.addressLine = body.addressLine.trim();
    if (typeof body.city === 'string' && body.city.trim())
        addr.city = body.city.trim();
    if (typeof body.area === 'string' && body.area.trim())
        addr.area = body.area.trim();
    if (typeof body.deliveryNotes === 'string')
        addr.deliveryNotes = body.deliveryNotes.trim();
    if (body.isDefault) {
        customer.addresses.forEach((a) => {
            a.isDefault = a.id === addressId;
        });
    }
    (0, store_1.writeDb)(db);
    return http_1.NextResponse.json({ address: addr, addresses: customer.addresses });
}
async function DELETE(req) {
    const auth = await (0, auth_1.requireRole)(['CUSTOMER']);
    if (!auth.ok)
        return auth.response;
    const { searchParams } = new URL(req.url);
    const addressId = searchParams.get('addressId');
    if (!addressId) {
        return http_1.NextResponse.json({ error: 'addressId is required.' }, { status: 400 });
    }
    const db = (0, store_1.readDb)();
    const customer = db.customers.find((c) => c.id === auth.user.id);
    if (!customer) {
        return http_1.NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
    }
    customer.addresses = customer.addresses.filter((a) => a.id !== addressId);
    if (customer.addresses.length > 0 && !customer.addresses.some((a) => a.isDefault)) {
        customer.addresses[0].isDefault = true;
    }
    (0, store_1.writeDb)(db);
    return http_1.NextResponse.json({ addresses: customer.addresses });
}
