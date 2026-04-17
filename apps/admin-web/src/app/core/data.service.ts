import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { RoleCode } from '@anita-platform/shared-types';
import { getRuntimeConfig } from './runtime-config';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = getRuntimeConfig().apiBaseUrl;
  private readonly assetBaseUrl = this.baseUrl.replace(/\/api\/?$/, '');

  login(email: string, password: string) {
    return this.http.post<{ accessToken: string; role: RoleCode; userId: string }>(
      `${this.baseUrl}/auth/admin/login`,
      { email, password },
    );
  }

  me() {
    return this.http.get(`${this.baseUrl}/auth/me`);
  }

  dashboard() {
    return this.http.get(`${this.baseUrl}/reports/dashboard`);
  }

  dailySummary() {
    return this.http.get(`${this.baseUrl}/ai-assistant/daily-summary`);
  }

  customers(search = '') {
    const params = new HttpParams().set('search', search);
    return this.http.get<{ data: any[] }>(`${this.baseUrl}/customers`, { params });
  }

  customer(id: string) {
    return this.http.get(`${this.baseUrl}/customers/${id}`);
  }

  createCustomer(payload: Record<string, unknown>) {
    return this.http.post(`${this.baseUrl}/customers`, payload);
  }

  updateCustomer(id: string, payload: Record<string, unknown>) {
    return this.http.patch(`${this.baseUrl}/customers/${id}`, payload);
  }

  deleteCustomer(id: string) {
    return this.http.delete(`${this.baseUrl}/customers/${id}`);
  }

  orders(search = '') {
    const params = new HttpParams().set('search', search);
    return this.http.get<{ data: any[] }>(`${this.baseUrl}/orders`, { params });
  }

  createOrder(payload: Record<string, unknown>) {
    return this.http.post<any>(`${this.baseUrl}/orders`, payload);
  }

  updateOrder(id: string, payload: Record<string, unknown>) {
    return this.http.patch<any>(`${this.baseUrl}/orders/${id}`, payload);
  }

  deleteOrder(id: string) {
    return this.http.delete(`${this.baseUrl}/orders/${id}`);
  }

  order(id: string) {
    return this.http.get(`${this.baseUrl}/orders/${id}`);
  }

  updateOrderStatus(id: string, status: string, notes: string) {
    return this.http.patch(`${this.baseUrl}/orders/${id}/status`, { status, notes });
  }

  products(search = '') {
    const params = new HttpParams().set('search', search);
    return this.http.get<{ data: any[] }>(`${this.baseUrl}/products`, { params });
  }

  product(id: string) {
    return this.http.get(`${this.baseUrl}/products/${id}`);
  }

  ingredients(search = '') {
    const params = new HttpParams().set('search', search);
    return this.http.get<{ data: any[] }>(`${this.baseUrl}/production/ingredients`, { params });
  }

  createIngredient(payload: Record<string, unknown>) {
    return this.http.post(`${this.baseUrl}/production/ingredients`, payload);
  }

  ingredientLots(search = '') {
    const params = new HttpParams().set('search', search);
    return this.http.get<{ data: any[] }>(`${this.baseUrl}/production/ingredient-lots`, { params });
  }

  createIngredientLot(payload: Record<string, unknown>) {
    return this.http.post(`${this.baseUrl}/production/ingredient-lots`, payload);
  }

  ingredientStockSummary() {
    return this.http.get<any[]>(`${this.baseUrl}/production/ingredient-stock-summary`);
  }

  packagingByProduct(productId: string) {
    return this.http.get<any[]>(`${this.baseUrl}/packaging/product/${productId}`);
  }

  createPackaging(payload: Record<string, unknown>) {
    return this.http.post(`${this.baseUrl}/packaging`, payload);
  }

  updatePackaging(id: string, payload: Record<string, unknown>) {
    return this.http.patch(`${this.baseUrl}/packaging/${id}`, payload);
  }

  deletePackaging(id: string) {
    return this.http.delete(`${this.baseUrl}/packaging/${id}`);
  }

  createProduct(payload: Record<string, unknown>) {
    return this.http.post(`${this.baseUrl}/products`, payload);
  }

  uploadProductImage(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ imageUrl: string }>(`${this.baseUrl}/products/upload-image`, formData);
  }

  updateProduct(id: string, payload: Record<string, unknown>) {
    return this.http.patch(`${this.baseUrl}/products/${id}`, payload);
  }

  categories() {
    return this.http.get<{ data: any[] }>(`${this.baseUrl}/categories`);
  }

  createCategory(payload: Record<string, unknown>) {
    return this.http.post(`${this.baseUrl}/categories`, payload);
  }

  suppliers() {
    return this.http.get<{ data: any[] }>(`${this.baseUrl}/suppliers`);
  }

  createSupplier(payload: Record<string, unknown>) {
    return this.http.post(`${this.baseUrl}/suppliers`, payload);
  }

  lots() {
    return this.http.get<{ data: any[] }>(`${this.baseUrl}/production/lots`);
  }

  lot(id: string) {
    return this.http.get(`${this.baseUrl}/production/lots/${id}`);
  }

  stockSummary() {
    return this.http.get<any[]>(`${this.baseUrl}/production/stock-summary`);
  }

  createLot(payload: Record<string, unknown>) {
    return this.http.post(`${this.baseUrl}/production/lots`, payload);
  }

  configuration() {
    return this.http.get(`${this.baseUrl}/configuration`);
  }

  updateConfiguration(payload: Record<string, unknown>) {
    return this.http.patch(`${this.baseUrl}/configuration`, payload);
  }

  salesReport() {
    return this.http.get(`${this.baseUrl}/reports/sales`);
  }

  alerts() {
    return this.http.get<{ data: any[] }>(`${this.baseUrl}/alerts`);
  }

  resolveAlert(id: string) {
    return this.http.patch(`${this.baseUrl}/alerts/${id}/resolve`, {});
  }

  productionSuggestions() {
    return this.http.get<any[]>(`${this.baseUrl}/ai-assistant/production-suggestions`);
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
