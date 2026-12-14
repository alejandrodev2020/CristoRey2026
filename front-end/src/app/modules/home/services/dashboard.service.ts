import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BaseService } from 'app/shared/services/base.service';
import { AuthStorageService } from 'app/modules/auth/services/authStorage.service';

export type DashboardPeriod = 'day' | 'week' | 'month' | 'year';

export interface DashboardMetric { value: number; previous: number; }

export interface DashboardDoctor {
  id: number;
  name: string;
  specialty?: string;
  availabilityStatusId: number;
  today: number;
  appointments: number;
  patients: number;
  pending: number;
  cancelled: number;
  lastAppointment?: string;
}

export interface Dashboard {
  period: DashboardPeriod;
  from: string;
  to: string;
  appointments: DashboardMetric;
  patients: DashboardMetric;
  firstTimePatients: number;
  doctorsWithAppointments: number;
  activeDoctors: number;
  pendingRequests: number;
  expiredRequests: number;
  collected: DashboardMetric;
  status: { accepted: number; pending: number; cancelled: number };
  trend: { month: string; appointments: number; firstTimePatients: number; collected: number }[];
  doctors: DashboardDoctor[];
  attention: {
    pendingSoon: number;
    expiredRequests: number;
    doctorsWithoutLocation: string[];
    doctorsWithoutSchedule: string[];
    patientsWithoutPhone: number;
    patientsWithoutApp: number;
    activePatients: number;
  };
}

@Injectable({ providedIn: 'root' })
export class DashboardService extends BaseService {
  constructor(http: HttpClient, authStorage: AuthStorageService) {
    super(http, authStorage);
  }

  getSummary(period: DashboardPeriod): Observable<Dashboard> {
    return this.http.get<Dashboard>(`${this.baseUri}api/dashboard?period=${period}`, this.getHttpOptions());
  }

  getWhatsAppStatus(): Observable<any> {
    return this.http.get<any>(`${this.baseUri}api/configuration/whatsapp/status`, this.getHttpOptions());
  }
}
