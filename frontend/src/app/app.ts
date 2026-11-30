import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './shared/components/header/header.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { LoaderComponent } from './shared/components/loader/loader.component';
import { AmbientBgComponent } from './shared/components/ambient-bg/ambient-bg.component';
import { UserProfileModalComponent } from './shared/components/user-profile-modal/user-profile-modal.component';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    HeaderComponent,
    FooterComponent,
    LoaderComponent,
    AmbientBgComponent,
    UserProfileModalComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  private readonly authService = inject(AuthService);

  ngOnInit(): void {
    if (this.authService.isLoggedIn()) {
      this.authService.refreshCurrentUser().subscribe({
        error: (err) => {
          if (err?.status === 401) {
            this.authService.logout();
          }
        }
      });
    }
  }
}