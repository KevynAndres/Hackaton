/* reports.js – Módulo de reportes e historial SIGIRT */
'use strict';
(function(){

/* ── HISTORIAL ── */
window.historialLoad = async function(){
  renderHistorial();
};

async function renderHistorial(){
  const tbody = document.getElementById('hist-tbody');
  if(!tbody) return;
  const res = await API.get('/movimientos');
  if(!res.ok){ toast(res.error,'error'); return; }
  let data = res.data;
  const ft  = getVal('hist-filter-tipo');
  const ff  = getVal('hist-filter-fecha');
  const fub = getVal('hist-filter-ub');
  if(ft)  data = data.filter(m=>m.tipo===ft);
  if(ff)  data = data.filter(m=>m.fecha===ff);
  if(fub) data = data.filter(m=>m.ubicacion_origen===fub||m.ubicacion_destino===fub);
  data = [...data].reverse();
  if(!data.length){ tbody.innerHTML='<tr><td colspan="7" class="table-empty">Sin movimientos para los filtros seleccionados.</td></tr>'; return; }
  tbody.innerHTML = data.map(m=>{
    const tipos = { Ingreso:'badge-green', Salida:'badge-yellow', 'Préstamo':'badge-blue', 'Devolución':'badge-purple' };
    return `<tr>
      <td>${fmtDate(m.fecha)}</td>
      <td><span class="badge ${tipos[m.tipo]||'badge-gray'}">${m.tipo}</span></td>
      <td class="fw-bold">${m.elemento}</td>
      <td>${m.cantidad}</td>
      <td>${m.responsable}</td>
      <td>${m.ubicacion_origen||'—'} → ${m.ubicacion_destino||'—'}</td>
      <td class="text-muted text-sm">${m.obs||'—'}</td>
    </tr>`;
  }).join('');
}

document.addEventListener('DOMContentLoaded',()=>{
  ['hist-filter-tipo','hist-filter-fecha','hist-filter-ub'].forEach(id=>{
    document.getElementById(id)?.addEventListener('change', renderHistorial);
  });
  document.getElementById('hist-btn-limpiar')?.addEventListener('click',()=>{
    setVal('hist-filter-tipo',''); setVal('hist-filter-fecha',''); setVal('hist-filter-ub','');
    renderHistorial();
  });
});

/* ── REPORTES ── */
window.reportesLoad = function(){
  document.getElementById('rep-resultado')?.classList.add('hidden');
};

window.repGenerar = async function(tipo){
  const res_el  = await API.get('/elementos');
  const res_mov = await API.get('/movimientos');
  const res_pre = await API.get('/prestamos');
  const ff = getVal('rep-fecha-desde');
  const fh = getVal('rep-fecha-hasta');
  let titulo='', thead='', tbody_html='';

  if(tipo==='existencias'){
    titulo = 'Existencias actuales';
    thead  = '<tr><th>Código</th><th>Nombre</th><th>Categoría</th><th>Cantidad</th><th>Ubicación</th><th>Estado</th></tr>';
    tbody_html = res_el.data.map(e=>`<tr><td>${e.codigo}</td><td>${e.nombre}</td><td>${e.categoria}</td><td>${e.cantidad}</td><td>${e.ubicacion}</td><td>${estadoBadge(e.estado)}</td></tr>`).join('');
  } else if(tipo==='movimientos'){
    titulo = 'Movimientos' + (ff?` desde ${ff}`:'') + (fh?` hasta ${fh}`:'');
    thead  = '<tr><th>Fecha</th><th>Tipo</th><th>Elemento</th><th>Cantidad</th><th>Responsable</th><th>Obs.</th></tr>';
    let mvs = res_mov.data;
    if(ff) mvs = mvs.filter(m=>m.fecha>=ff);
    if(fh) mvs = mvs.filter(m=>m.fecha<=fh);
    tbody_html = mvs.map(m=>`<tr><td>${fmtDate(m.fecha)}</td><td>${m.tipo}</td><td>${m.elemento}</td><td>${m.cantidad}</td><td>${m.responsable}</td><td>${m.obs||'—'}</td></tr>`).join('');
  } else if(tipo==='prestamos'){
    titulo = 'Estado de préstamos';
    thead  = '<tr><th>Elemento</th><th>Recibe</th><th>F. Entrega</th><th>F. Devolución</th><th>Estado</th></tr>';
    tbody_html = res_pre.data.map(p=>`<tr><td>${p.elemento}</td><td>${p.recibe}</td><td>${fmtDate(p.fecha_entrega)}</td><td>${fmtDate(p.fecha_devolucion)}</td><td>${estadoBadge(p.estado)}</td></tr>`).join('');
  } else if(tipo==='consumos'){
    titulo = 'Consumos (salidas)' + (ff?` desde ${ff}`:'');
    thead  = '<tr><th>Fecha</th><th>Elemento</th><th>Cantidad</th><th>Responsable</th><th>Obs.</th></tr>';
    let mvs = res_mov.data.filter(m=>m.tipo==='Salida');
    if(ff) mvs = mvs.filter(m=>m.fecha>=ff);
    if(fh) mvs = mvs.filter(m=>m.fecha<=fh);
    tbody_html = mvs.map(m=>`<tr><td>${fmtDate(m.fecha)}</td><td>${m.elemento}</td><td>${m.cantidad}</td><td>${m.responsable}</td><td>${m.obs||'—'}</td></tr>`).join('');
  }

  document.getElementById('rep-titulo').textContent    = titulo;
  document.getElementById('rep-thead').innerHTML       = thead;
  document.getElementById('rep-tbody').innerHTML       = tbody_html || '<tr><td colspan="6" class="table-empty">Sin datos para los filtros seleccionados.</td></tr>';
  document.getElementById('rep-resultado').classList.remove('hidden');
  window._repTipo   = tipo;
  window._repTitulo = titulo;
};

window.repDescargar = function(){
  const rows    = [...document.querySelectorAll('#rep-tbody tr')].map(tr=>[...tr.querySelectorAll('td')].map(td=>td.textContent.trim()));
  const headers = [...document.querySelectorAll('#rep-thead th')].map(th=>th.textContent.trim());
  exportCSV(headers, rows, `reporte_${window._repTipo||'datos'}_${new Date().toISOString().slice(0,10)}.csv`);
  toast('Reporte descargado.','success');
};

})();
