import type { ApiRequestPath, ApiResponse, ApiTransport } from "@/contracts/api";
import { novaApi } from "./client";

export interface AuthSession { access_token: string; refresh_token: string; expires_at?: number; expires_in?: number; user: { id: string; email?: string }; }
export interface AccountProfile { id: string; display_name: string | null; phone_e164: string | null; }
export interface AccountAddress { id: string; recipient_name: string; phone: string; province: string; city: string; street_address: string; postal_code: string; delivery_instructions: string | null; is_default: boolean; }
export interface AccountOrder { id: string; order_number: string; status: string; subtotal_toman: number; discount_toman: number; shipping_toman: number; total_toman: number; currency: "IRR_TOMAN"; created_at: string; }
export interface AccountCartItem { id: string; product_id: string; variant_id: string; quantity: number; products: { name: string; slug: string; brand: string; category: string }; product_variants: { title: string; sku: string }; }
export interface AccountCart { cart: { id: string; status: string; updated_at: string } | null; items: AccountCartItem[]; }
export interface GuestCartMergeItem { slug: string; variant_sku?: string | null; variant_label?: string | null; quantity: number; }
export interface GuestCartMergeResult { merged_count: number; rejected_count: number; results: Array<{ index: number; status: "merged" | "rejected"; reason?: string }>; }
export class AccountApiError extends Error { constructor(message: string, readonly code: string = "INTERNAL") { super(message); this.name = "AccountApiError"; } }
function unwrap<T>(result: ApiResponse<T>): T { if ("error" in result) throw new AccountApiError(result.error.message, result.error.code); return result.data; }
function auth(token?: string) { return token ? { authorization: "Bearer " + token } : undefined; }
function apiPath(value: string): ApiRequestPath { return value as ApiRequestPath; }

export class AccountRepository {
  constructor(private readonly transport: ApiTransport = novaApi) {}
  async signup(email: string, password: string) { return unwrap(await this.transport.request<{ user?: AuthSession["user"]; access_token?: string; refresh_token?: string }>("/api/v1/auth/signup", { method: "POST", body: { email, password } })); }
  async login(email: string, password: string) { return unwrap(await this.transport.request<AuthSession>("/api/v1/auth/login", { method: "POST", body: { email, password } })); }
  async refresh(refresh_token: string) { return unwrap(await this.transport.request<AuthSession>("/api/v1/auth/refresh", { method: "POST", body: { refresh_token } })); }
  async recover(email: string) { return unwrap(await this.transport.request<{ accepted: boolean }>("/api/v1/auth/recover", { method: "POST", body: { email } })); }
  async logout(token: string) { return unwrap(await this.transport.request<{ signedOut: boolean }>("/api/v1/auth/logout", { method: "POST", headers: auth(token) })); }
  async currentUser(token: string) { return unwrap(await this.transport.request<AuthSession["user"]>("/api/v1/auth/user", { headers: auth(token) })); }
  async updatePassword(token: string, password: string) { return unwrap(await this.transport.request<{ updated: boolean }>("/api/v1/auth/password", { method: "PATCH", body: { password }, headers: auth(token) })); }
  async profile(token: string) { return unwrap(await this.transport.request<AccountProfile>("/api/v1/account/profile", { headers: auth(token) })); }
  async updateProfile(token: string, value: Partial<Pick<AccountProfile, "display_name" | "phone_e164">>) { return unwrap(await this.transport.request<AccountProfile>("/api/v1/account/profile", { method: "PATCH", body: value, headers: auth(token) })); }
  async addresses(token: string) { return unwrap(await this.transport.request<{ items: AccountAddress[] }>("/api/v1/account/addresses", { headers: auth(token) })); }
  async addAddress(token: string, value: Omit<AccountAddress, "id" | "is_default"> & { is_default?: boolean }) { return unwrap(await this.transport.request<AccountAddress>("/api/v1/account/addresses", { method: "POST", body: value, headers: auth(token) })); }
  async updateAddress(token: string, id: string, value: Partial<Omit<AccountAddress, "id">>) { return unwrap(await this.transport.request<AccountAddress>(apiPath("/api/v1/account/addresses/" + id), { method: "PATCH", body: value, headers: auth(token) })); }
  async deleteAddress(token: string, id: string) { return unwrap(await this.transport.request<{ deleted: boolean }>(apiPath("/api/v1/account/addresses/" + id), { method: "DELETE", headers: auth(token) })); }
  async setDefaultAddress(token: string, id: string) { return unwrap(await this.transport.request<{ id: string; is_default: boolean }>(apiPath("/api/v1/account/addresses/" + id + "/default"), { method: "POST", headers: auth(token) })); }
  async cart(token: string) { return unwrap(await this.transport.request<AccountCart>("/api/v1/account/cart", { headers: auth(token) })); }
  async mergeGuestCart(token: string, items: GuestCartMergeItem[], idempotencyKey: string) {
    return unwrap(await this.transport.request<GuestCartMergeResult>("/api/v1/account/cart/merge", {
      method: "POST", body: { items }, headers: auth(token), idempotencyKey,
    }));
  }
  async addCartItem(token: string, product_id: string, variant_id: string, quantity: number) { return unwrap(await this.transport.request<AccountCartItem>("/api/v1/account/cart/items", { method: "POST", body: { product_id, variant_id, quantity }, headers: auth(token) })); }
  async updateCartItem(token: string, id: string, quantity: number) { return unwrap(await this.transport.request<AccountCartItem>(apiPath("/api/v1/account/cart/items/" + id), { method: "PATCH", body: { quantity }, headers: auth(token) })); }
  async removeCartItem(token: string, id: string) { return unwrap(await this.transport.request<{ deleted: boolean }>(apiPath("/api/v1/account/cart/items/" + id), { method: "DELETE", headers: auth(token) })); }
  async orders(token: string) { return unwrap(await this.transport.request<{ items: AccountOrder[] }>("/api/v1/account/orders", { headers: auth(token) })); }
  async order(token: string, id: string) { return unwrap(await this.transport.request<AccountOrder & { order_items: Array<{ sku_snapshot: string; product_snapshot: Record<string, unknown>; quantity: number; line_total_toman: number }>; address_snapshot: Record<string, unknown> }>(apiPath("/api/v1/account/orders/" + id), { headers: auth(token) })); }
  async checkout(token: string, address_id: string, idempotencyKey: string) { return unwrap(await this.transport.request<{ order_id: string; order_number: string; status: string; total_toman: number }>("/api/v1/account/checkout", { method: "POST", body: { address_id }, headers: auth(token), idempotencyKey })); }
}
export const accountApi = new AccountRepository();
