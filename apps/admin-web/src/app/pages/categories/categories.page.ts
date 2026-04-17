import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-categories-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="page-card">
      <div class="page-header">
        <div>
          <p class="eyebrow">Categorias</p>
          <h2>Organizacion del catalogo</h2>
        </div>
      </div>

      <div class="grid-2">
        <article class="page-card">
          <h3>Nueva categoria</h3>
          <form class="form-grid" [formGroup]="form" (ngSubmit)="save()">
            <input formControlName="name" placeholder="Nombre" />
            <input formControlName="slug" placeholder="Slug" />
            <textarea formControlName="description" placeholder="Descripcion"></textarea>
            <button class="primary-btn" type="submit">Crear categoria</button>
          </form>
        </article>

        <article class="page-card">
          <h3>Categorias activas</h3>
          <table *ngIf="categories().length">
            <thead><tr><th>Nombre</th><th>Slug</th><th>Productos</th><th>Estado</th></tr></thead>
            <tbody>
              <tr *ngFor="let category of categories()">
                <td>{{ category.name }}</td>
                <td>{{ category.slug }}</td>
                <td>{{ category._count?.products ?? 0 }}</td>
                <td><span class="status">{{ category.isActive ? 'Activa' : 'Inactiva' }}</span></td>
              </tr>
            </tbody>
          </table>
        </article>
      </div>
    </section>
  `,
})
export class CategoriesPageComponent {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);
  readonly categories = signal<any[]>([]);
  readonly form = this.fb.group({
    name: ['', Validators.required],
    slug: ['', Validators.required],
    description: [''],
  });

  constructor() {
    this.load();
  }

  load() {
    this.api.categories().subscribe((response) => this.categories.set(response.data));
  }

  save() {
    if (this.form.invalid) {
      return;
    }
    this.api.createCategory(this.form.getRawValue()).subscribe(() => {
      this.form.reset({ name: '', slug: '', description: '' });
      this.load();
    });
  }
}
