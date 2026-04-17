import { Routes } from '@angular/router';
import { customerAuthGuard } from './core/auth.guard';
import { StoreShellComponent } from './layout/store-shell.component';
import { AccessPageComponent } from './pages/access/access.page';
import { AccountPageComponent } from './pages/account/account.page';
import { AddressesPageComponent } from './pages/addresses/addresses.page';
import { CartPageComponent } from './pages/cart/cart.page';
import { CatalogPageComponent } from './pages/catalog/catalog.page';
import { CheckoutPageComponent } from './pages/checkout/checkout.page';
import { HelpPageComponent } from './pages/help/help.page';
import { HomePageComponent } from './pages/home/home.page';
import { OrdersPageComponent } from './pages/orders/orders.page';
import { ProductDetailPageComponent } from './pages/product-detail/product-detail.page';
import { TrackingPageComponent } from './pages/tracking/tracking.page';

export const routes: Routes = [
  { path: 'access', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: AccessPageComponent, data: { mode: 'login' } },
  { path: 'register', component: AccessPageComponent, data: { mode: 'register' } },
  {
    path: '',
    component: StoreShellComponent,
    children: [
      { path: '', component: HomePageComponent },
      { path: 'catalog', component: CatalogPageComponent },
      { path: 'products/:id', component: ProductDetailPageComponent },
      { path: 'cart', component: CartPageComponent },
      { path: 'checkout', component: CheckoutPageComponent },
      { path: 'account', component: AccountPageComponent, canActivate: [customerAuthGuard] },
      { path: 'orders', component: OrdersPageComponent, canActivate: [customerAuthGuard] },
      { path: 'tracking/:id', component: TrackingPageComponent },
      { path: 'addresses', component: AddressesPageComponent, canActivate: [customerAuthGuard] },
      { path: 'help', component: HelpPageComponent },
    ],
  },
  { path: '**', redirectTo: '' },
];
