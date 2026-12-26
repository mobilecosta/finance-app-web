import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';
import { ionicScopeGuard } from './core/ionic-scope.guard';
import { ShellComponent } from './layout/shell.component';
import { LoginComponent } from './pages/login/login.component';
import { SignupComponent } from './pages/signup/signup.component';
import { AuthCallbackComponent } from './pages/auth-callback/auth-callback.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { TransactionsComponent } from './pages/transactions/transactions.component';
import { AccountsComponent } from './pages/accounts/accounts.component';
import { CategoriesComponent } from './pages/categories/categories.component';
import { SaldosFinanceirosComponent } from './pages/saldos-financeiros/saldos-financeiros.component';
import { ExtratoFinanceiroComponent } from './pages/extrato-financeiro/extrato-financeiro.component';
import { DemoEnvironmentComponent } from './pages/demo-environment/demo-environment.component';
import { EmpresasComponent } from './pages/empresas/empresas.component';
import { ClientesComponent } from './pages/clientes/clientes.component';
import { NfseComponent } from './pages/nfse/nfse.component';
import { MigracoesComponent } from './pages/migracoes/migracoes.component';
import { TestesComponent } from './pages/testes/testes.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { AcbrSettingsComponent } from './pages/settings/acbr-settings.component';
import { MenusComponent } from './pages/menus/menus.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'signup', component: SignupComponent, canActivate: [guestGuard] },
  { path: 'auth/callback', component: AuthCallbackComponent },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard, ionicScopeGuard],
    canActivateChild: [ionicScopeGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'transactions', component: TransactionsComponent },
      { path: 'accounts', component: AccountsComponent },
      { path: 'categories', component: CategoriesComponent },
      { path: 'saldos-financeiros', component: SaldosFinanceirosComponent },
      { path: 'extrato-financeiro', component: ExtratoFinanceiroComponent },
      { path: 'ambiente-de-testes', component: DemoEnvironmentComponent },
      { path: 'empresas', component: EmpresasComponent },
      { path: 'clientes', component: ClientesComponent },
      { path: 'nfse', component: NfseComponent },
      { path: 'migracoes', redirectTo: 'migracoes/financeiro', pathMatch: 'full' },
      { path: 'migracoes/financeiro', component: MigracoesComponent },
      { path: 'testes', component: TestesComponent },
      { path: 'settings', component: SettingsComponent },
      { path: 'settings/acbr', component: AcbrSettingsComponent },
      { path: 'menus', component: MenusComponent },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
