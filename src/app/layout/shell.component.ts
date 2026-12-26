import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, RouterOutlet } from '@angular/router';
import {
  PoMenuItem,
  PoMenuModule,
  PoToolbarAction,
  PoToolbarModule,
  PoToolbarProfile,
} from '@po-ui/ng-components';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonMenu,
  IonMenuButton,
  IonMenuToggle,
  IonSplitPane,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { environment } from '../../environments/environment';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    PoToolbarModule,
    PoMenuModule,
    IonButtons,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonMenu,
    IonMenuButton,
    IonMenuToggle,
    IonSplitPane,
    IonTitle,
    IonToolbar,
  ],
  template: `
    @if (ionicApp) {
      <ion-split-pane contentId="main-content" when="md">
        <ion-menu contentId="main-content" type="overlay">
          <ion-header>
            <ion-toolbar>
              <ion-title>Finance Pro</ion-title>
            </ion-toolbar>
          </ion-header>
          <ion-content>
            <ion-list>
              <ion-menu-toggle autoHide="false">
                <ion-item button routerLink="/dashboard" routerLinkActive="selected" [routerLinkActiveOptions]="{ exact: true }" detail="false">
                  <ion-label>Dashboard</ion-label>
                </ion-item>
              </ion-menu-toggle>
              <ion-list-header>Financeiro</ion-list-header>
              <ion-menu-toggle autoHide="false">
                <ion-item button routerLink="/accounts" routerLinkActive="selected" [routerLinkActiveOptions]="{ exact: true }" detail="false">
                  <ion-label>Contas</ion-label>
                </ion-item>
                <ion-item button routerLink="/categories" routerLinkActive="selected" [routerLinkActiveOptions]="{ exact: true }" detail="false">
                  <ion-label>Categorias</ion-label>
                </ion-item>
                <ion-item button routerLink="/transactions" routerLinkActive="selected" [routerLinkActiveOptions]="{ exact: true }" detail="false">
                  <ion-label>Transações</ion-label>
                </ion-item>
                <ion-item button routerLink="/saldos-financeiros" routerLinkActive="selected" [routerLinkActiveOptions]="{ exact: true }" detail="false">
                  <ion-label>Saldos financeiros</ion-label>
                </ion-item>
                <ion-item button routerLink="/migracoes/financeiro" routerLinkActive="selected" [routerLinkActiveOptions]="{ exact: true }" detail="false">
                  <ion-label>Migrações</ion-label>
                </ion-item>
              </ion-menu-toggle>
              <ion-menu-toggle autoHide="false">
                <ion-item button detail="false" (click)="signOut()">
                  <ion-label>Sair</ion-label>
                </ion-item>
              </ion-menu-toggle>
            </ion-list>
          </ion-content>
        </ion-menu>
        <div class="ion-page" id="main-content">
          <ion-header>
            <ion-toolbar>
              <ion-buttons slot="start">
                <ion-menu-button></ion-menu-button>
              </ion-buttons>
              <ion-title>Finance Pro</ion-title>
            </ion-toolbar>
          </ion-header>
          <ion-content>
            <router-outlet></router-outlet>
          </ion-content>
        </div>
      </ion-split-pane>
    } @else {
    <div class="po-wrapper">
      <po-toolbar
        p-title="Finance Pro"
        [p-profile]="profile()"
        [p-profile-actions]="profileActions"
      ></po-toolbar>

      <po-menu
        [p-menus]="menus()"
        [p-filter]="true"
      ></po-menu>

      <router-outlet></router-outlet>
    </div>
    }
  `,
})
export class ShellComponent implements OnInit {
  readonly ionicApp = environment.ionicApp;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);

  readonly dynamicMenus = signal<PoMenuItem[]>([]);

  ngOnInit(): void {
    this.http.get<{ codsis: number; items: any[] }>(`${environment.apiUrl.replace(/\/+$/, '')}/menus/22`).subscribe({
      next: (res) => {
        const items: PoMenuItem[] = (res?.items || []).map((it: any) => ({
          label: it.descricao || it.codigo || 'Item',
          shortLabel: it.descricao || it.codigo || 'Item',
        }));
        this.dynamicMenus.set([
          {
            label: 'Controle de Caixa',
            icon: 'an an-list',
            shortLabel: 'Controle de Caixa',
            subItems: items,
          },
        ]);
      },
      error: (err) => console.error('Erro ao carregar menus do sistema:', err),
    });
  }

  readonly profile = computed<PoToolbarProfile>(() => {
    const user = this.auth.user();
    return {
      title: user?.name || user?.email || 'Usuário',
      subtitle: user?.email || '',
    };
  });

  readonly profileActions: PoToolbarAction[] = [
    {
      icon: 'an an-gear',
      label: 'Configurações',
      action: () => this.router.navigate(['/settings']),
    },
    {
      icon: 'an an-sign-out',
      label: 'Sair',
      type: 'danger',
      separator: true,
      action: async () => {
        await this.auth.signout();
        this.router.navigate(['/login']);
      },
    },
  ];

  async signOut(): Promise<void> {
    await this.auth.signout();
    await this.router.navigate(['/login']);
  }

  readonly baseMenus: PoMenuItem[] = [
    { label: 'Dashboard', link: '/dashboard', icon: 'an an-chart-bar', shortLabel: 'Dashboard' },
    {
      label: 'Cadastros',
      icon: 'an an-address-book',
      shortLabel: 'Cadastros',
      subItems: [
        { label: 'Empresas', link: '/empresas' },
        { label: 'Clientes', link: '/clientes' },
      ],
    },
    {
      label: 'Financeiro',
      icon: 'an an-currency-circle-dollar',
      shortLabel: 'Financeiro',
      subItems: [
        { label: 'Contas', link: '/accounts' },
        { label: 'Categorias', link: '/categories' },
        { label: 'Transações', link: '/transactions' },
        { label: 'Saldos financeiros', link: '/saldos-financeiros' },
        { label: 'Extrato financeiro', link: '/extrato-financeiro' },
        { label: 'Migrações', link: '/migracoes/financeiro' },
        { label: 'Inicializar ambiente de testes', link: '/ambiente-de-testes' },
      ],
    },
    {
      label: 'Faturamento',
      icon: 'an an-file-text',
      shortLabel: 'Faturamento',
      subItems: [
        { label: 'Nota de Serviços', link: '/nfse' },
        { label: 'Testes', link: '/testes' },
      ],
    },
    {
      label: 'Configurações',
      icon: 'an an-gear',
      shortLabel: 'Config',
      subItems: [
        { label: 'Geral', link: '/settings' },
        { label: 'ACBr', link: '/settings/acbr' },
      ],
    },
  ];

  readonly menus = computed<PoMenuItem[]>(() => {
    const result = [...this.baseMenus];
    const idx = result.findIndex((m) => m.label === 'Faturamento');
    const insertAt = idx >= 0 ? idx + 1 : result.length;
    result.splice(insertAt, 0, ...this.dynamicMenus());
    return result;
  });
}
