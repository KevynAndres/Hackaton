/* returns.js – Módulo de devoluciones SIGIRT */
'use strict';
(function(){

window.devolucionesLoad = async function(){
  await renderDevPendientes();
  document.getElementById('dev-fecha').value = new Date().toISOString().slice(0,10);
};

async function renderDevPendientes(){
  const tbody = document.getElementById('dev-pendientes-tbody');
  if(!tbody) return;
  const res = await API.get('/prestamos');
  if(!res.ok){ toast(res.error,'error'); return; }
  const pend = res.data.filter(p=>p.estado==='Pendiente');
  if(!pend.length){
    tbody.innerHTML = '<tr><td colspan="5" class="table-empty">No hay préstamos pendientes de devolución.</td></tr>';
    return;
  }
  tbody.innerHTML = pend.map(p=>`
    <tr>
      <td class="fw-bold">${p.elemento}</td>
      <td>${p.recibe}</td>
      <td>${p.cantidad}</td>
      <td>${fmtDate(p.fecha_devolucion)}</td>
      <td><button class="btn btn-sm btn-primary" onclick="devSeleccionar(${p.id})"><i class="bi bi-arrow-return-left"></i> Registrar</button></td>
    </tr>`).join('');
}

window.devSeleccionar = function(id){
  const p = DEMO.prestamos.find(x=>x.id===id);
  if(!p) return;
  document.getElementById('dev-info-elemento').textContent = p.elemento;
  document.getElementById('dev-info-recibe').textContent   = p.recibe;
  document.getElementById('dev-info-cantidad').textContent = p.cantidad;
  document.getElementById('dev-prestamo-id').value = p.id;
  document.getElementById('dev-fecha').value = new Date().toISOString().slice(0,10);
  setVal('dev-estado','Disponible');
  setVal('dev-obs','');
  hideErr('dev-err');
  openModal('modal-devolucion');
};

window.devGuardar = async function(){
  hideErr('dev-err');
  const prestamo_id     = parseInt(document.getElementById('dev-prestamo-id').value);
  const fecha_real      = getVal('dev-fecha');
  const estado_elemento = getVal('dev-estado');
  const obs             = getVal('dev-obs');

  if(!fecha_real)      return showErr('dev-err','La fecha es obligatoria.');
  if(!estado_elemento) return showErr('dev-err','Indica el estado del elemento.');

  const ok = await confirmDialog('¿Confirmar la devolución de este elemento?');
  if(!ok) return;

  const res = await API.post('/devoluciones',{prestamo_id,fecha_real,estado_elemento,obs});
  if(!res.ok) return showErr('dev-err', res.error||'Error al registrar.');

  closeModal('modal-devolucion');
  toast('Devolución registrada.','success');
  await devolucionesLoad();
  window.dashboardLoad?.();
};

})();
