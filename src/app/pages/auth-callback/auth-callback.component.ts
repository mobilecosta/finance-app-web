import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PoLoadingModule } from '@po-ui/ng-components';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-auth-callback',
  standalone: true,
  imports: [PoLoadingModule],
  template: `
    <po-loading-overlay p-text="Autenticando..." [p-screen-lock]="true"></po-loading-overlay>
  `,
})
export class AuthCallbackComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (token) {
      this.auth.setToken(token);
      this.auth.loadUser().finally(() => {
        this.router.navigate(['/dashboard']);
      });
    } else {
      this.router.navigate(['/login']);
    }
  }
}
