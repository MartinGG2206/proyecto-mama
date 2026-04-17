import { Injectable, computed, signal } from '@angular/core';

export interface CartItem {
  productId: string;
  packagingId: string;
  name: string;
  packagingName: string;
  quantity: number;
  price: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly itemsState = signal<CartItem[]>(JSON.parse(localStorage.getItem('client_cart') ?? '[]'));
  readonly items = this.itemsState.asReadonly();
  readonly total = computed(() => this.itemsState().reduce((sum, item) => sum + item.price * item.quantity, 0));
  readonly count = computed(() => this.itemsState().reduce((sum, item) => sum + item.quantity, 0));

  add(item: CartItem) {
    const items = [...this.itemsState()];
    const existing = items.find((entry) => entry.packagingId === item.packagingId);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      items.push(item);
    }
    this.persist(items);
  }

  updateQuantity(packagingId: string, quantity: number) {
    const items = this.itemsState().map((item) =>
      item.packagingId === packagingId ? { ...item, quantity: Math.max(1, quantity) } : item,
    );
    this.persist(items);
  }

  remove(packagingId: string) {
    this.persist(this.itemsState().filter((item) => item.packagingId !== packagingId));
  }

  clear() {
    this.persist([]);
  }

  private persist(items: CartItem[]) {
    this.itemsState.set(items);
    localStorage.setItem('client_cart', JSON.stringify(items));
  }
}
