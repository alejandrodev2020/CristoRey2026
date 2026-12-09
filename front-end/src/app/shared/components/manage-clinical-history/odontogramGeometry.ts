/**
 * Geometría del odontograma (vista oclusal, numeración FDI).
 * Archivo puro, sin dependencias: se copia tal cual en el panel web (front-end) y en la app.
 */
export interface ToothGeom {
  code: number;
  /** Centro de la pieza dentro del lienzo. */
  x: number;
  y: number;
  /** Rotación en grados (la pieza sigue la curva de la arcada). */
  rot: number;
  /** Ancho (a lo largo de la arcada) y fondo (hacia adentro de la boca). */
  w: number;
  d: number;
  /** Posición del número, fuera de la arcada. */
  lx: number;
  ly: number;
  /** 'molar' | 'premolar' | 'canine' | 'incisor' */
  kind: string;
}

export interface OdontogramGeom {
  width: number;
  height: number;
  teeth: ToothGeom[];
  /** Encía: un trazo grueso por arcada (detrás de los dientes). */
  gums: {d: string; width: number}[];
}

// Medidas por posición desde la línea media (1 = incisivo central ... 8 = tercer molar).
const PERM_W = [24, 19, 22, 22, 22, 32, 32, 28];
const PERM_D = [15, 15, 21, 25, 25, 33, 33, 29];
const PERM_K = ['incisor', 'incisor', 'canine', 'premolar', 'premolar', 'molar', 'molar', 'molar'];
const PRIM_W = [21, 17, 20, 27, 31];
const PRIM_D = [13, 13, 19, 27, 30];
const PRIM_K = ['incisor', 'incisor', 'canine', 'molar', 'molar'];

const GAP = 1;
const SCALE = 1.3;
const MARGIN = 30;

/** Curva elíptica (mitad derecha de la arcada superior, frente arriba), parametrizada por longitud de arco. */
const RATIO = 1.12; // alto / ancho del semieje
const T_MAX = 1.85; // un poco más de 90°: los molares se curvan hacia adentro

function makeCurve(a: number) {
  const b = a * RATIO;
  const pts: {x: number; y: number; s: number}[] = [];
  let s = 0;
  let px = 0;
  let py = 0;
  const N = 2000;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * T_MAX;
    const x = a * Math.sin(t);
    const y = b * (1 - Math.cos(t));
    if (i > 0) s += Math.hypot(x - px, y - py);
    pts.push({x, y, s});
    px = x;
    py = y;
  }
  const at = (len: number) => {
    let i = 1;
    while (i < pts.length - 1 && pts[i].s < len) i++;
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const t = p1.s === p0.s ? 0 : (len - p0.s) / (p1.s - p0.s);
    return {
      x: p0.x + (p1.x - p0.x) * t,
      y: p0.y + (p1.y - p0.y) * t,
      tx: p1.x - p0.x,
      ty: p1.y - p0.y,
    };
  };
  return {at, length: s, b};
}

export function buildOdontogram(primary: boolean): OdontogramGeom {
  const W = (primary ? PRIM_W : PERM_W).map(v => v * SCALE);
  const D = (primary ? PRIM_D : PERM_D).map(v => v * SCALE);
  const K = primary ? PRIM_K : PERM_K;
  const total = W.reduce((a, b) => a + b, 0) + GAP * W.length;
  // Elegimos el tamaño de la elipse para que las piezas llenen el arco hasta un ~97%.
  const unit = makeCurve(1).length;
  const aAxis = total / (unit * 0.97);
  const {at, b: bAxis} = makeCurve(aAxis);

  // Cuadrantes: [izquierda del observador, derecha del observador] para cada arcada.
  const quads = primary ? {upper: [5, 6], lower: [8, 7]} : {upper: [1, 2], lower: [4, 3]};

  type Raw = Omit<ToothGeom, 'x' | 'y' | 'lx' | 'ly'> & {x: number; y: number; nx: number; ny: number};
  const raw: {upper: boolean; list: Raw[]}[] = [];
  let endY = 0;

  [true, false].forEach(upper => {
    const list: Raw[] = [];
    const [ql, qr] = upper ? quads.upper : quads.lower;
    [ql, qr].forEach((q, side) => {
      let s = GAP / 2;
      for (let i = 0; i < W.length; i++) {
        const mid = s + W[i] / 2;
        const p = at(mid);
        const sign = side === 0 ? -1 : 1; // izquierda del observador: x negativo
        const x = p.x * sign;
        const y = p.y;
        const ang = Math.atan2(p.ty, p.tx * sign);
        // Normal que apunta hacia afuera de la boca.
        let nx = -p.ty * sign;
        let ny = p.tx;
        const len = Math.hypot(nx, ny) || 1;
        nx /= len;
        ny /= len;
        const cx = 0;
        const cy = bAxis;
        if (nx * (x - cx) + ny * (y - cy) < 0) {
          nx = -nx;
          ny = -ny;
        }
        list.push({
          code: q * 10 + (i + 1),
          x,
          y,
          rot: (ang * 180) / Math.PI,
          w: W[i],
          d: D[i],
          kind: K[i],
          nx,
          ny,
        });
        endY = Math.max(endY, y + D[i]);
        s += W[i] + GAP;
      }
    });
    raw.push({upper, list});
  });

  const gap = 48;
  const lowerBase = endY * 2 + gap; // línea media inferior: espejo vertical de la superior
  const teeth: ToothGeom[] = [];
  raw.forEach(({upper, list}) => {
    list.forEach(t => {
      const y = upper ? t.y : lowerBase - t.y;
      const rot = upper ? t.rot : -t.rot;
      const ny = upper ? t.ny : -t.ny;
      const out = t.d / 2 + 11;
      teeth.push({
        code: t.code,
        x: t.x,
        y,
        rot,
        w: t.w,
        d: t.d,
        kind: t.kind,
        lx: t.x + t.nx * out,
        ly: y + ny * out,
      });
    });
  });

  const minX = Math.min(...teeth.map(t => Math.min(t.x - t.w, t.lx - 8)));
  const maxX = Math.max(...teeth.map(t => Math.max(t.x + t.w, t.lx + 8)));
  const minY = Math.min(...teeth.map(t => Math.min(t.y - t.d, t.ly - 8)));
  const maxY = Math.max(...teeth.map(t => Math.max(t.y + t.d, t.ly + 8)));
  const dx = MARGIN - minX;
  const dy = MARGIN - minY;
  const gumW = Math.max(...D) + 18;
  const gumPaths = [0, 1].map(ai => {
    const slice = teeth.slice(ai * W.length * 2, (ai + 1) * W.length * 2);
    const l = slice.slice(0, W.length).reverse();
    const r = slice.slice(W.length);
    const pts = [...l, ...r].map(t => ({x: t.x + dx, y: t.y + dy}));
    return {d: pts.map((q, i) => `${i ? 'L' : 'M'} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' '), width: gumW};
  });
  return {
    gums: gumPaths,
    width: maxX - minX + MARGIN * 2,
    height: maxY - minY + MARGIN * 2,
    teeth: teeth.map(t => ({...t, x: t.x + dx, y: t.y + dy, lx: t.lx + dx, ly: t.ly + dy})),
  };
}

/** Contorno realista de la corona (vista oclusal) en coordenadas locales. */
export function toothPath(t: Pick<ToothGeom, 'kind' | 'w' | 'd'>): string {
  const w = t.w;
  const d = t.d;
  const f = (n: number) => n.toFixed(2);
  const P = (...v: number[]) => v.map(f).join(' ');
  if (t.kind === 'molar') {
    return (
      `M ${P(-w / 2, -d * 0.2)} C ${P(-w / 2, -d / 2, -w * 0.15, -d / 2, 0, -d * 0.4)} ` +
      `C ${P(w * 0.15, -d / 2, w / 2, -d / 2, w / 2, -d * 0.2)} ` +
      `C ${P(w * 0.56, 0, w * 0.5, d * 0.35, w * 0.3, d / 2)} ` +
      `C ${P(w * 0.1, d * 0.56, -w * 0.1, d * 0.56, -w * 0.3, d / 2)} ` +
      `C ${P(-w / 2, d * 0.35, -w * 0.56, 0, -w / 2, -d * 0.2)} Z`
    );
  }
  if (t.kind === 'premolar') {
    return (
      `M ${P(-w / 2, 0)} C ${P(-w / 2, -d / 2, -w * 0.12, -d * 0.5, 0, -d * 0.4)} ` +
      `C ${P(w * 0.12, -d * 0.5, w / 2, -d / 2, w / 2, 0)} ` +
      `C ${P(w / 2, d / 2, w * 0.12, d * 0.5, 0, d * 0.5)} ` +
      `C ${P(-w * 0.12, d * 0.5, -w / 2, d / 2, -w / 2, 0)} Z`
    );
  }
  if (t.kind === 'canine') {
    return (
      `M ${P(-w / 2, d * 0.15)} C ${P(-w / 2, -d * 0.3, -w * 0.15, -d * 0.45, 0, -d * 0.62)} ` +
      `C ${P(w * 0.15, -d * 0.45, w / 2, -d * 0.3, w / 2, d * 0.15)} ` +
      `C ${P(w / 2, d / 2, -w / 2, d / 2, -w / 2, d * 0.15)} Z`
    );
  }
  return (
    `M ${P(-w / 2, -d * 0.15)} C ${P(-w / 2, -d * 0.55, w / 2, -d * 0.55, w / 2, -d * 0.15)} ` +
    `L ${P(w / 2, d * 0.25)} C ${P(w / 2, d * 0.55, -w / 2, d * 0.55, -w / 2, d * 0.25)} Z`
  );
}

/** Líneas de fisura (oclusal) en coordenadas locales de la pieza. */
export function fissure(t: Pick<ToothGeom, 'kind' | 'w' | 'd'>): string {
  const {w, d, kind} = t;
  if (kind === 'molar') {
    return `M ${-w * 0.3} ${-d * 0.05} Q 0 ${d * 0.15} ${w * 0.3} ${-d * 0.05} M 0 ${-d * 0.3} L 0 ${d * 0.32}`;
  }
  if (kind === 'premolar') return `M ${-w * 0.28} 0 Q 0 ${d * 0.1} ${w * 0.28} 0`;
  return '';
}

/** Nombre legible de una pieza FDI, p. ej. "Primer molar superior derecho". */
export function toothName(n: number): string {
  const u = n % 10;
  const q = Math.floor(n / 10);
  const child = q >= 5;
  const names = child
    ? ['', 'Incisivo central', 'Incisivo lateral', 'Canino', 'Primer molar', 'Segundo molar']
    : ['', 'Incisivo central', 'Incisivo lateral', 'Canino', 'Primer premolar', 'Segundo premolar', 'Primer molar', 'Segundo molar', 'Tercer molar'];
  const side: Record<number, string> = {
    1: 'superior derecho', 2: 'superior izquierdo', 3: 'inferior izquierdo', 4: 'inferior derecho',
    5: 'superior derecho', 6: 'superior izquierdo', 7: 'inferior izquierdo', 8: 'inferior derecho',
  };
  return `${names[u] ?? 'Pieza'} ${side[q] ?? ''}${child ? ' (temporal)' : ''}`.trim();
}
