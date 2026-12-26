import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {
  PoFieldModule,
  PoLoadingModule,
  PoPageModule,
  PoTableColumn,
  PoTableModule,
} from '@po-ui/ng-components';

@Component({
  selector: 'app-menus',
  standalone: true,
  imports: [FormsModule, PoPageModule, PoTableModule, PoFieldModule, PoLoadingModule],
  template: `
    <po-page-default p-title="Menus do Sistema" p-subtitle="Listagem dinâmica a partir de /api/menus">
      <div class="fp-mb-2">
        <po-input
          name="codsis"
          p-label="Código do sistema"
          [(ngModel)]="codsis"
          (p-change)="load()"
        ></po-input>
      </div>

      @if (loading()) {
        <po-loading-overlay p-text="Carregando menus..."></po-loading-overlay>
      }

      <po-table
        [p-columns]="columns()"
        [p-items]="items()"
        [p-striped]="true"
        [p-sort]="true"
      ></po-table>
    </po-page-default>
  `,
})
export class MenusComponent implements OnInit {
  private readonly http = inject(HttpClient);

  readonly loading = signal(false);
  readonly items = signal<any[]>([]);
  readonly columns = signal<PoTableColumn[]>([]);

  codsis = 22;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    const base = environment.apiUrl.trim().replace(/\/+$/, '');
    this.http.get<{ codsis: number; items: any[] }>(`${base}/menus/${this.codsis}`).subscribe({
      next: (res) => {
        const data = res?.items || [];
        this.items.set(data);
        if (data.length) {
          this.columns.set(Object.keys(data[0]).map((key) => ({ property: key, label: key })));
        } else {
          this.columns.set([]);
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erro ao carregar menus:', err);
        this.items.set([]);
        this.columns.set([]);
        this.loading.set(false);
      },
    });
  }
}
