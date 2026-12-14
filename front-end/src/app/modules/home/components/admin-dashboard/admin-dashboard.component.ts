import { Component, OnInit } from '@angular/core';
import { Dashboard, DashboardMetric, DashboardPeriod, DashboardService } from '../../services/dashboard.service';

type TrendKey = 'appointments' | 'firstTimePatients' | 'collected';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {
  readonly periods: { id: DashboardPeriod; label: string }[] = [
    { id: 'day', label: 'Hoy' }, { id: 'week', label: 'Semana' }, { id: 'month', label: 'Mes' }, { id: 'year', label: 'Año' },
  ];
  readonly trends: { id: TrendKey; label: string }[] = [
    { id: 'appointments', label: 'Citas' },
    { id: 'firstTimePatients', label: 'Pacientes nuevos' },
    { id: 'collected', label: 'Bs cobrados' },
  ];

  period: DashboardPeriod = 'month';
  trendKey: TrendKey = 'appointments';
  data: Dashboard | null = null;
  loading = false;
  failed = false;
  whatsAppConnected: boolean | null = null;
  updatedAt: Date | null = null;

  greeting = '';
  today = new Date().toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' });

  trendChart: any;
  statusChart: any;

  constructor(private service: DashboardService) {
    const hour = new Date().getHours();
    this.greeting = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  }

  ngOnInit(): void {
    this.load();
    this.service.getWhatsAppStatus().subscribe({
      next: (resp) => {
        try {
          this.whatsAppConnected = JSON.parse(resp.response).statusCode === 'COD000';
        } catch {
          this.whatsAppConnected = false;
        }
      },
      error: () => (this.whatsAppConnected = null),
    });
  }

  load(): void {
    const requested = this.period;
    this.loading = true;
    this.failed = false;
    this.service.getSummary(requested).subscribe({
      next: (data) => {
        // Si se cambió de periodo mientras cargaba, esta respuesta ya no sirve.
        if (requested !== this.period) { return; }
        this.data = data;
        this.updatedAt = new Date();
        this.loading = false;
        this.buildTrend();
        this.buildStatus();
      },
      error: () => {
        if (requested !== this.period) { return; }
        this.data = null;
        this.loading = false;
        this.failed = true;
      },
    });
  }

  setPeriod(period: DashboardPeriod): void {
    if (period === this.period) { return; }
    this.period = period;
    this.load();
  }

  setTrend(key: TrendKey): void {
    this.trendKey = key;
    this.buildTrend();
  }

  get previousLabel(): string {
    return { day: 'vs ayer', week: 'vs semana anterior', month: 'vs mes anterior', year: 'vs año anterior' }[this.period];
  }

  get periodLabel(): string {
    return { day: 'de hoy', week: 'de la semana', month: 'del mes', year: 'del año' }[this.period];
  }

  change(metric: DashboardMetric): string {
    if (!metric.previous) { return `${metric.previous} en el periodo anterior`; }
    const percent = Math.round(((metric.value - metric.previous) / metric.previous) * 100);
    return `${percent > 0 ? '+' : ''}${percent}% ${this.previousLabel}`;
  }

  sparkline(key: TrendKey): string {
    const values = this.data?.trend.map((t) => t[key]) ?? [];
    const max = Math.max(...values, 1);
    return values.map((v, i) => `${(i * 100) / Math.max(values.length - 1, 1)},${28 - (v / max) * 26}`).join(' ');
  }

  get hasStatus(): boolean {
    const s = this.data?.status;
    return !!s && s.accepted + s.pending + s.cancelled > 0;
  }

  get hasAttention(): boolean {
    const a = this.data?.attention;
    return !!a && (a.pendingSoon > 0 || a.expiredRequests > 0 || a.doctorsWithoutLocation.length > 0
      || a.doctorsWithoutSchedule.length > 0 || a.patientsWithoutPhone > 0 || a.patientsWithoutApp > 0
      || this.whatsAppConnected === false);
  }

  availability(id: number): { label: string; css: string } {
    switch (id) {
      case 1: return { label: 'Libre', css: 'ok' };
      case 2: return { label: 'Ocupado', css: 'warn' };
      default: return { label: 'No disponible', css: 'off' };
    }
  }

  private buildTrend(): void {
    const trend = this.data?.trend ?? [];
    const label = this.trends.find((t) => t.id === this.trendKey)!.label;
    this.trendChart = {
      series: [{ name: label, data: trend.map((t) => t[this.trendKey]) }],
      chart: { type: 'area', height: 280, toolbar: { show: false }, zoom: { enabled: false }, fontFamily: 'inherit' },
      colors: ['#2563EB'],
      stroke: { curve: 'smooth', width: 2.5 },
      fill: { type: 'gradient', gradient: { opacityFrom: 0.3, opacityTo: 0.02 } },
      dataLabels: { enabled: false },
      xaxis: {
        categories: trend.map((t) => {
          const [year, month] = t.month.split('-').map(Number);
          return `${MONTHS[month - 1]} ${String(year).slice(2)}`;
        }),
        labels: { style: { colors: '#94A3B8' } },
      },
      yaxis: { min: 0, forceNiceScale: true, labels: { style: { colors: '#94A3B8' }, formatter: (v: number) => String(Math.round(v)) } },
      grid: { borderColor: 'rgba(148,163,184,.25)', strokeDashArray: 4 },
    };
  }

  private buildStatus(): void {
    const s = this.data!.status;
    this.statusChart = {
      series: [s.accepted, s.pending, s.cancelled],
      labels: ['Aceptadas', 'Pendientes', 'Canceladas'],
      colors: ['#16A34A', '#2563EB', '#DC2626'],
      chart: { type: 'donut', height: 250, fontFamily: 'inherit' },
      dataLabels: { enabled: false },
      legend: { position: 'bottom', labels: { colors: '#94A3B8' } },
      stroke: { width: 0 },
      plotOptions: { pie: { donut: { size: '74%', labels: { show: true, total: { show: true, label: 'citas', color: '#94A3B8' }, value: { color: '#64748B' } } } } },
    };
  }
}
