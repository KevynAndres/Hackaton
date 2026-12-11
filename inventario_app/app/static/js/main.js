/* ═══════════════════════════════════════════════════════
   main.js  –  Núcleo de la aplicación SIGIRT
   ═══════════════════════════════════════════════════════
   Responsabilidades:
     · Sesión y permisos
     · Navegación SPA (secciones)
     · Toast / alerts globales
     · API layer (fetch wrapper + modo demo)
     · Estado global compartido (window.APP)
   ═══════════════════════════════════════════════════════ */

'use strict';

/* ───────────────────────────────────────────────────────
   MODO DEMO
   Cambiar a false cuando el backend Flask esté disponible.
   ─────────────────────────────────────────────────────── */
const DEMO_MODE = true;
const API_BASE  = '/api';          // raíz de la API Flask

/* ───────────────────────────────────────────────────────
   DATOS DE DEMOSTRACIÓN
   ─────────────────────────────────────────────────────── */
const DEMO = {
  elementos: [
    { id:1, id_equipo:'EQ-001', id_serie:'SN-HP2024-001',   id_dispositivo:'SENA-608-001', nombre:'Portátil HP ProBook',  categoria:'Equipo',      cantidad:8,  estado:'Disponible', ubicacion:'608' },
    { id:2, id_equipo:'KT-001', id_serie:'',                 id_dispositivo:'SENA-RED-001', nombre:'Kit de Redes Cat6',    categoria:'Kit',         cantidad:5,  estado:'Disponible', ubicacion:'Taller Redes' },
    { id:3, id_equipo:'HE-001', id_serie:'SN-BSH2023-001',  id_dispositivo:'SENA-609-001', nombre:'Taladro Bosch',        categoria:'Herramienta', cantidad:3,  estado:'Disponible', ubicacion:'609' },
    { id:4, id_equipo:'MA-001', id_serie:'',                 id_dispositivo:'',             nombre:'Cable UTP (rollo)',    categoria:'Material',    cantidad:12, estado:'Disponible', ubicacion:'Centro Acopio' },
    { id:5, id_equipo:'EQ-002', id_serie:'SN-OSC2023-001',  id_dispositivo:'SENA-608-002', nombre:'Osciloscopio Digital', categoria:'Equipo',      cantidad:2,  estado:'Prestado',   ubicacion:'608' },
    { id:6, id_equipo:'HE-002', id_serie:'SN-RJ45-001',     id_dispositivo:'SENA-RED-002', nombre:'Crimpeadora RJ45',     categoria:'Herramienta', cantidad:0,  estado:'Agotado',    ubicacion:'Taller Redes' },
    { id:7, id_equipo:'EQ-003', id_serie:'SN-CSC2022-001',  id_dispositivo:'SENA-RED-003', nombre:'Switch 24p Cisco',     categoria:'Equipo',      cantidad:4,  estado:'Disponible', ubicacion:'Taller Redes' },
    { id:8, id_equipo:'MA-002', id_serie:'',                 id_dispositivo:'',             nombre:'Conector RJ45 (caja)', categoria:'Material',    cantidad:7,  estado:'Disponible', ubicacion:'Centro Acopio' },
  ],
  movimientos: [
    { id:1, tipo:'Ingreso',    elemento:'Portátil HP ProBook',  cantidad:3, fecha:'2026-12-05', responsable:'Luis Pérez',     ubicacion_origen:'',              ubicacion_destino:'608',          obs:'' },
    { id:2, tipo:'Salida',     elemento:'Cable UTP (rollo)',    cantidad:2, fecha:'2026-12-06', responsable:'Carlos Martínez',ubicacion_origen:'Centro Acopio', ubicacion_destino:'608',          obs:'Ficha 2847901' },
    { id:3, tipo:'Préstamo',   elemento:'Kit de Redes Cat6',    cantidad:1, fecha:'2026-12-08', responsable:'Ana Rodríguez',  ubicacion_origen:'Taller Redes',  ubicacion_destino:'',             obs:'' },
    { id:4, tipo:'Devolución', elemento:'Kit de Redes Cat6',    cantidad:1, fecha:'2026-12-09', responsable:'Ana Rodríguez',  ubicacion_origen:'',              ubicacion_destino:'Taller Redes', obs:'Sin novedad' },
    { id:5, tipo:'Ingreso',    elemento:'Conector RJ45 (caja)', cantidad:5, fecha:'2026-12-10', responsable:'Luis Pérez',     ubicacion_origen:'',              ubicacion_destino:'Centro Acopio',obs:'' },
  ],
  prestamos: [
    { id:1, elemento:'Osciloscopio Digital', id_equipo:'EQ-002', id_serie:'SN-OSC2023-001', id_dispositivo:'SENA-608-002', cantidad:1, recibe:'Ana Rodríguez', entrega:'Luis Pérez', autoriza:'Carlos Martínez', fecha_entrega:'2026-12-08', fecha_devolucion:'2026-12-15', estado:'Pendiente', obs:'' },
  ],
  usuarios: [
    { id:1, nombre:'Luis Pérez',      usuario:'lperez',     rol:'Administrador',       activo:true },
    { id:2, nombre:'Carlos Martínez', usuario:'cmartinez',  rol:'Encargado Inventario',activo:true },
    { id:3, nombre:'Ana Rodríguez',   usuario:'arodriguez', rol:'Instructor',           activo:true },
    { id:4, nombre:'Pedro Gómez',     usuario:'pgomez',     rol:'Encargado Acopio',     activo:true },
  ],
  nextId: { el:9, mov:6, pre:2, usr:5 },
};

/* ───────────────────────────────────────────────────────
   API LAYER  –  usa fetch() real si DEMO_MODE = false
   ─────────────────────────────────────────────────────── */
const API = {
  async get(endpoint) {
    if (DEMO_MODE) return Promise.resolve(demoGet(endpoint));
    const r = await fetch(API_BASE + endpoint, { credentials:'include' });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  async post(endpoint, body) {
    if (DEMO_MODE) return Promise.resolve(demoPost(endpoint, body));
    const r = await fetch(API_BASE + endpoint, {
      method:'POST', credentials:'include',
      headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  async put(endpoint, body) {
    if (DEMO_MODE) return Promise.resolve(demoPut(endpoint, body));
    const r = await fetch(API_BASE + endpoint, {
      method:'PUT', credentials:'include',
      headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  async del(endpoint) {
    if (DEMO_MODE) return Promise.resolve(demoDelete(endpoint));
    const r = await fetch(API_BASE + endpoint, { method:'DELETE', credentials:'include' });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
};

/* ── Generador de ID interno automático ─────────────── */
const ID_PREFIJOS = {
  Equipo:      'EQ',
  Herramienta: 'HE',
  Kit:         'KT',
  Material:    'MA',
  Consumible:  'CN',
};

function generarIdEquipo(categoria) {
  const prefijo = ID_PREFIJOS[categoria] || 'IT';
  const usados  = DEMO.elementos
    .filter(e => e.id_equipo && e.id_equipo.startsWith(prefijo + '-'))
    .map(e => parseInt(e.id_equipo.split('-')[1]) || 0);
  const siguiente = usados.length ? Math.max(...usados) + 1 : 1;
  return `${prefijo}-${String(siguiente).padStart(3, '0')}`;
}
function demoGet(ep) {
  if (ep === '/elementos')    return { ok:true, data: DEMO.elementos };
  if (ep === '/movimientos')  return { ok:true, data: DEMO.movimientos };
  if (ep === '/prestamos')    return { ok:true, data: DEMO.prestamos };
  if (ep === '/usuarios')     return { ok:true, data: DEMO.usuarios };
  return { ok:false, error:'Endpoint no encontrado en demo' };
}
function demoPost(ep, body) {
  if (ep === '/elementos') {
    // ID de equipo generado automático por categoría
    const id_equipo = generarIdEquipo(body.categoria);
    const nuevo = { id: DEMO.nextId.el++, id_equipo, ...body };
    DEMO.elementos.push(nuevo);
    return { ok:true, data: nuevo };
  }
  if (ep === '/ingresos') {
    const el = DEMO.elementos.find(e => e.id === body.elemento_id);
    if (!el) return { ok:false, error:'Elemento no encontrado.' };
    el.cantidad += body.cantidad;
    if (el.estado === 'Agotado' && el.cantidad > 0) el.estado = 'Disponible';
    const mov = { id: DEMO.nextId.mov++, tipo:'Ingreso', elemento: el.nombre, cantidad: body.cantidad,
                  fecha: body.fecha, responsable: body.responsable, ubicacion_origen:'',
                  ubicacion_destino: el.ubicacion, obs: body.obs||'' };
    DEMO.movimientos.push(mov);
    return { ok:true, data: mov };
  }
  if (ep === '/salidas') {
    const el = DEMO.elementos.find(e => e.id === body.elemento_id);
    if (!el) return { ok:false, error:'Elemento no encontrado.' };
    if (el.cantidad < body.cantidad) return { ok:false, error:`Stock insuficiente. Disponible: ${el.cantidad}.` };
    el.cantidad -= body.cantidad;
    if (el.cantidad === 0) el.estado = 'Agotado';
    const mov = { id: DEMO.nextId.mov++, tipo:'Salida', elemento: el.nombre, cantidad: body.cantidad,
                  fecha: body.fecha, responsable: body.solicitante, ubicacion_origen: el.ubicacion,
                  ubicacion_destino:'', obs: `Ficha ${body.ficha} – ${body.finalidad}` };
    DEMO.movimientos.push(mov);
    return { ok:true, data: mov };
  }
  if (ep === '/prestamos') {
    const el = DEMO.elementos.find(e => e.id === body.elemento_id);
    if (!el) return { ok:false, error:'Elemento no encontrado.' };
    if (el.estado !== 'Disponible' || el.cantidad < body.cantidad) return { ok:false, error:'Elemento no disponible para préstamo.' };
    if (body.fecha_devolucion < body.fecha_entrega) return { ok:false, error:'La fecha de devolución no puede ser anterior a la entrega.' };
    el.estado = 'Prestado';
    el.cantidad -= body.cantidad;
    const pre = { id: DEMO.nextId.pre++, ...body, elemento: el.nombre, codigo: el.codigo, estado:'Pendiente' };
    DEMO.prestamos.push(pre);
    const mov = { id: DEMO.nextId.mov++, tipo:'Préstamo', elemento: el.nombre, cantidad: body.cantidad,
                  fecha: body.fecha_entrega, responsable: body.recibe, ubicacion_origen: el.ubicacion,
                  ubicacion_destino:'', obs: body.obs||'' };
    DEMO.movimientos.push(mov);
    return { ok:true, data: pre };
  }
  if (ep === '/devoluciones') {
    const pre = DEMO.prestamos.find(p => p.id === body.prestamo_id);
    if (!pre) return { ok:false, error:'Préstamo no encontrado.' };
    const el  = DEMO.elementos.find(e => e.nombre === pre.elemento);
    pre.estado = 'Devuelto';
    pre.fecha_real = body.fecha_real;
    pre.estado_devolucion = body.estado_elemento;
    // Solo recuperar stock si no es pérdida total
    if (body.estado_elemento !== 'Pérdida') {
      if (el) { el.cantidad += pre.cantidad; el.estado = body.estado_elemento === 'Dañado' ? 'Mantenimiento' : 'Disponible'; }
    }
    const mov = { id: DEMO.nextId.mov++, tipo:'Devolución', elemento: pre.elemento, cantidad: pre.cantidad,
                  fecha: body.fecha_real, responsable: pre.recibe, ubicacion_origen:'',
                  ubicacion_destino: el ? el.ubicacion : '', obs: body.obs||'' };
    DEMO.movimientos.push(mov);
    return { ok:true, data: pre };
  }
  if (ep === '/usuarios') {
    if (DEMO.usuarios.find(u => u.usuario === body.usuario)) return { ok:false, error:'El usuario ya existe.' };
    const nu = { id: DEMO.nextId.usr++, ...body, activo:true };
    DEMO.usuarios.push(nu);
    return { ok:true, data: nu };
  }
  return { ok:false, error:'Endpoint no encontrado en demo' };
}
function demoPut(ep, body) {
  if (ep.startsWith('/elementos/')) {
    const id = parseInt(ep.split('/').pop());
    const idx = DEMO.elementos.findIndex(e => e.id === id);
    if (idx < 0) return { ok:false, error:'No encontrado.' };
    // Preservar id_equipo a menos que venga explícitamente en el body (solo Admin)
    const id_equipo = body.id_equipo || DEMO.elementos[idx].id_equipo;
    DEMO.elementos[idx] = { ...DEMO.elementos[idx], ...body, id_equipo };
    return { ok:true, data: DEMO.elementos[idx] };
  }
  if (ep.startsWith('/usuarios/')) {
    const id = parseInt(ep.split('/').pop());
    const idx = DEMO.usuarios.findIndex(u => u.id === id);
    if (idx < 0) return { ok:false, error:'No encontrado.' };
    DEMO.usuarios[idx] = { ...DEMO.usuarios[idx], ...body };
    return { ok:true, data: DEMO.usuarios[idx] };
  }
  return { ok:false, error:'Endpoint no encontrado en demo' };
}
function demoDelete(ep) {
  if (ep.startsWith('/elementos/')) {
    const id = parseInt(ep.split('/').pop());
    const idx = DEMO.elementos.findIndex(e => e.id === id);
    if (idx < 0) return { ok:false, error:'No encontrado.' };
    DEMO.elementos.splice(idx, 1);
    return { ok:true };
  }
  return { ok:false, error:'Endpoint no encontrado en demo' };
}

/* ───────────────────────────────────────────────────────
   TOAST
   ─────────────────────────────────────────────────────── */
function toast(msg, type='info', duration=3500) {
  const c = document.getElementById('toast-container');
  if (!c) return;
  const icons = { success:'bi-check-circle-fill', error:'bi-x-circle-fill', warning:'bi-exclamation-triangle-fill', info:'bi-info-circle-fill' };
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<i class="bi ${icons[type]||icons.info}"></i><span>${msg}</span>`;
  c.appendChild(t);
  setTimeout(() => { t.style.opacity='0'; t.style.transform='translateX(20px)'; t.style.transition='.3s'; setTimeout(()=>t.remove(), 300); }, duration);
}

/* ───────────────────────────────────────────────────────
   MODAL HELPER
   ─────────────────────────────────────────────────────── */
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
// Cerrar al hacer clic en el backdrop
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-backdrop')) {
    e.target.classList.remove('open');
  }
});

/* ───────────────────────────────────────────────────────
   CONFIRM DIALOG
   ─────────────────────────────────────────────────────── */
function confirmDialog(msg) {
  return new Promise(resolve => {
    const backdrop = document.getElementById('modal-confirm');
    document.getElementById('confirm-msg').textContent = msg;
    openModal('modal-confirm');
    const yes = document.getElementById('confirm-yes');
    const no  = document.getElementById('confirm-no');
    const cleanup = (val) => { closeModal('modal-confirm'); yes.removeEventListener('click', yesH); no.removeEventListener('click', noH); resolve(val); };
    const yesH = () => cleanup(true);
    const noH  = () => cleanup(false);
    yes.addEventListener('click', yesH);
    no.addEventListener('click', noH);
  });
}

/* ───────────────────────────────────────────────────────
   NAVEGACIÓN SPA
   ─────────────────────────────────────────────────────── */
const NAV_META = {
  dashboard:    { label:'Dashboard',           icon:'bi-grid-1x2-fill' },
  inventario:   { label:'Inventario',          icon:'bi-archive-fill' },
  ingresos:     { label:'Ingresos',            icon:'bi-arrow-down-circle-fill' },
  salidas:      { label:'Salidas',             icon:'bi-arrow-up-circle-fill' },
  prestamos:    { label:'Préstamos',           icon:'bi-hand-index-thumb-fill' },
  devoluciones: { label:'Devoluciones',        icon:'bi-arrow-return-left' },
  historial:    { label:'Historial',           icon:'bi-clock-history' },
  reportes:     { label:'Reportes',            icon:'bi-bar-chart-fill' },
  usuarios:     { label:'Usuarios',            icon:'bi-people-fill' },
  config:       { label:'Configuración',       icon:'bi-gear-fill' },
};

function goTo(section) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const sec = document.getElementById('sec-' + section);
  if (sec) sec.classList.add('active');

  document.querySelectorAll('.nav-item[data-section]').forEach(a =>
    a.classList.toggle('active', a.dataset.section === section));

  const meta = NAV_META[section] || { label: section, icon:'bi-circle' };
  const tt = document.getElementById('topbar-title');
  if (tt) tt.innerHTML = `<i class="bi ${meta.icon} me-1"></i> ${meta.label}`;

  // Lazy-load de la sección
  const loaders = {
    dashboard:    () => window.dashboardLoad?.(),
    inventario:   () => window.inventarioLoad?.(),
    ingresos:     () => window.ingresosLoad?.(),
    salidas:      () => window.salidasLoad?.(),
    prestamos:    () => window.prestamosLoad?.(),
    devoluciones: () => window.devolucionesLoad?.(),
    historial:    () => window.historialLoad?.(),
    reportes:     () => window.reportesLoad?.(),
    usuarios:     () => window.usuariosLoad?.(),
  };
  loaders[section]?.();
}

/* ───────────────────────────────────────────────────────
   SESIÓN
   ─────────────────────────────────────────────────────── */
const PERMISOS = {
  Administrador:        ['dashboard','inventario','ingresos','salidas','prestamos','devoluciones','historial','reportes','usuarios','config'],
  'Encargado Inventario':['dashboard','inventario','ingresos','historial'],
  'Encargado Acopio':   ['dashboard','prestamos','devoluciones','historial'],
  Instructor:           ['dashboard','inventario','salidas','historial'],
};

function getSession() {
  try { return JSON.parse(sessionStorage.getItem('inv_session')); } catch { return null; }
}

function initSession() {
  const s = getSession();
  if (!s) { window.location.href = 'login.html'; return null; }
  window.APP = { session: s };

  // Nombre y avatar
  const el = document.getElementById('sidebar-username');
  const rl = document.getElementById('sidebar-role');
  const av = document.getElementById('sidebar-avatar');
  if (el) el.textContent = s.nombre;
  if (rl) rl.textContent = s.rol;
  if (av) av.textContent = s.nombre.charAt(0).toUpperCase();

  // Permisos: ocultar links no permitidos
  const allowed = PERMISOS[s.rol] || [];
  document.querySelectorAll('.nav-item[data-section]').forEach(a => {
    a.style.display = allowed.includes(a.dataset.section) ? 'flex' : 'none';
  });
  document.querySelectorAll('.nav-section-group').forEach(g => {
    const visible = [...g.querySelectorAll('.nav-item[data-section]')].some(a => a.style.display !== 'none');
    g.style.display = visible ? '' : 'none';
  });

  return s;
}

/* ───────────────────────────────────────────────────────
   UTILIDADES
   ─────────────────────────────────────────────────────── */
function fmtDate(d) {
  if (!d) return '—';
  const dt = new Date(d + 'T12:00:00');
  return dt.toLocaleDateString('es-CO', { day:'2-digit', month:'2-digit', year:'numeric' });
}

function estadoBadge(e) {
  const m = {
    Disponible:    'badge-green',
    Prestado:      'badge-blue',
    Agotado:       'badge-red',
    Mantenimiento: 'badge-yellow',
    Pendiente:     'badge-yellow',
    Devuelto:      'badge-purple',
    Dañado:        'badge-red',
    'Pérdida':     'badge-red',
  };
  return `<span class="badge ${m[e]||'badge-gray'}">${e}</span>`;
}

function fillSelect(selId, items, valKey, labelFn, placeholder='Selecciona…') {
  const sel = document.getElementById(selId);
  if (!sel) return;
  sel.innerHTML = `<option value="">${placeholder}</option>` +
    items.map(it => `<option value="${it[valKey]}">${labelFn(it)}</option>`).join('');
}

function getVal(id) { return (document.getElementById(id)?.value||'').trim(); }
function setVal(id, v) { const el=document.getElementById(id); if(el) el.value=v; }
function showErr(id, msg) { const el=document.getElementById(id); if(el){el.textContent=msg; el.classList.remove('hidden');} }
function hideErr(id) { const el=document.getElementById(id); if(el) el.classList.add('hidden'); }

/* ───────────────────────────────────────────────────────
   PAGINATION HELPER
   ─────────────────────────────────────────────────────── */
function paginate(items, page, perPage) {
  const total = Math.ceil(items.length / perPage);
  const start = (page - 1) * perPage;
  return { items: items.slice(start, start + perPage), total, page };
}

function renderPagination(containerId, total, current, onPage) {
  const c = document.getElementById(containerId);
  if (!c || total <= 1) { if(c) c.innerHTML=''; return; }
  let html = '';
  if (current > 1) html += `<button class="page-btn" onclick="${onPage}(${current-1})">‹</button>`;
  for (let i = 1; i <= total; i++) {
    html += `<button class="page-btn${i===current?' active':''}" onclick="${onPage}(${i})">${i}</button>`;
  }
  if (current < total) html += `<button class="page-btn" onclick="${onPage}(${current+1})">›</button>`;
  c.innerHTML = html;
}

/* ───────────────────────────────────────────────────────
   EXPORT CSV
   ─────────────────────────────────────────────────────── */
function exportCSV(headers, rows, filename) {
  const sep = ';';
  const lines = [headers.join(sep), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(sep))];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type:'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

/* ───────────────────────────────────────────────────────
   SIDEBAR TOGGLE (mobile)
   ─────────────────────────────────────────────────────── */
document.getElementById('menu-toggle')?.addEventListener('click', () => {
  document.getElementById('sidebar')?.classList.toggle('open');
});

/* ───────────────────────────────────────────────────────
   LOGOUT
   ─────────────────────────────────────────────────────── */
document.getElementById('btn-logout')?.addEventListener('click', () => {
  sessionStorage.removeItem('inv_session');
  window.location.href = 'login.html';
});

/* ───────────────────────────────────────────────────────
   BOOT
   ─────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const s = initSession();
  if (!s) return;

  // Wiring nav links
  document.querySelectorAll('.nav-item[data-section]').forEach(a => {
    a.addEventListener('click', e => { e.preventDefault(); goTo(a.dataset.section); });
  });

  // Default section based on role
  const first = (PERMISOS[s.rol]||[])[0] || 'dashboard';
  goTo(first);
});

/* Exponer globales necesarios */
window.goTo       = goTo;
window.toast      = toast;
window.openModal  = openModal;
window.closeModal = closeModal;
window.confirmDialog = confirmDialog;
window.API        = API;
window.DEMO       = DEMO;
window.estadoBadge= estadoBadge;
window.fillSelect = fillSelect;
window.fmtDate    = fmtDate;
window.getVal     = getVal;
window.setVal     = setVal;
window.showErr    = showErr;
window.hideErr    = hideErr;
window.paginate   = paginate;
window.renderPagination = renderPagination;
window.exportCSV  = exportCSV;
