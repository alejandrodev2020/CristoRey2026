import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { HomePageComponent } from './pages/home-page/home-page.component';
import { DefaultPageComponent } from './pages/default-page/default-page.component';
import { SharedModule } from 'app/shared/shared.module';
import { SettingsModule } from 'app/layout/common/settings/settings.module';
import { MatDialogModule } from '@angular/material/dialog';
import { GoogleMapsModule } from '@angular/google-maps';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NgApexchartsModule } from 'ng-apexcharts';
import { AdminDashboardComponent } from './components/admin-dashboard/admin-dashboard.component';

const routes: Routes = [
  { path: '', component: HomePageComponent},
  { path: 'home', component: HomePageComponent},
  { path: 'default', component: DefaultPageComponent},
  ];


@NgModule({
  declarations: [HomePageComponent, DefaultPageComponent, AdminDashboardComponent],
  imports: [
    CommonModule,
    SharedModule,
    MatDialogModule,
    SettingsModule,
    GoogleMapsModule,
    MatProgressBarModule,
    NgApexchartsModule,
    RouterModule.forChild(routes)],
})
export class HomeModule {}
