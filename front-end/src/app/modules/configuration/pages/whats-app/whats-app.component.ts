import { Component, OnDestroy } from '@angular/core';
import { ConfigurationService } from '../../services/configuration.service';
import { WhatsappQr } from '../../../../shared/interfaces/http/IResponse';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import * as signalR from '@microsoft/signalr';
import Swal from 'sweetalert2';

interface WaEvent { time: Date; type: string; text: string; }

@Component({
  selector: 'app-whats-app',
  templateUrl: './whats-app.component.html',
  styleUrls: ['./whats-app.component.scss']
})
export class WhatsAppComponent implements OnDestroy {

  imageqr: string | null = null;
  form: FormGroup;
  sessionActive: boolean = false;
  labelText: string = 'Escanear tu WhatsApp para enviar los comprobantes a tus clientes';

  /** Imagen adjunta (base64 sin prefijo) y su vista previa. */
  imageBase64: string | null = null;
  imagePreview: string | null = null;
  sending = false;
  tab: 'text' | 'image' | 'log' = 'text';

  setTab(t: 'text' | 'image' | 'log') {
    this.tab = t;
    if (t === 'text') { this.imageBase64 = null; this.imagePreview = null; }
  }

  events: WaEvent[] = [];
  live = false;
  private hub?: signalR.HubConnection;

  constructor(private service: ConfigurationService, private fb: FormBuilder) {
    this.form = this.fb.group({
      number: [null, [Validators.required, Validators.pattern(/^\+?\d[\d\s-]{6,17}$/)]],
      text: [null],
    });
    this.getStatus();
    this.connectHub();
  }

  ngOnDestroy(): void {
    this.hub?.stop();
  }

  // ---------- Tiempo real (SignalR) ----------
  private connectHub() {
    this.hub = new signalR.HubConnectionBuilder()
      .withUrl(this.service.hubUrl, { withCredentials: false })
      .withAutomaticReconnect()
      .build();

    this.hub.on('WhatsAppEvent', (evt: { type: string; data: any }) => this.onEvent(evt));
    this.hub.onclose(() => (this.live = false));
    this.hub.onreconnected(() => { this.live = true; this.getStatus(); });

    this.hub.start()
      .then(() => (this.live = true))
      .catch(() => (this.live = false));
  }

  private onEvent(evt: { type: string; data: any }) {
    const d = evt?.data ?? {};
    switch (evt?.type) {
      case 'ready':
        this.sessionActive = true;
        this.labelText = 'Tu sessión esta activada correctamente!';
        this.push('ready', `WhatsApp conectado${d.name ? ' como ' + d.name : ''}${d.number ? ' (' + d.number + ')' : ''}`);
        break;
      case 'disconnected':
        this.sessionActive = false;
        this.imageqr = null;
        this.labelText = 'Escanear tu WhatsApp para enviar los comprobantes a tus clientes';
        this.push('disconnected', 'WhatsApp se desconectó');
        break;
      case 'message':
        this.push('message', `${d.from ?? d.number ?? 'Cliente'}: ${d.text ?? d.body ?? '(mensaje)'}`);
        break;
      default:
        this.push(evt?.type ?? 'event', JSON.stringify(d));
    }
  }

  private push(type: string, text: string) {
    this.events = [{ time: new Date(), type, text }, ...this.events].slice(0, 50);
  }

  // ---------- Sesión ----------
  getStatus() {
    this.service.getStatusWhatsApp().subscribe((resp: any) => {
      try {
        const jsonObject = JSON.parse(resp.response);
        if (jsonObject.statusCode === 'COD000') {
          this.sessionActive = true;
          this.labelText = 'Tu sessión esta activada correctamente!';
          this.imageqr = 'https://www.shutterstock.com/image-vector/mobile-payment-success-received-tranfer-260nw-2471583209.jpg';
        }
      } catch { /* respuesta sin JSON: servicio no disponible */ }
    });
  }

  generateQr() {
    this.service.generateCodeQrWhatsApp().subscribe((resp: WhatsappQr) => {
      if (resp.success) {
        const jsonObject = JSON.parse(resp.image);
        this.imageqr = `data:image/png;base64,${jsonObject.response}`;
        this.sessionActive = true;
        this.labelText = 'Tu sessión esta activada correctamente!';
      } else {
        this.showError(resp?.message);
      }
    }, (err: any) => this.showError(err?.error?.message || err?.message));
  }

  private showError(message?: string) {
    Swal.fire({
      icon: 'error',
      title: 'No se pudo generar el QR',
      text: message || 'Ocurrió un problema al conectar con WhatsApp. Intenta nuevamente.'
    });
  }

  closeSession() {
    this.service.closeSessionWhatsApp().subscribe((resp: any) => {
      this.sessionActive = false;
      this.imageqr = null;
      this.labelText = 'Escanear tu WhatsApp para enviar los comprobantes a tus clientes';
    });
  }

  // ---------- Envío ----------
  onFile(ev: Event) {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      return this.fail('La imagen debe ser JPG, PNG o WebP');
    }
    if (file.size > 5 * 1024 * 1024) {
      return this.fail('La imagen no puede superar 5 MB');
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      this.imagePreview = dataUrl;
      this.imageBase64 = dataUrl.split(',')[1];
    };
    reader.readAsDataURL(file);
  }

  clearImage(input?: HTMLInputElement) {
    this.imageBase64 = null;
    this.imagePreview = null;
    if (input) input.value = '';
  }

  save(): void {
    if (this.form.invalid) return this.fail('Escribe el número con código de país (ej. 59171234567)');
    const number = String(this.form.value.number).replace(/[^\d]/g, '');
    const text = (this.form.value.text ?? '').trim();
    if (!text && !this.imageBase64) return this.fail('Escribe un mensaje o adjunta una imagen');

    this.sending = true;
    const request = this.imageBase64
      ? this.service.sendImageWhatsApp({ number, caption: text || ' ', image: this.imageBase64 })
      : this.service.SendMessageWhatsApp({ number, text });

    request.subscribe({
      next: (resp: any) => {
        this.sending = false;
        if (resp?.status === false) return this.fail(resp?.message || 'No se pudo enviar');
        Swal.fire({ position: 'top-end', icon: 'success', title: 'Mensaje enviado', showConfirmButton: false, timer: 1500 });
        this.push('sent', `Enviado a ${number}${this.imageBase64 ? ' (con imagen)' : ''}`);
        this.form.patchValue({ text: null });
        this.imageBase64 = null;
        this.imagePreview = null;
      },
      error: (err: any) => {
        this.sending = false;
        this.fail(err?.error?.message || err?.message || 'No se pudo enviar');
      }
    });
  }

  private fail(text: string) {
    Swal.fire({ icon: 'error', title: 'Ocurrió un problema', text });
  }
}
