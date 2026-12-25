import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { IonApp } from '@ionic/angular';
import { environment } from '../environments/environment';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, IonApp],
  template: `
    @if (ionicApp) {
      <ion-app>
        <router-outlet></router-outlet>
      </ion-app>
    } @else {
      <router-outlet></router-outlet>
    }
  `,
})
export class App implements OnInit {
  readonly ionicApp = environment.ionicApp;
  private readonly auth = inject(AuthService);

  ngOnInit(): void {
    if (this.auth.token()) {
      this.auth.loadUser();
    }
  }
}
