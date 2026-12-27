import { Component, Input, OnChanges, OnDestroy, TemplateRef, ViewChild } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import Swal from 'sweetalert2';
import { ClinicalFile, ClinicalPhotoService } from 'app/modules/patient/services/clinical-photo.service';

interface Photo { file: ClinicalFile; thumb: string | SafeUrl; full: string | SafeUrl; }

const MAX_PER_PICK = 5;

/** Fotos clínicas: el doctor las sube, las amplía y las elimina. Sin cita muestra todas las del paciente. */
@Component({
  selector: 'app-patient-photos',
  template: `
<p class="hint" *ngIf="loading">Cargando fotos…</p>
<p class="hint" *ngIf="failed">
  No se pudieron cargar las fotos. <button type="button" class="retry" (click)="load()">Reintentar</button>
</p>
<p class="hint" *ngIf="!loading && !failed && !photos.length">Aún no hay fotos.</p>

<div class="grid" *ngIf="photos.length">
  <button type="button" class="thumb" *ngFor="let p of photos; trackBy: trackPhoto" (click)="view(p)"
          [attr.aria-label]="'Ver foto del ' + (p.file.createdAt | date:'dd/MM/yyyy')">
    <img [src]="p.thumb" alt="" loading="lazy" />
    <span>{{ p.file.createdAt | date:'dd/MM/yyyy' }}</span>
  </button>
</div>

<ng-container *ngIf="editable && !loading && !failed">
  <input #picker type="file" accept="image/*" multiple hidden (change)="pick(picker)" />
  <button type="button" class="add" [disabled]="!!progress" (click)="picker.click()">{{ progress || '📷 Agregar fotos' }}</button>
</ng-container>

<ng-template #viewer let-p>
  <div class="viewer">
    <img [src]="p.full" [alt]="p.file.fileName" />
    <footer>
      <button type="button" class="del" *ngIf="editable" (click)="confirmRemove(p)">Eliminar</button>
      <button type="button" class="ok" (click)="viewerRef?.close()">Cerrar</button>
    </footer>
  </div>
</ng-template>`,
  styles: [`
    :host { display:block; }
    .hint { color:#64748b; font-size:13px; text-align:center; padding:16px 0; margin:0; }
    .retry { border:0; background:none; color:#16a34a; font-weight:700; cursor:pointer; text-decoration:underline; }
    .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(120px,1fr)); gap:12px; margin-bottom:14px; }
    .thumb { border:0; background:none; padding:0; cursor:pointer; font-size:12px; color:#64748b; }
    .thumb img { width:100%; aspect-ratio:1; object-fit:cover; border-radius:12px; background:#f1f5f9; display:block; margin-bottom:4px; }
    .thumb:hover img { box-shadow:0 0 0 3px #bbf7d0; }
    .add { width:100%; border:1.5px dashed #86efac; background:#f0fdf4; color:#15803d; font-weight:700; border-radius:12px; padding:12px; cursor:pointer; }
    .add:disabled { opacity:.6; cursor:default; }
    .viewer { padding:14px; }
    .viewer img { display:block; max-width:100%; max-height:76vh; margin:0 auto; border-radius:8px; }
    .viewer footer { display:flex; justify-content:flex-end; gap:10px; margin-top:12px; }
    .viewer footer button { border:0; border-radius:12px; padding:10px 20px; font-weight:700; cursor:pointer; }
    .ok { background:#f1f5f9; color:#475569; } .del { background:#fee2e2; color:#b91c1c; }
  `],
})
export class PatientPhotosComponent implements OnChanges, OnDestroy {
  @Input() patientId!: number;
  @Input() clinicalHistoryId?: number;
  @Input() editable = true;
  @ViewChild('viewer') viewer!: TemplateRef<unknown>;

  photos: Photo[] = [];
  loading = false;
  failed = false;
  progress = '';
  viewerRef?: MatDialogRef<unknown>;

  private objectUrls: string[] = [];
  private loadId = 0;
  private destroyed = false;

  constructor(private service: ClinicalPhotoService, private dialog: MatDialog, private sanitizer: DomSanitizer) {}

  ngOnChanges(): void { this.load(); }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.revoke();
  }

  trackPhoto(_: number, p: Photo) { return p.file.id; }

  async load(): Promise<void> {
    if (!this.patientId) { return; }
    const id = ++this.loadId;
    this.loading = true;
    this.failed = false;
    this.photos = [];
    this.revoke();
    await Promise.resolve(); // la barra de carga global no puede cambiar durante la detección de cambios
    try {
      const files = await this.service.getPhotos(this.patientId, this.clinicalHistoryId);
      const photos = await Promise.all(files.map((f) => this.toPhoto(f)));
      if (id === this.loadId) { this.photos = photos; }
    } catch {
      if (id === this.loadId) { this.failed = true; }
    } finally {
      if (id === this.loadId) { this.loading = false; }
    }
  }

  async pick(input: HTMLInputElement): Promise<void> {
    const files = Array.from(input.files ?? []);
    input.value = ''; // permite volver a elegir el mismo archivo
    if (!files.length) { return; }
    if (files.length > MAX_PER_PICK) {
      Swal.fire({ icon: 'info', title: 'Demasiadas fotos', text: `Elige hasta ${MAX_PER_PICK} fotos a la vez.` });
      return;
    }
    this.progress = 'Subiendo foto…';
    try {
      const recordId = await this.service.ensureRecord(this.patientId);
      for (let i = 0; i < files.length; i++) {
        if (files.length > 1) { this.progress = `Subiendo foto ${i + 1} de ${files.length}…`; }
        const saved = await this.service.uploadPhoto(recordId, files[i], this.clinicalHistoryId);
        // Cada foto aparece al terminar: si una falla, las anteriores ya quedaron guardadas.
        this.photos = [await this.toPhoto(saved), ...this.photos];
      }
    } catch (e) {
      this.showError('No se pudo subir la foto', e);
    } finally {
      this.progress = '';
    }
  }

  view(p: Photo): void {
    this.viewerRef = this.dialog.open(this.viewer, { data: p, maxWidth: '94vw', maxHeight: '94vh', autoFocus: false });
  }

  async confirmRemove(p: Photo): Promise<void> {
    this.viewerRef?.close();
    const answer = await Swal.fire({
      icon: 'warning', title: 'Eliminar foto', text: '¿Eliminar esta foto del expediente? No se puede deshacer.',
      showCancelButton: true, confirmButtonText: 'Eliminar', cancelButtonText: 'Volver', confirmButtonColor: '#dc2626',
    });
    if (!answer.isConfirmed) { return; }
    this.progress = 'Eliminando foto…';
    try {
      await this.service.deletePhoto(p.file);
      this.photos = this.photos.filter((x) => x.file.id !== p.file.id);
    } catch (e) {
      this.showError('No se pudo eliminar', e);
    } finally {
      this.progress = '';
    }
  }

  private async toPhoto(file: ClinicalFile): Promise<Photo> {
    if (file.url) { return { file, thumb: this.service.cloudUrl(file, 300), full: this.service.cloudUrl(file) }; }
    try {
      const url = URL.createObjectURL(await this.service.download(file));
      if (this.destroyed) { URL.revokeObjectURL(url); } else { this.objectUrls.push(url); }
      const safe = this.sanitizer.bypassSecurityTrustUrl(url); // Angular bloquea blob: en <img>
      return { file, thumb: safe, full: safe };
    } catch {
      return { file, thumb: '', full: '' }; // una foto ilegible no debe ocultar las demás
    }
  }

  private revoke(): void {
    this.objectUrls.forEach((u) => URL.revokeObjectURL(u));
    this.objectUrls = [];
  }

  private showError(title: string, e: any): void {
    // El interceptor global ya avisa de los 401 y 403.
    if (e?.status === 401 || e?.status === 403) { return; }
    const text = e?.status === 413 ? 'La foto es demasiado pesada.' : e?.error?.title ?? e?.error?.message ?? 'Intenta nuevamente.';
    Swal.fire({ icon: 'error', title, text });
  }
}
