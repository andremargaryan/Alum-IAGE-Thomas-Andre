import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards/auth.guard';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { EventsComponent } from './pages/events/events.component';
import { ForumComponent } from './pages/forum/forum.component';
import { DirectoryComponent } from './pages/directory/directory.component';
import { AccountComponent } from './pages/account/account.component';
import { AdminComponent } from './pages/admin/admin.component';

export const routes: Routes = [
  { path: '', redirectTo: 'events', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'events', component: EventsComponent, canActivate: [authGuard] },
  { path: 'forum', component: ForumComponent, canActivate: [authGuard] },
  { path: 'annuaire', component: DirectoryComponent, canActivate: [authGuard] },
  { path: 'mon-compte', component: AccountComponent, canActivate: [authGuard] },
  {
    path: 'admin',
    component: AdminComponent,
    canActivate: [authGuard, roleGuard(['ADMIN'])]
  },
  { path: '**', redirectTo: 'events' }
];