import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { getRuntimeConfig } from './runtime-config';

@Injectable({ providedIn: 'root' })
export class StoreApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = getRuntimeConfig().apiBaseUrl;
  private readonly assetBaseUrl = this.baseUrl.replace(/\/api\/?$/, '');

  configuration() {
    return this.http.get(`${this.baseUrl}/configuration/public`);
  }

  catalog(search = '') {
    return this.http.get<{ data: any[] }>(`${this.baseUrl}/products/catalog?search=${encodeURIComponent(search)}`);
  }

  product(id: string) {
    return this.http.get(`${this.baseUrl}/products/catalog/${id}`);
  }

  customerRegister(payload: {
    whatsapp: string;
    firstName?: string;
    lastName?: string;
  }) {
    return this.http.post<{ accessToken: string; customerId: string }>(`${this.baseUrl}/auth/customer/register`, payload);
  }

  customerLogin(payload: { whatsapp: string }) {
    return this.http.post<{ accessToken: string; customerId: string }>(`${this.baseUrl}/auth/customer/login`, payload);
  }

  me() {
    return this.http.get(`${this.baseUrl}/auth/me`);
  }

  createOrder(payload: Record<string, unknown>) {
    return this.http.post(`${this.baseUrl}/orders`, payload);
  }

  createGuestOrder(payload: Record<string, unknown>) {
    return this.http.post(`${this.baseUrl}/orders/public`, payload);
  }

  myOrders() {
    return this.http.get<any[]>(`${this.baseUrl}/orders/my/list`);
  }

  order(id: string) {
    return this.http.get(`${this.baseUrl}/orders/${id}`);
  }

  trackOrder(id: string) {
    return this.http.get(`${this.baseUrl}/orders/tracking/${id}`);
  }

  reorder(id: string) {
    return this.http.post(`${this.baseUrl}/orders/${id}/reorder`, {});
  }

  addresses(customerId: string) {
    return this.http.get<any[]>(`${this.baseUrl}/addresses/customer/${customerId}`);
  }

  createAddress(payload: Record<string, unknown>) {
    return this.http.post(`${this.baseUrl}/addresses`, payload);
  }

  resolveAssetUrl(path?: string | null) {
    if (!path) {
      return '';
    }

    if (/^https?:\/\//i.test(path)) {
      return path;
    }

    return `${this.assetBaseUrl}${path}`;
  }
}
