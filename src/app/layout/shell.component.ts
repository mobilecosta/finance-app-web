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
        { label: 'Migrações', link: '/migracoes/financeiro' },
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
}
