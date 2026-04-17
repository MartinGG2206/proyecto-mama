import { Routes } from '@angular/router';
import { RoleCode } from '@anita-platform/shared-types';
import { authGuard } from './core/auth.guard';
import { roleGuard } from './core/role.guard';
import { AdminShellComponent } from './layout/admin-shell.component';
import { AlertsPageComponent } from './pages/alerts/alerts.page';
import { CategoriesPageComponent } from './pages/categories/categories.page';
import { CustomerDetailPageComponent } from './pages/customers/customer-detail.page';
import { CustomersPageComponent } from './pages/customers/customers.page';
import { DashboardPageComponent } from './pages/dashboard/dashboard.page';
import { LoginPageComponent } from './pages/login/login.page';
import { OrderDetailPageComponent } from './pages/orders/order-detail.page';
import { OrderFormPageComponent } from './pages/orders/order-form.page';
import { OrdersPageComponent } from './pages/orders/orders.page';
import { ProductionDetailPageComponent } from './pages/production/production-detail.page';
import { ProductionPageComponent } from './pages/production/production.page';
import { ProductFormPageComponent } from './pages/products/product-form.page';
import { ProductsPageComponent } from './pages/products/products.page';
import { ReportsPageComponent } from './pages/reports/reports.page';
import { SettingsPageComponent } from './pages/settings/settings.page';
import { SuppliersPageComponent } from './pages/suppliers/suppliers.page';

export const routes: Routes = [
  { path: 'login', component: LoginPageComponent },
  {
    path: '',
    component: AdminShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', component: DashboardPageComponent },
      { path: 'customers', component: CustomersPageComponent },
      { path: 'customers/:id', component: CustomerDetailPageComponent },
      { path: 'orders', component: OrdersPageComponent },
      { path: 'orders/new', component: OrderFormPageComponent },
      { path: 'orders/:id/edit', component: OrderFormPageComponent, data: { roles: [RoleCode.ADMIN] }, canActivate: [roleGuard] },
      { path: 'orders/:id', component: OrderDetailPageComponent },
      { path: 'products', component: ProductsPageComponent },
      { path: 'products/new', component: ProductFormPageComponent, data: { roles: [RoleCode.ADMIN, RoleCode.OPERATOR] }, canActivate: [roleGuard] },
      { path: 'products/:id', component: ProductFormPageComponent, data: { roles: [RoleCode.ADMIN, RoleCode.OPERATOR] }, canActivate: [roleGuard] },
      { path: 'categories', component: CategoriesPageComponent },
      { path: 'suppliers', component: SuppliersPageComponent },
      { path: 'production', component: ProductionPageComponent },
      { path: 'production/:id', component: ProductionDetailPageComponent },
      { path: 'reports', component: ReportsPageComponent },
      { path: 'alerts', component: AlertsPageComponent },
      { path: 'settings', component: SettingsPageComponent, data: { roles: [RoleCode.ADMIN] }, canActivate: [roleGuard] },
    ],
  },
  { path: '**', redirectTo: '' },
];
