import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { currency } from '@anita-platform/shared-utils';
import { StoreApiService } from '../../core/store-api.service';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="stack">
      <article class="hero">
        <div class="hero-copy">
          <span class="pill">{{ slides[activeSlide()].eyebrow }}</span>
          <h1>{{ slides[activeSlide()].title }}</h1>
          <p>{{ slides[activeSlide()].subtitle }}</p>
          <div style="display: flex; gap: 12px; flex-wrap: wrap;">
            <a class="dark-btn" routerLink="/catalog">Comprar</a>
            <a class="outline-btn" routerLink="/register">Cuenta</a>
          </div>
          <div class="hero-dots">
            <button
              type="button"
              *ngFor="let slide of slides; let index = index"
              [class.is-active]="index === activeSlide()"
              (click)="setSlide(index)"
              [attr.aria-label]="'Ir al banner ' + (index + 1)">
            </button>
          </div>
        </div>

        <div class="hero-visual">
          <article class="hero-product-card" *ngIf="heroProduct(); else brandHero">
            <div class="product-image">
              <img *ngIf="heroProduct()?.imageUrl; else heroFallback" [src]="imageUrl(heroProduct()?.imageUrl)" [alt]="heroProduct()?.name" />
              <ng-template #heroFallback>
                <div class="product-fallback">{{ fallbackTitle(heroProduct()?.name || 'Anita Frozen') }}</div>
              </ng-template>
            </div>
            <div>
              <span class="pill">{{ heroProduct()?.category?.name || 'Destacado' }}</span>
              <h3 style="margin: 12px 0 6px;">{{ heroProduct()?.name }}</h3>
              <p class="muted">{{ heroProduct()?.shortDescription || 'Listo para tu mesa.' }}</p>
            </div>
            <div class="section-title">
              <p class="price-tag">{{ heroPrice() }}</p>
              <a class="primary-btn" [routerLink]="heroProduct() ? ['/products', heroProduct()?.id] : '/catalog'">Ver</a>
            </div>
          </article>

          <ng-template #brandHero>
            <article class="hero-product-card">
              <span class="pill">Anita</span>
              <h3 style="font-size: 2rem; line-height: 0.95; margin: 0;">Congelados que entran bien en cualquier rutina.</h3>
              <p class="muted">Una tienda simple, visual y lista para crecer.</p>
              <div style="display: flex; gap: 12px; flex-wrap: wrap;">
                <a class="primary-btn" routerLink="/register">Crear cuenta</a>
                <a class="outline-btn" routerLink="/help">WhatsApp</a>
              </div>
            </article>
          </ng-template>
        </div>
      </article>

      <section class="surface">
        <div class="section-title">
          <div>
            <p class="pill">Catalogo</p>
            <h2>Destacados</h2>
          </div>
          <div class="rail-controls" *ngIf="featured().length > 0">
            <button type="button" aria-label="Anterior" (click)="scrollRail(-1)">&larr;</button>
            <button type="button" aria-label="Siguiente" (click)="scrollRail(1)">&rarr;</button>
          </div>
        </div>

        <div class="minimal-card" *ngIf="featured().length === 0">
          <h3>Muy pronto</h3>
          <p class="muted">El catalogo se publicara en esta misma vitrina.</p>
          <div style="display: flex; gap: 12px; flex-wrap: wrap;">
            <a class="primary-btn" routerLink="/register">Crear cuenta</a>
            <a class="outline-btn" routerLink="/help">Contactar</a>
          </div>
        </div>

        <div class="product-rail" *ngIf="featured().length > 0" #productRail>
          <article class="product-card" *ngFor="let product of featured()">
            <a [routerLink]="['/products', product.id]" style="display: grid; gap: 14px; text-decoration: none;">
              <div class="product-image">
                <img *ngIf="product.imageUrl; else productFallback" [src]="imageUrl(product.imageUrl)" [alt]="product.name" />
                <ng-template #productFallback>
                  <div class="product-fallback">{{ fallbackTitle(product.name) }}</div>
                </ng-template>
              </div>
              <div style="display: grid; gap: 8px;">
                <span class="pill">{{ product.category?.name || 'Producto' }}</span>
                <h3 style="margin: 0;">{{ product.name }}</h3>
                <p class="muted">{{ product.shortDescription || 'Listo para ordenar.' }}</p>
              </div>
              <div class="section-title">
                <span class="price-tag">{{ productPrice(product) }}</span>
                <span class="outline-btn">Ver</span>
              </div>
            </a>
          </article>
        </div>
      </section>
    </section>
  `,
})
export class HomePageComponent implements AfterViewInit, OnDestroy {
  private readonly api = inject(StoreApiService);
  private slideTimer?: ReturnType<typeof setInterval>;

  @ViewChild('productRail') private productRail?: ElementRef<HTMLElement>;

  readonly featured = signal<any[]>([]);
  readonly activeSlide = signal(0);
  readonly slides = [
    {
      eyebrow: 'Hecho para antojos',
      title: 'WAFFLES CON UN LOOK MAS LIMPIO.',
      subtitle: 'Doraditos, faciles y listos para entrar al carrito.',
    },
    {
      eyebrow: 'Horno y aroma',
      title: 'PANDEQUESOS CON PRESENCIA DE VITRINA.',
      subtitle: 'Una categoria fuerte, simple y muy vendible.',
    },
    {
      eyebrow: 'Anita Frozen',
      title: 'UNA TIENDA DIRECTA, VISUAL Y SERIA.',
      subtitle: 'Menos texto. Mejor producto. Mejor experiencia.',
    },
  ];

  constructor() {
    this.api.catalog().subscribe((response) => this.featured.set(response.data.slice(0, 8)));
  }

  ngAfterViewInit() {
    this.slideTimer = setInterval(() => {
      this.activeSlide.update((current) => (current + 1) % this.slides.length);
    }, 5000);
  }

  ngOnDestroy() {
    if (this.slideTimer) {
      clearInterval(this.slideTimer);
    }
  }

  heroProduct() {
    return this.featured()[this.activeSlide() % Math.max(this.featured().length, 1)] ?? null;
  }

  heroPrice() {
    const product = this.heroProduct();
    const rawValue = product?.packagingOptions?.[0]?.price;
    return rawValue ? currency(Number(rawValue)) : 'Proximamente';
  }

  productPrice(product: any) {
    const rawValue = product?.packagingOptions?.[0]?.price;
    return rawValue ? currency(Number(rawValue)) : 'Sin precio';
  }

  fallbackTitle(value: string) {
    return value.split(' ').slice(0, 2).join('\n');
  }

  imageUrl(value?: string | null) {
    return this.api.resolveAssetUrl(value);
  }

  setSlide(index: number) {
    this.activeSlide.set(index);
  }

  scrollRail(direction: number) {
    this.productRail?.nativeElement.scrollBy({
      left: direction * 280,
      behavior: 'smooth',
    });
  }
}
