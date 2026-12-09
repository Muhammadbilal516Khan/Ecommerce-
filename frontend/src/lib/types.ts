export type MainRole = 'ADMIN' | 'CUSTOMER' | 'WORKER';

export type WorkerPosition =
  | 'order_worker'
  | 'picker_packer'
  | 'delivery_worker'
  | 'support_worker';

export type UserRole =
  | 'customer'
  | 'admin'
  | 'order_worker'
  | 'picker_packer'
  | 'delivery_worker'
  | 'support_worker'
  | 'seller';

export type ProductStatus = 'active' | 'hidden' | 'unavailable' | 'archived';
export type DepartmentDeliveryType = 'grocery' | 'standard' | 'special';

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'picking'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'failed'
  | 'returned';

export type PaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'partially_refunded'
  | 'refunded';

export type PaymentMethod = 'cod' | 'card' | 'bank_transfer' | 'mobile_wallet';

export type PickingItemStatus =
  | 'pending'
  | 'collected'
  | 'unavailable'
  | 'damaged'
  | 'substituted';

export type GrocerySubstitutionPref = 'substitute' | 'remove' | 'contact';

export interface CustomFieldDef {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select';
}

export interface Department {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  bannerColor: string;
  sortOrder: number;
  isActive: boolean;
  deliveryType: DepartmentDeliveryType;
  returnPolicy: string;
  exchangePolicy: string;
  customFieldSchema: CustomFieldDef[];
}

export interface Category {
  id: string;
  departmentId: string;
  slug: string;
  name: string;
  sortOrder: number;
  isHidden: boolean;
  isArchived: boolean;
}

export interface ProductVariant {
  id: string;
  productId: string;
  variantCode: string;
  title: string;
  size?: string;
  color?: string;
  colorHex?: string;
  images?: string[];
  imageSetVersion?: string;
  storage?: string;
  unit: 'piece' | 'pack' | 'bottle' | 'gram' | 'kg' | 'liter';
  packSize?: string;
  price: number;
  salePrice?: number | null;
  stockQty: number;
  reservedQty: number;
  lowStockThreshold: number;
  status: ProductStatus;
  batchNumber?: string;
  expiryDate?: string;
}

export interface ProductReview {
  id: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Product {
  id: string;
  skuCode: string;
  departmentId: string;
  categoryId: string;
  name: string;
  slug: string;
  brand: string;
  description: string;
  subCategory?: string;
  designDescription?: string;
  mustNotLookLike?: string | string[];
  material?: string;
  basePrice: number;
  salePrice?: number | null;
  status: ProductStatus;
  isFeatured: boolean;
  isNewArrival: boolean;
  promoEligible: boolean;
  popularityScore: number;
  tags: string[];
  searchTerms: string;
  /** @deprecated Legacy seed field. Storefront imagery belongs to each variant's images. */
  photos: string[];
  thumbnail?: string;
  images?: string[];
  customAttributes: Record<string, string>;
  sizeGuideType?: 'clothing' | 'footwear' | null;
  allowSubstitution: boolean;
  weightEstimated: boolean;
  ratingAvg: number;
  ratingCount: number;
  reviews: ProductReview[];
  variants: ProductVariant[];
  createdAt: string;
}

export interface InventoryAdjustment {
  id: string;
  variantId: string;
  productName: string;
  variantTitle: string;
  deltaQty: number;
  previousQty: number;
  newQty: number;
  reason: string;
  adjustedBy: string;
  createdAt: string;
}

export interface DeliveryZone {
  id: string;
  city: string;
  area: string;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  estimatedMinutesMin: number;
  estimatedMinutesMax: number;
  supportsGrocerySameDay: boolean;
  isActive: boolean;
}

export interface DeliverySlot {
  id: string;
  label: string;
  departmentType: DepartmentDeliveryType;
  startTime: string;
  endTime: string;
  maxOrders: number;
  isActive: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number;
  isActive: boolean;
}

export interface StaffAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  mainRole?: MainRole;
  position?: WorkerPosition;
  workerCode?: string;
  username?: string;
  passwordHash?: string;
  isActive: boolean;
  createdAt: string;
}

export interface PersistedCartItem {
  productId: string;
  variantId: string;
  quantity: number;
  size?: string;
  color?: string;
}

export interface CustomerAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  area: string;
  deliveryNotes?: string;
  isDefault: boolean;
}

export interface CustomerAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  mainRole?: 'CUSTOMER';
  isActive?: boolean;
  passwordHash?: string;
  cart?: PersistedCartItem[];
  communicationPrefs: { sms: boolean; email: boolean; whatsapp: boolean };
  addresses: CustomerAddress[];
  wishlistProductIds: string[];
  createdAt?: string;
}

export interface OrderItem {
  id: string;
  shipmentId: string;
  productId: string;
  variantId: string;
  departmentId: string;
  productNameSnapshot: string;
  variantTitleSnapshot: string;
  skuSnapshot: string;
  unitSnapshot: string;
  sizeSnapshot?: string;
  colorSnapshot?: string;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
  pickingStatus: PickingItemStatus;
  pickingNote?: string;
  substitutedVariantTitle?: string;
  actualWeightQty?: number;
}

export interface OrderShipment {
  id: string;
  shipmentNumber: string;
  departmentGroup: string;
  deliveryType: DepartmentDeliveryType;
  estimatedArrival: string;
  courierName?: string;
  trackingRef?: string;
  parcelCount: number;
  specialHandlingNotes?: string;
  shipmentStatus: OrderStatus;
  deliverySequence?: number;
  failedReason?: string;
  followUpNote?: string;
}

export interface OrderStatusEvent {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string;
  internalNote?: string;
  changedBy: string;
  changedByRole: UserRole;
  createdAt: string;
}

export interface CodCollection {
  expectedAmount: number;
  collectedAmount: number;
  handedOverAmount: number;
  handedOverAt?: string;
  reconciledBy?: string;
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  city: string;
  area: string;
  deliveryInstructions?: string;
  deliverySlotLabel?: string;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
  promoCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  grocerySubstitutionPref: GrocerySubstitutionPref;
  assignedOrderWorkerId?: string;
  assignedPickerId?: string;
  assignedDeliveryWorkerId?: string;
  shipments: OrderShipment[];
  items: OrderItem[];
  statusHistory: OrderStatusEvent[];
  codCollection?: CodCollection;
  createdAt: string;
  updatedAt: string;
}

export interface ReturnRequest {
  id: string;
  orderId: string;
  orderNumber: string;
  orderItemId?: string;
  customerId?: string | null;
  itemName: string;
  customerName: string;
  requestType: 'return' | 'exchange' | 'refund' | 'cancellation';
  reason: string;
  decision: 'pending' | 'approved' | 'rejected';
  decisionReason?: string;
  returnToSellableInventory: boolean;
  refundAmount: number;
  refundMethod?: string;
  refundDate?: string;
  handledBy?: string;
  createdAt: string;
}

export interface SupportTicketReply {
  id: string;
  senderName: string;
  senderRole: UserRole;
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  orderNumber?: string;
  customerId?: string | null;
  customerName: string;
  customerContact: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'routed' | 'resolved';
  routedTo?: string;
  assignedSupportWorkerId?: string;
  escalatedToAdmin?: boolean;
  replies?: SupportTicketReply[];
  internalNotes?: string;
  createdAt: string;
}

export interface NotificationLog {
  id: string;
  orderNumber?: string;
  channel: 'sms' | 'email' | 'whatsapp';
  eventType: string;
  recipient: string;
  messageBody: string;
  status: 'sent' | 'failed';
  errorMessage?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  currency: string;
  defaultLanguage: string;
  enabledLanguages: string[];
  enabledPaymentMethods: PaymentMethod[];
  enabledNotificationChannels: ('sms' | 'email' | 'whatsapp')[];
  supportPhone: string;
  supportEmail: string;
  whatsappNumber: string;
  cancellationAllowedUntilStage: OrderStatus;
  heroBanners: {
    id: string;
    title: string;
    subtitle: string;
    ctaText: string;
    ctaHref: string;
    badge: string;
    accent: string;
  }[];
  policies: {
    about: string;
    delivery: string;
    returns: string;
    privacy: string;
    terms: string;
    faqs: { q: string; a: string }[];
  };
}

export interface AuthSession {
  id: string;
  tokenHash: string;
  userId: string;
  mainRole: MainRole;
  role: UserRole;
  position?: WorkerPosition;
  rememberMe: boolean;
  expiresAt: string;
  createdAt: string;
}

export interface PasswordResetRequest {
  id: string;
  email: string;
  accountType: 'customer' | 'staff';
  status: 'pending' | 'completed';
  createdAt: string;
}

export interface DatabaseState {
  departments: Department[];
  categories: Category[];
  products: Product[];
  inventoryAdjustments: InventoryAdjustment[];
  deliveryZones: DeliveryZone[];
  deliverySlots: DeliverySlot[];
  coupons: Coupon[];
  staffAccounts: StaffAccount[];
  customers: CustomerAccount[];
  orders: Order[];
  returnRequests: ReturnRequest[];
  supportTickets: SupportTicket[];
  notifications: NotificationLog[];
  auditLogs: AuditLog[];
  settings: StoreSettings;
  sessions?: AuthSession[];
  passwordResetRequests?: PasswordResetRequest[];
}
