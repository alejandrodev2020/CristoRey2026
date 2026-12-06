import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BaseService } from 'app/shared/services/base.service';
import { AuthStorageService } from 'app/modules/auth/services/authStorage.service';

@Injectable({ providedIn: 'root' })
export class NotificationManagementService extends BaseService {
  constructor(http: HttpClient, authStorage: AuthStorageService) {
    super(http, authStorage);
  }

  getUsers(audience: string = 'ALL') {
    return this.http.get<any[]>(`${this.baseUri}api/notification/users?audience=${audience}`, this.getHttpOptions());
  }

  send(data: { title: string; message: string; audience: string; userIds?: number[] }) {
    return this.http.post<any>(`${this.baseUri}api/notification/send`, data, this.getHttpOptions());
  }
}
