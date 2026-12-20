import { Component, computed, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import {
  PoMenuItem,
  PoMenuModule,
  PoToolbarAction,
  PoToolbarModule,
  PoToolbarProfile,
} from '@po-ui/ng-components';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, PoToolbarModule, PoMenuModule],
  template: `
    <div class="po-wrapper">
      <po-toolbar
        p-title="Finance Pro"
        [p-profile]="profile()"
        [p-profile-actions]="profileActions"
      ></po-toolbar>

      <po-menu
        [p-menus]="menus"
        [p-filter]="true"
      ></po-menu>

      <router-outlet></router-outlet>
    </div>
  `,
})
export class ShellComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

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

  readonly menus: PoMenuItem[] = [
    { label: 'Dashboard', link: '/dashboard', icon: 'an an-chart-bar', shortLabel: 'Dashboard' },
    { label: 'Transações', link: '/transactions', icon: 'an an-trend-up', shortLabel: 'Transações' },
    { label: 'Contas', link: '/accounts', icon: 'an an-credit-card', shortLabel: 'Contas' },
    { label: 'Categorias', link: '/categories', icon: 'an an-tag', shortLabel: 'Categorias' },
    { label: 'Empresas', link: '/empresas', icon: 'an an-buildings', shortLabel: 'Empresas' },
    { label: 'Clientes', link: '/clientes', icon: 'an an-users', shortLabel: 'Clientes' },
    { label: 'NFS-e', link: '/nfse', icon: 'an an-file-text', shortLabel: 'NFS-e' },
    {
      label: 'Migrações',
      icon: 'an an-arrows-left-right',
      shortLabel: 'Migrações',
      subItems: [
        { label: 'Financeiro', link: '/migracoes/financeiro' },
      ],
    },
    { label: 'Testes', link: '/testes', icon: 'an an-flask', shortLabel: 'Testes' },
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
}
