import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import Swal from 'sweetalert2';
import { buildOdontogram, toothPath, fissure, OdontogramGeom } from './odontogramGeometry';
import { PatientService } from 'app/modules/patient/services/patient.service';

interface ToothState { toothCode: number; conditionId: number; procedure: string; notes: string; }

@Component({
  selector: 'app-manage-clinical-history',
  template: `
<div class="mch">
  <header>
    <div class="who">
      <span class="avatar">{{ initials }}</span>
      <div>
        <h2>{{ item.patient?.firstName }} {{ item.patient?.lastName }}</h2>
        <p>Historia #{{ item.id }} · {{ item.dateQuery | date:'dd/MM/yyyy HH:mm' }}
           <span class="st" [ngClass]="statusClass">{{ statusLabel }}</span></p>
      </div>
    </div>
    <button type="button" class="x" (click)="close()">✕</button>
  </header>

  <nav class="tabs">
    <button type="button" [class.active]="tab==='data'" (click)="tab='data'">📋 Ficha</button>
    <button type="button" *ngIf="data.canTeeth" [class.active]="tab==='teeth'" (click)="tab='teeth'">
      🦷 Odontograma <span class="badge" *ngIf="teeth.size">{{ teeth.size }}</span>
    </button>
    <button type="button" *ngIf="data.canTeeth" [class.active]="tab==='photos'" (click)="tab='photos'">📷 Fotos</button>
  </nav>

  <!-- ============ FICHA ============ -->
  <section *ngIf="tab==='data'" class="form">
    <div class="grid2">
      <div><label>Motivo de consulta</label><input [(ngModel)]="motive" /></div>
      <div><label>Diagnóstico</label><input [(ngModel)]="diagnostic" /></div>
    </div>

    <label>💬 Comentarios del doctor</label>
    <textarea rows="5" [(ngModel)]="observations"
              placeholder="Escribe aquí tus comentarios, indicaciones y evolución del paciente..."></textarea>

    <div class="pay">
      <div><label>Costo total (Bs.)</label><input type="number" min="0" [(ngModel)]="totalCost" /></div>
      <label class="check"><input type="checkbox" [(ngModel)]="wasPaid" /> Pagado</label>
    </div>

    <div class="summary" *ngIf="teeth.size">
      <label>Resumen de dientes</label>
      <div class="chips">
        <span *ngFor="let t of teethList" class="chip" [style.background]="condColor(t.conditionId)" (click)="goTooth(t.toothCode)">
          {{ t.toothCode }} · {{ condLabel(t.conditionId) }}
        </span>
      </div>
    </div>
  </section>

  <!-- ============ ODONTOGRAMA ============ -->
  <section *ngIf="tab==='teeth'" class="teeth">
    <div class="legend">
      <span *ngFor="let c of conditions" class="lg"><i [style.background]="c.color"></i>{{ c.label }}</span>
    </div>

    <div class="mouth">
      <div class="seg">
        <button type="button" [class.on]="!showChild" (click)="setChild(false)">Permanentes</button>
        <button type="button" [class.on]="showChild" (click)="setChild(true)">Temporales</button>
      </div>
      <svg class="odo" [attr.viewBox]="'0 0 ' + geom.width + ' ' + geom.height" preserveAspectRatio="xMidYMid meet">
        <g *ngFor="let g of geom.gums">
          <path [attr.d]="g.d" stroke="#f2a3a8" [attr.stroke-width]="g.width + 8" stroke-linecap="round" stroke-linejoin="round" fill="none" />
          <path [attr.d]="g.d" stroke="#f9cacd" [attr.stroke-width]="g.width" stroke-linecap="round" stroke-linejoin="round" fill="none" />
        </g>
        <g *ngFor="let t of geom.teeth; trackBy: trackTooth" class="tg" [class.sel]="selected===t.code" [class.hov]="hovered===t.code"
           (mouseenter)="hovered=t.code" (mouseleave)="hovered=null" (click)="select(t.code)">
          <g [attr.transform]="'translate(' + t.x + ' ' + t.y + ') rotate(' + t.rot + ')'">
            <path [attr.d]="toothPath(t)" [attr.fill]="fillOf(t.code)" [attr.stroke]="selected===t.code ? '#16a34a' : borderOf(t.code)"
                  [attr.stroke-width]="selected===t.code ? 3 : 1.6" stroke-linejoin="round" />
            <path *ngIf="fissure(t)" [attr.d]="fissure(t)" [attr.stroke]="borderOf(t.code)" stroke-width="1.2" stroke-linecap="round" fill="none" />
          </g>
          <text [attr.x]="t.lx" [attr.y]="t.ly + 3.5" text-anchor="middle" class="tn">{{ t.code }}</text>
        </g>
      </svg>
    </div>

    <div class="info" [class.empty]="!hovered && !selected">
      <ng-container *ngIf="hovered || selected">
        <strong>Diente {{ hovered || selected }}</strong> · {{ toothName(hovered || selected) }}
        <span class="pill" *ngIf="stateOf(hovered || selected) as st" [style.background]="condColor(st.conditionId)">
          {{ condLabel(st.conditionId) }}
        </span>
        <span *ngIf="stateOf(hovered || selected)?.procedure"> · {{ stateOf(hovered || selected)?.procedure }}</span>
        <span class="muted" *ngIf="!stateOf(hovered || selected)"> · sin registro</span>
      </ng-container>
      <span *ngIf="!hovered && !selected">Pasa el mouse sobre un diente para ver su estado; haz clic para marcarlo.</span>
    </div>

    <div class="editor" *ngIf="selected">
      <h4>Marcar diente {{ selected }}</h4>
      <div class="conds">
        <button type="button" *ngFor="let c of conditions" [class.on]="current?.conditionId===c.id"
                [style.borderColor]="c.color" (click)="setCondition(c.id)">
          <i [style.background]="c.color"></i>{{ c.label }}
        </button>
      </div>
      <ng-container *ngIf="current">
        <input placeholder="Procedimiento (ej. Obturación, endodoncia)" [(ngModel)]="current.procedure" />
        <input placeholder="Notas del diente" [(ngModel)]="current.notes" />
        <button type="button" class="link" (click)="remove()">Quitar registro de este diente</button>
      </ng-container>
    </div>
  </section>

  <!-- ============ FOTOS ============ -->
  <!-- Se oculta en vez de destruirse para no perder de vista una subida al cambiar de pestaña. -->
  <section *ngIf="data.canTeeth" [hidden]="tab!=='photos'">
    <app-patient-photos [patientId]="item.patientId ?? item.patient?.id" [clinicalHistoryId]="item.id"
                        [editable]="item.statusId !== 3"></app-patient-photos>
    <p>Las fotos se guardan al subirlas, sin necesidad de "Guardar cambios".</p>
  </section>

  <footer>
    <button type="button" class="btn ghost" (click)="close()">Cancelar</button>
    <button type="button" class="btn green" [disabled]="saving" (click)="save()">{{ saving ? 'Guardando...' : 'Guardar cambios' }}</button>
  </footer>
</div>`,
  styles: [`
    .mch { padding: 22px; color:#1e293b; }
    header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:14px; }
    .who { display:flex; gap:12px; align-items:center; }
    .avatar { width:46px; height:46px; border-radius:50%; background:linear-gradient(135deg,#4f46e5,#0ea5e9); color:#fff; font-weight:800; display:flex; align-items:center; justify-content:center; }
    h2 { margin:0; font-size:20px; font-weight:800; }
    p { margin:2px 0 0; color:#64748b; font-size:13px; display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
    .st { font-size:11px; font-weight:700; padding:2px 9px; border-radius:999px; }
    .st-pending{background:#fef3c7;color:#b45309}.st-confirmed{background:#dbeafe;color:#1d4ed8}.st-done{background:#dcfce7;color:#15803d}.st-cancel{background:#fee2e2;color:#b91c1c}
    .x { background:none; border:0; font-size:18px; cursor:pointer; color:#94a3b8; }
    .tabs { display:flex; gap:6px; padding:5px; background:#f1f5f9; border-radius:14px; margin-bottom:16px; }
    .tabs button { flex:1; border:0; background:transparent; padding:10px; border-radius:10px; cursor:pointer; font-weight:600; color:#64748b; }
    .tabs button.active { background:#fff; color:#16a34a; box-shadow:0 2px 8px rgb(15 23 42/10%); }
    .badge { background:#16a34a; color:#fff; border-radius:999px; font-size:11px; padding:1px 7px; margin-left:4px; }
    .form { display:flex; flex-direction:column; gap:8px; }
    .grid2 { display:grid; grid-template-columns:1fr 1fr; gap:14px; } @media(max-width:640px){ .grid2{grid-template-columns:1fr;} }
    label { font-size:13px; font-weight:600; color:#475569; }
    input:not([type=checkbox]), textarea { border:1.5px solid #e2e8f0; border-radius:12px; padding:10px 12px; font-size:14px; font-family:inherit; outline:none; width:100%; box-sizing:border-box; }
    input:focus, textarea:focus { border-color:#22c55e; box-shadow:0 0 0 3px #bbf7d0; }
    .pay { display:flex; gap:20px; align-items:flex-end; } .pay > div { flex:1; }
    .check { display:flex; gap:6px; align-items:center; font-weight:600; }
    .chips { display:flex; gap:6px; flex-wrap:wrap; margin-top:4px; }
    .chip { color:#fff; font-size:12px; font-weight:700; padding:3px 10px; border-radius:999px; cursor:pointer; }

    .legend { display:flex; gap:14px; flex-wrap:wrap; align-items:center; margin-bottom:10px; font-size:12px; font-weight:600; color:#475569; }
    .lg i, .conds i { display:inline-block; width:10px; height:10px; border-radius:50%; margin-right:5px; }
    .legend .check { margin-left:auto; }
    .mouth { background:linear-gradient(#fff,#f8fafc); border:1px solid #e2e8f0; border-radius:20px; padding:16px 8px; overflow-x:auto; display:flex; flex-direction:column; align-items:center; gap:18px; }
    .seg { display:flex; background:#dcfce7; border-radius:999px; padding:3px; }
    .seg button { border:0; background:transparent; border-radius:999px; padding:6px 16px; font-weight:700; font-size:12px; color:#16a34a; cursor:pointer; }
    .seg button.on { background:#16a34a; color:#fff; }
    .odo { width:100%; max-width:520px; height:auto; }
    .tg { cursor:pointer; }
    .tg path:first-child { transition:transform .12s; transform-box:fill-box; transform-origin:center; }
    .tg.hov > g > path:first-child, .tg:hover > g > path:first-child { transform:scale(1.12); filter:drop-shadow(0 3px 5px rgb(15 23 42/35%)); }
    .tg.sel > g > path:first-child { filter:drop-shadow(0 0 5px #22c55e); }
    .tn { font-size:10px; font-weight:800; fill:#64748b; pointer-events:none; }
    .tg.sel .tn { fill:#16a34a; }
    .info { margin-top:12px; padding:10px 14px; border-radius:12px; background:#eef2ff; color:#3730a3; font-size:13px; min-height:20px; display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
    .info.empty { background:#f8fafc; color:#94a3b8; }
    .pill { color:#fff; font-size:11px; font-weight:700; padding:2px 9px; border-radius:999px; }
    .muted { color:#94a3b8; }
    .editor { margin-top:12px; padding:14px; border-radius:14px; background:#f8fafc; display:flex; flex-direction:column; gap:8px; }
    .editor h4 { margin:0; font-weight:800; }
    .conds { display:flex; gap:8px; flex-wrap:wrap; }
    .conds button { border:2px solid #cbd5e1; background:#fff; border-radius:10px; padding:7px 12px; font-weight:600; cursor:pointer; display:flex; align-items:center; }
    .conds button.on { background:#1e293b; color:#fff; }
    .link { background:none; border:0; color:#ef4444; cursor:pointer; font-size:13px; align-self:flex-start; padding:0; }
    footer { display:flex; justify-content:flex-end; gap:10px; margin-top:18px; }
    .btn { border:0; border-radius:12px; padding:11px 22px; font-weight:700; cursor:pointer; }
    .btn.green { background:#16a34a; color:#fff; } .btn.ghost { background:#f1f5f9; color:#475569; }
    .btn:disabled { opacity:.5; }
  `]
})
export class ManageClinicalHistoryComponent implements OnInit {
  item: any;
  tab: 'data' | 'teeth' | 'photos' = 'data';
  saving = false;

  motive = ''; diagnostic = ''; observations = '';
  totalCost: number | null = null; wasPaid = false;

  conditions = [
    { id: 1, label: 'Sano', color: '#60a5fa', fill: '#dbeafe', text: '#1d4ed8' },
    { id: 2, label: 'Caries', color: '#f87171', fill: '#fee2e2', text: '#b91c1c' },
    { id: 3, label: 'Tratado', color: '#16a34a', fill: '#4ade80', text: '#064e3b' },
    { id: 4, label: 'Ausente', color: '#6b7280', fill: '#9ca3af', text: '#ffffff' },
  ];

  geom: OdontogramGeom = { width: 0, height: 0, teeth: [], gums: [] };
  toothPath = toothPath;
  fissure = fissure;

  teeth = new Map<number, ToothState>();
  selected: number | null = null;
  hovered: number | null = null;
  showChild = false;

  constructor(
    private service: PatientService,
    private ref: MatDialogRef<ManageClinicalHistoryComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { item: any; canTeeth: boolean; tab?: 'data' | 'teeth' | 'photos' },
  ) { this.item = data.item; if (data.tab) { this.tab = data.tab; } }

  ngOnInit(): void {
    this.buildArches();
    this.motive = this.item.motive ?? '';
    this.diagnostic = this.item.diagnostic ?? '';
    this.observations = this.item.observations ?? '';
    this.totalCost = this.item.totalCost ?? null;
    this.wasPaid = !!this.item.wasPaid;

    if (this.data.canTeeth) {
      this.service.getClinicalHistoryTeeth(this.item.id).subscribe({
        next: (rows) => {
          (rows ?? []).forEach((t: any) =>
            this.teeth.set(t.toothCode, {
              toothCode: t.toothCode, conditionId: t.conditionId, procedure: t.procedure ?? '', notes: t.notes ?? '',
            }));
          this.teeth = new Map(this.teeth);
        },
        error: () => { /* sin dientes registrados */ },
      });
    }
  }

  get initials(): string {
    const p = this.item.patient;
    return `${(p?.firstName ?? '?')[0]}${(p?.lastName ?? '')[0] ?? ''}`.toUpperCase();
  }
  get statusLabel(): string { return ['Pendiente', 'Confirmada', 'Atendida', 'Cancelada'][this.item.statusId] ?? '—'; }
  get statusClass(): string { return ['st-pending', 'st-confirmed', 'st-done', 'st-cancel'][this.item.statusId] ?? ''; }

  get teethList(): ToothState[] { return Array.from(this.teeth.values()).sort((a, b) => a.toothCode - b.toothCode); }

  buildArches() { this.geom = buildOdontogram(this.showChild); }

  setChild(v: boolean) { this.showChild = v; this.selected = null; this.buildArches(); }
  trackTooth(_: number, t: { code: number }) { return t.code; }

  toothName(n: number | null): string {
    if (!n) { return ''; }
    const u = n % 10, q = Math.floor(n / 10);
    const child = q >= 5;
    const names = child
      ? ['', 'Incisivo central', 'Incisivo lateral', 'Canino', 'Primer molar', 'Segundo molar']
      : ['', 'Incisivo central', 'Incisivo lateral', 'Canino', 'Primer premolar', 'Segundo premolar', 'Primer molar', 'Segundo molar', 'Tercer molar'];
    const side = ({ 1: 'superior derecho', 2: 'superior izquierdo', 3: 'inferior izquierdo', 4: 'inferior derecho',
                    5: 'superior derecho', 6: 'superior izquierdo', 7: 'inferior izquierdo', 8: 'inferior derecho' } as any)[q];
    return `${names[u] ?? 'Pieza'} ${side ?? ''}${child ? ' (temporal)' : ''}`;
  }

  stateOf(n: number | null): ToothState | undefined { return n ? this.teeth.get(n) : undefined; }
  get current(): ToothState | undefined { return this.stateOf(this.selected); }
  condColor(id: number): string { return this.conditions.find((c) => c.id === id)?.color ?? '#94a3b8'; }
  condLabel(id: number): string { return this.conditions.find((c) => c.id === id)?.label ?? ''; }
  private cond(n: number) { return this.conditions.find((c) => c.id === this.teeth.get(n)?.conditionId); }
  fillOf(n: number): string { return this.cond(n)?.fill ?? '#fffdf8'; }
  borderOf(n: number): string { return this.cond(n)?.color ?? '#bdb3a3'; }
  textOf(n: number): string { return this.cond(n)?.text ?? '#64748b'; }

  select(n: number) { this.selected = this.selected === n ? null : n; }
  goTooth(n: number) {
    this.tab = 'teeth';
    this.setChild(n > 50);
    this.selected = n;
  }

  setCondition(id: number) {
    if (!this.selected) { return; }
    const t = this.teeth.get(this.selected);
    if (t) { t.conditionId = id; }
    else { this.teeth.set(this.selected, { toothCode: this.selected, conditionId: id, procedure: '', notes: '' }); }
    this.teeth = new Map(this.teeth);
  }

  remove() {
    if (this.selected) { this.teeth.delete(this.selected); this.teeth = new Map(this.teeth); }
  }

  close(saved = false) { this.ref.close(saved); }

  save() {
    this.saving = true;
    this.service.updateCita(this.item.id, {
      motive: this.motive, diagnostic: this.diagnostic, observations: this.observations,
      totalCost: this.totalCost, wasPaid: this.wasPaid,
    }).subscribe({
      next: () => {
        if (!this.data.canTeeth) { return this.done(); }
        const payload = Array.from(this.teeth.values()).map((t) => ({
          toothCode: t.toothCode, conditionId: t.conditionId,
          procedure: t.procedure || null, notes: t.notes || null,
        }));
        this.service.saveClinicalHistoryTeeth(this.item.id, payload).subscribe({
          next: () => this.done(),
          error: (e) => this.fail(e),
        });
      },
      error: (e) => this.fail(e),
    });
  }

  private done() {
    this.saving = false;
    Swal.fire({ position: 'top-end', icon: 'success', title: 'Historia guardada', showConfirmButton: false, timer: 1400 });
    this.close(true);
  }

  private fail(e: any) {
    this.saving = false;
    Swal.fire({ icon: 'error', title: 'No se pudo guardar', text: e?.error?.message ?? e?.message ?? 'Intenta nuevamente' });
  }
}
