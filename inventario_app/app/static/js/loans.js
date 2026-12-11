/* loans.js – Módulo de préstamos SIGIRT */
'use strict';
(function(){

window.prestamosLoad = async function(){
  await renderPrestamosTabla();
  fillSelect('pre-elemento', DEMO.elementos.filter(e=>e.estado==='Disponible'&&e.cantidad>0), 'id', e=>`${e.codigo} – ${e.nombre}`);
  document.getElementById('pre-fecha-entrega').value = new Date().toISOString().slice(0,10);
};

async function renderPrestamosTabla(){
  const tbody = document.getElementById('pre-tbody');
  if(!tbody) return;
  const res = await API.get('/prestamos');
  if(!res.ok){ toast(res.error,'error'); return; }
  const pendientes = res.data.filter(p=>p.estado==='Pendiente');
  if(!pendientes.length){
    tbody.innerHTML = '<tr><td colspan="8" class="table-empty">No hay préstamos pendientes.</td></tr>'; return;
  }
  tbody.innerHTML = pendientes.map(p=>`
    <tr>
      <td>${p.codigo}</td>
      <td class="fw-bold">${p.elemento}</td>
      <td>${p.cantidad}</td>
      <td>${p.recibe}</td>
      <td>${p.entrega}</td>
      <td>${fmtDate(p.fecha_entrega)}</td>
      <td>${fmtDate(p.fecha_devolucion)}</td>
      <td>${estadoBadge(p.estado)}</td>
    </tr>`).join('');
}

window.preGuardar = async function(){
  hideErr('pre-err');
  const elemento_id      = parseInt(getVal('pre-elemento'));
  const cantidad         = parseInt(getVal('pre-cantidad'));
  const recibe           = getVal('pre-recibe');
  const entrega          = getVal('pre-entrega');
  const autoriza         = getVal('pre-autoriza');
  const fecha_entrega    = getVal('pre-fecha-entrega');
  const fecha_devolucion = getVal('pre-fecha-devolucion');
  const obs              = getVal('pre-obs');

  if(!elemento_id)      return showErr('pre-err','Selecciona un elemento.');
  if(!cantidad||cantidad<1) return showErr('pre-err','Cantidad inválida.');
  if(!recibe)           return showErr('pre-err','Indica quien recibe.');
  if(!entrega)          return showErr('pre-err','Indica quien entrega.');
  if(!autoriza)         return showErr('pre-err','Indica quien autoriza.');
  if(!fecha_entrega)    return showErr('pre-err','Fecha de entrega obligatoria.');
  if(!fecha_devolucion) return showErr('pre-err','Fecha de devolución obligatoria.');
  if(fecha_devolucion < fecha_entrega) return showErr('pre-err','La devolución no puede ser anterior a la entrega.');

  const ok = await confirmDialog('¿Registrar este préstamo?');
  if(!ok) return;

  const res = await API.post('/prestamos',{elemento_id,cantidad,recibe,entrega,autoriza,fecha_entrega,fecha_devolucion,obs});
  if(!res.ok) return showErr('pre-err', res.error||'Error al registrar.');

  toast('Préstamo registrado.','success');
  document.getElementById('pre-form').reset();
  document.getElementById('pre-fecha-entrega').value = new Date().toISOString().slice(0,10);
  await prestamosLoad();
  window.dashboardLoad?.();
};

})();
