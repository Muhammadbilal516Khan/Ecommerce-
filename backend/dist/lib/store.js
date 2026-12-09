"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.readDb = readDb;
exports.writeDb = writeDb;
exports.appendAuditLog = appendAuditLog;
exports.placeOrderAtomic = placeOrderAtomic;
exports.transitionOrderStatus = transitionOrderStatus;
exports.updatePickingItem = updatePickingItem;
exports.validateCouponForCart = validateCouponForCart;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const seed_1 = require("./seed");
const colors_1 = require("./colors");
const DATA_DIR = path_1.default.join(process.cwd(), 'data');
const DB_PATH = path_1.default.join(DATA_DIR, 'db.json');
function ensureDbFile() {
    if (!fs_1.default.existsSync(DATA_DIR)) {
        fs_1.default.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs_1.default.existsSync(DB_PATH)) {
        const initial = (0, seed_1.createInitialSeed)();
        fs_1.default.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
        return initial;
    }
    try {
        const raw = fs_1.default.readFileSync(DB_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        let changed = false;
        if (!Array.isArray(parsed.sessions)) {
            parsed.sessions = [];
            changed = true;
        }
        if (!Array.isArray(parsed.passwordResetRequests)) {
            parsed.passwordResetRequests = [];
            changed = true;
        }
        if (!Array.isArray(parsed.customers)) {
            parsed.customers = [];
            changed = true;
        }
        for (const staff of parsed.staffAccounts || []) {
            if (!staff.mainRole) {
                staff.mainRole = staff.role === 'admin' ? 'ADMIN' : 'WORKER';
                changed = true;
            }
            if (staff.role !== 'admin' && !staff.position) {
                staff.position = staff.role;
                changed = true;
            }
            if (!staff.username && staff.email) {
                staff.username = staff.email.split('@')[0];
                changed = true;
            }
        }
        for (const cust of parsed.customers || []) {
            if (!cust.mainRole) {
                cust.mainRole = 'CUSTOMER';
                changed = true;
            }
            if (cust.isActive === undefined) {
                cust.isActive = true;
                changed = true;
            }
            if (!Array.isArray(cust.cart)) {
                cust.cart = [];
                changed = true;
            }
        }
        for (const product of parsed.products || []) {
            if (!Array.isArray(product.photos)) {
                product.photos = [];
                changed = true;
            }
            for (const variant of product.variants || []) {
                if (!Array.isArray(variant.images)) {
                    variant.images = [];
                    changed = true;
                }
                if (!variant.colorHex && variant.color) {
                    variant.colorHex = (0, colors_1.inferColorHex)(variant.color);
                    if (variant.colorHex)
                        changed = true;
                }
            }
        }
        if (changed)
            fs_1.default.writeFileSync(DB_PATH, JSON.stringify(parsed, null, 2), 'utf-8');
        return parsed;
    }
    catch {
        const fallback = (0, seed_1.createInitialSeed)();
        fs_1.default.writeFileSync(DB_PATH, JSON.stringify(fallback, null, 2), 'utf-8');
        return fallback;
    }
}
function readDb() {
    return ensureDbFile();
}
function writeDb(state) {
    if (!fs_1.default.existsSync(DATA_DIR)) {
        fs_1.default.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs_1.default.writeFileSync(DB_PATH, JSON.stringify(state, null, 2), 'utf-8');
}
function appendAuditLog(db, actorName, actorRole, action, entityType, entityId, details) {
    const entry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actorName,
        actorRole,
        action,
        entityType,
        entityId,
        details,
        createdAt: new Date().toISOString(),
    };
    db.auditLogs.unshift(entry);
}
function placeOrderAtomic(input) {
    const db = readDb();
    if (!input.items.length) {
        return { ok: false, error: 'Your cart is empty.' };
    }
    const zone = db.deliveryZones.find((z) => z.isActive && z.city === input.city && z.area === input.area);
    if (!zone) {
        return { ok: false, error: `Sorry, we do not currently deliver to ${input.area}, ${input.city}.` };
    }
    if (!db.settings.enabledPaymentMethods.includes(input.paymentMethod)) {
        return { ok: false, error: 'Selected payment method is currently disabled.' };
    }
    // Validate stock & build snapshots
    const validatedItems = [];
    for (const reqItem of input.items) {
        const product = db.products.find((p) => p.id === reqItem.productId);
        if (!product || product.status !== 'active') {
            return { ok: false, error: 'One of the selected products is no longer available.' };
        }
        const variant = product.variants.find((v) => v.id === reqItem.variantId);
        if (!variant || variant.status !== 'active') {
            return { ok: false, error: `Selected option for ${product.name} is currently unavailable.` };
        }
        const availableStock = variant.stockQty - variant.reservedQty;
        if (reqItem.quantity <= 0 || availableStock < reqItem.quantity) {
            return {
                ok: false,
                error: `Insufficient stock for ${product.name} (${variant.title}). Available: ${Math.max(0, availableStock)}.`,
            };
        }
        const department = db.departments.find((d) => d.id === product.departmentId);
        if (!department) {
            return { ok: false, error: `Department missing for ${product.name}.` };
        }
        const unitPrice = variant.salePrice ?? variant.price;
        validatedItems.push({ product, variant, department, quantity: reqItem.quantity, unitPrice });
    }
    const subtotal = validatedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    // Promo validation
    let discountAmount = 0;
    let appliedPromo;
    if (input.promoCode?.trim()) {
        const coupon = db.coupons.find((c) => c.isActive && c.code.toUpperCase() === input.promoCode.trim().toUpperCase());
        if (!coupon) {
            return { ok: false, error: `Promo code "${input.promoCode}" is invalid or expired.` };
        }
        if (subtotal < coupon.minOrderAmount) {
            return {
                ok: false,
                error: `Promo code ${coupon.code} requires a minimum subtotal of ${db.settings.currency} ${coupon.minOrderAmount}.`,
            };
        }
        const eligibleSubtotal = validatedItems
            .filter((i) => i.product.promoEligible)
            .reduce((s, i) => s + i.unitPrice * i.quantity, 0);
        if (coupon.discountType === 'percent') {
            discountAmount = Math.round((eligibleSubtotal * coupon.discountValue) / 100);
            if (coupon.maxDiscount)
                discountAmount = Math.min(discountAmount, coupon.maxDiscount);
        }
        else {
            discountAmount = Math.min(eligibleSubtotal, coupon.discountValue);
        }
        appliedPromo = coupon.code;
    }
    const deliveryFee = subtotal >= zone.freeDeliveryThreshold ? 0 : zone.deliveryCharge;
    const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee);
    // Reserve stock atomically
    for (const item of validatedItems) {
        item.variant.reservedQty += item.quantity;
        if (item.variant.stockQty - item.variant.reservedQty <= 0) {
            item.variant.status = 'unavailable';
        }
    }
    // Split shipments by deliveryType (grocery vs standard vs special)
    const now = new Date().toISOString();
    const orderSeq = 1001 + db.orders.length;
    const orderNumber = `ORD-${orderSeq}`;
    const orderId = `ord-${Date.now()}`;
    const groupedByDeliveryType = new Map();
    for (const item of validatedItems) {
        const key = item.department.deliveryType;
        const list = groupedByDeliveryType.get(key) ?? [];
        list.push(item);
        groupedByDeliveryType.set(key, list);
    }
    const shipments = [];
    const orderItems = [];
    let shipIdx = 1;
    for (const [deliveryType, groupItems] of groupedByDeliveryType.entries()) {
        const shipmentId = `shp-${orderNumber}-${shipIdx}`;
        const deptNames = Array.from(new Set(groupItems.map((g) => g.department.name))).join(' & ');
        const estimatedArrival = deliveryType === 'grocery'
            ? `Today (${zone.estimatedMinutesMin}-${zone.estimatedMinutesMax} mins)`
            : deliveryType === 'special'
                ? '1-2 Business Days (Protected Handling)'
                : 'Tomorrow 10 AM - 6 PM';
        shipments.push({
            id: shipmentId,
            shipmentNumber: `${orderNumber}-P${shipIdx}`,
            departmentGroup: deptNames,
            deliveryType: deliveryType,
            estimatedArrival,
            parcelCount: 1,
            specialHandlingNotes: deliveryType === 'grocery'
                ? 'Verify freshness, expiry and chilled storage.'
                : deliveryType === 'special'
                    ? 'Special handling / fragile protective seal.'
                    : undefined,
            shipmentStatus: 'new',
            deliverySequence: shipIdx,
        });
        for (const gi of groupItems) {
            orderItems.push({
                id: `oi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                shipmentId,
                productId: gi.product.id,
                variantId: gi.variant.id,
                departmentId: gi.department.id,
                productNameSnapshot: gi.product.name,
                variantTitleSnapshot: gi.variant.title,
                skuSnapshot: gi.variant.variantCode,
                unitSnapshot: gi.variant.unit,
                sizeSnapshot: gi.variant.size,
                colorSnapshot: gi.variant.color,
                unitPriceSnapshot: gi.unitPrice,
                quantity: gi.quantity,
                lineTotal: gi.unitPrice * gi.quantity,
                pickingStatus: 'pending',
            });
        }
        shipIdx += 1;
    }
    const orderWorker = db.staffAccounts.find((s) => s.role === 'order_worker' && s.isActive);
    const pickerWorker = db.staffAccounts.find((s) => s.role === 'picker_packer' && s.isActive);
    const deliveryWorker = db.staffAccounts.find((s) => s.role === 'delivery_worker' && s.isActive);
    const newOrder = {
        id: orderId,
        orderNumber,
        customerId: input.customerId ?? null,
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        customerEmail: input.customerEmail?.trim() || undefined,
        deliveryAddress: input.deliveryAddress.trim(),
        city: input.city,
        area: input.area,
        deliveryInstructions: input.deliveryInstructions?.trim() || undefined,
        deliverySlotLabel: input.deliverySlotLabel,
        subtotal,
        discountAmount,
        deliveryFee,
        totalAmount,
        promoCode: appliedPromo,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentMethod === 'card' || input.paymentMethod === 'mobile_wallet' ? 'paid' : 'pending',
        orderStatus: 'new',
        grocerySubstitutionPref: input.grocerySubstitutionPref,
        assignedOrderWorkerId: orderWorker?.id,
        assignedPickerId: pickerWorker?.id,
        assignedDeliveryWorkerId: deliveryWorker?.id,
        shipments,
        items: orderItems,
        statusHistory: [
            {
                id: `hist-${Date.now()}`,
                fromStatus: null,
                toStatus: 'new',
                note: `Order placed (${shipments.length} ${shipments.length > 1 ? 'split shipments' : 'shipment'}). Inventory reserved.`,
                changedBy: input.customerName.trim(),
                changedByRole: 'customer',
                createdAt: now,
            },
        ],
        codCollection: input.paymentMethod === 'cod'
            ? {
                expectedAmount: totalAmount,
                collectedAmount: 0,
                handedOverAmount: 0,
            }
            : undefined,
        createdAt: now,
        updatedAt: now,
    };
    db.orders.unshift(newOrder);
    if (input.customerId) {
        const customer = db.customers.find((c) => c.id === input.customerId);
        if (customer) {
            customer.cart = [];
        }
    }
    // Send configured notifications
    for (const channel of db.settings.enabledNotificationChannels) {
        const recipient = channel === 'email' ? input.customerEmail || 'no-email@guest' : input.customerPhone;
        const failed = channel === 'email' && !input.customerEmail;
        db.notifications.unshift({
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            orderNumber,
            channel,
            eventType: 'order_placed',
            recipient,
            messageBody: `Order ${orderNumber} received! Total: ${db.settings.currency} ${totalAmount.toLocaleString()}.`,
            status: failed ? 'failed' : 'sent',
            errorMessage: failed ? 'Customer email not provided on guest checkout' : undefined,
            createdAt: now,
        });
    }
    writeDb(db);
    return { ok: true, order: newOrder };
}
function transitionOrderStatus(orderId, nextStatus, actorName, actorRole, note, internalNote) {
    const db = readDb();
    const order = db.orders.find((o) => o.id === orderId || o.orderNumber === orderId);
    if (!order)
        return { ok: false, error: 'Order not found.' };
    const prevStatus = order.orderStatus;
    if (prevStatus === nextStatus) {
        return { ok: true, order };
    }
    // Handle stock release when cancelled before delivery
    if (nextStatus === 'cancelled' && !['delivered', 'cancelled', 'returned'].includes(prevStatus)) {
        for (const item of order.items) {
            const product = db.products.find((p) => p.id === item.productId);
            const variant = product?.variants.find((v) => v.id === item.variantId);
            if (variant) {
                if (['new', 'confirmed', 'picking'].includes(prevStatus)) {
                    variant.reservedQty = Math.max(0, variant.reservedQty - item.quantity);
                }
                else {
                    variant.stockQty += item.quantity;
                }
                if (variant.stockQty - variant.reservedQty > 0 && variant.status === 'unavailable') {
                    variant.status = 'active';
                }
            }
        }
    }
    // Commit stock deduction when packed/shipped
    if (nextStatus === 'packed' && ['new', 'confirmed', 'picking'].includes(prevStatus)) {
        for (const item of order.items) {
            const product = db.products.find((p) => p.id === item.productId);
            const variant = product?.variants.find((v) => v.id === item.variantId);
            if (variant && variant.reservedQty >= item.quantity) {
                variant.reservedQty -= item.quantity;
                variant.stockQty = Math.max(0, variant.stockQty - item.quantity);
            }
        }
    }
    order.orderStatus = nextStatus;
    order.updatedAt = new Date().toISOString();
    order.shipments.forEach((s) => {
        s.shipmentStatus = nextStatus;
    });
    order.statusHistory.push({
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        fromStatus: prevStatus,
        toStatus: nextStatus,
        note,
        internalNote,
        changedBy: actorName,
        changedByRole: actorRole,
        createdAt: new Date().toISOString(),
    });
    appendAuditLog(db, actorName, actorRole, 'ORDER_STATUS_UPDATE', 'order', order.orderNumber, `${prevStatus} -> ${nextStatus}: ${note}`);
    // Queue notification
    db.notifications.unshift({
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        orderNumber: order.orderNumber,
        channel: 'whatsapp',
        eventType: `order_${nextStatus}`,
        recipient: order.customerPhone,
        messageBody: `Update for ${order.orderNumber}: Status is now ${nextStatus.toUpperCase()}. ${note}`,
        status: 'sent',
        createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return { ok: true, order };
}
function updatePickingItem(orderId, itemId, pickingStatus, pickingNote, actorName) {
    const db = readDb();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order)
        return { ok: false, error: 'Order not found.' };
    const item = order.items.find((i) => i.id === itemId);
    if (!item)
        return { ok: false, error: 'Order item not found.' };
    item.pickingStatus = pickingStatus;
    item.pickingNote = pickingNote;
    order.updatedAt = new Date().toISOString();
    appendAuditLog(db, actorName, 'picker_packer', 'PICKING_ITEM_UPDATE', 'order_item', item.skuSnapshot, `${order.orderNumber}: marked ${pickingStatus}${pickingNote ? ` (${pickingNote})` : ''}`);
    writeDb(db);
    return { ok: true, order };
}
function validateCouponForCart(code, items) {
    const db = readDb();
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
        return { ok: false, error: 'Enter a coupon code.' };
    }
    const coupon = db.coupons.find((c) => c.isActive && c.code.toUpperCase() === normalized);
    if (!coupon) {
        return { ok: false, error: `Promo code "${code}" is invalid or expired.` };
    }
    let subtotal = 0;
    let eligibleSubtotal = 0;
    for (const item of items) {
        const product = db.products.find((p) => p.id === item.productId && p.status === 'active');
        const variant = product?.variants.find((v) => v.id === item.variantId && v.status === 'active');
        if (!product || !variant)
            continue;
        const qty = Math.max(0, Math.floor(Number(item.quantity || 0)));
        const line = (variant.salePrice ?? variant.price) * qty;
        subtotal += line;
        if (product.promoEligible) {
            eligibleSubtotal += line;
        }
    }
    if (subtotal < coupon.minOrderAmount) {
        return {
            ok: false,
            error: `Promo code ${coupon.code} requires a minimum subtotal of ${db.settings.currency} ${coupon.minOrderAmount}.`,
        };
    }
    let discountAmount = 0;
    if (coupon.discountType === 'percent') {
        discountAmount = Math.round((eligibleSubtotal * coupon.discountValue) / 100);
        if (coupon.maxDiscount)
            discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    }
    else {
        discountAmount = Math.min(eligibleSubtotal, coupon.discountValue);
    }
    return {
        ok: true,
        code: coupon.code,
        discountAmount,
        subtotal,
        eligibleSubtotal,
    };
}
