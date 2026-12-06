import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from 'app/shared/shared.module';
import { SendNotificationComponent } from './pages/send-notification/send-notification.component';

const routes: Routes = [
  { path: '', component: SendNotificationComponent },
];

@NgModule({
  declarations: [SendNotificationComponent],
  imports: [CommonModule, SharedModule, RouterModule.forChild(routes)],
})
export class NotificationManagementModule {}
