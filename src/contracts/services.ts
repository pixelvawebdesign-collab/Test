import type {
  AccessoryCompatibility,
  DeviceModel,
  Product,
  ProductBrand,
  ProductCategory,
} from "@/types/product";
import type { PageRequest, PageResult } from "@/contracts/api";

/** Domain-facing read contract. The UI should depend on this, not fixture arrays. */
export interface CatalogQuery extends PageRequest {
  search?: string;
  category?: ProductCategory;
  brand?: ProductBrand;
}

export interface CatalogRepository {
  list(query?: CatalogQuery): Promise<PageResult<Product>>;
  getBySlug(slug: string): Promise<Product | null>;
  listDeviceModels(): Promise<readonly DeviceModel[]>;
  getVerifiedAccessoriesForDevice(deviceId: string): Promise<readonly {
    product: Product;
    compatibility: AccessoryCompatibility;
  }[]>;
}

export interface CustomerProfile {
  id: string;
  displayName: string;
  email: string;
}

export interface AuthSession {
  accessToken: string;
  expiresAt: string;
  customer: CustomerProfile;
}

/**
 * Future authenticated service boundary. No local/mock implementation is
 * provided: the current sign-in screen must never imply real authentication.
 */
export interface AuthGateway {
  getSession(signal?: AbortSignal): Promise<AuthSession | null>;
  signIn(input: { email: string; password: string }, signal?: AbortSignal): Promise<AuthSession>;
  signOut(signal?: AbortSignal): Promise<void>;
}

export interface CustomerProfileGateway {
  getProfile(signal?: AbortSignal): Promise<CustomerProfile>;
  updateProfile(input: Pick<CustomerProfile, "displayName">, signal?: AbortSignal): Promise<CustomerProfile>;
}

export interface AddressInput {
  recipient: string;
  phone: string;
  province: string;
  city: string;
  postalCode: string;
  addressLine: string;
}

export interface CustomerAddress extends AddressInput {
  id: string;
  isDefault: boolean;
}

export interface AddressBookGateway {
  list(signal?: AbortSignal): Promise<readonly CustomerAddress[]>;
  create(input: AddressInput, signal?: AbortSignal): Promise<CustomerAddress>;
  update(id: string, input: AddressInput, signal?: AbortSignal): Promise<CustomerAddress>;
  remove(id: string, signal?: AbortSignal): Promise<void>;
}

export type OrderStatus =
  | "pending"
  | "awaiting-payment"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export interface OrderLine {
  productId: string;
  sku: string | null;
  title: string;
  quantity: number;
  unitPriceToman: number;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  currency: "IRR_TOMAN";
  subtotalToman: number;
  shippingToman: number;
  totalToman: number;
  lines: readonly OrderLine[];
  createdAt: string;
}

export interface OrderGateway {
  list(signal?: AbortSignal): Promise<readonly CustomerOrder[]>;
  getById(orderId: string, signal?: AbortSignal): Promise<CustomerOrder | null>;
}

export interface CheckoutDraft {
  addressId: string;
  lines: readonly { productId: string; variantId?: string; color?: string; quantity: number }[];
}

export interface CheckoutQuote {
  quoteId: string;
  currency: "IRR_TOMAN";
  subtotalToman: number;
  shippingToman: number;
  totalToman: number;
  expiresAt: string;
}

/** Server must re-price and re-check stock; client totals are never authoritative. */
export interface CheckoutGateway {
  createQuote(input: CheckoutDraft, signal?: AbortSignal): Promise<CheckoutQuote>;
}

export interface PaymentSession {
  paymentSessionId: string;
  redirectUrl: string;
  expiresAt: string;
}

/** Interface only. Do not instantiate until a provider and server flow are approved. */
export interface PaymentGateway {
  createSession(input: { quoteId: string; returnUrl: string }, idempotencyKey: string, signal?: AbortSignal): Promise<PaymentSession>;
}
