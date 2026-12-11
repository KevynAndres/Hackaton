/* entries.js – Módulo de ingresos SIGIRT */
'use strict';
(function(){

window.ingresosLoad = function(){
  fillSelect('ing-elemento', DEMO.elementos, 'id', e=>`${e.codigo} – ${e.nombre}`);
  document.getElementById('ing-fecha').value = new Date().toISOString().slice(0,10);
  document.getElementById('ing-stock-info').textContent = '';
};

window.ingGuardar = async function(){
  hideErr('ing-err');
  const elemento_id = parseInt(getVal('ing-elemento'));
  const cantidad    = parseInt(getVal('ing-cantidad'));
  const fecha       = getVal('ing-fecha');
  const procedencia = getVal('ing-procedencia');
  const responsable = getVal('ing-responsable');
  const obs         = getVal('ing-obs');

  if(!elemento_id)       return showErr('ing-err','Selecciona un elemento.');
  if(!cantidad||cantidad<1) return showErr('ing-err','La cantidad debe ser mayor a cero.');
  if(!fecha)             return showErr('ing-err','La fecha es obligatoria.');
  if(!procedencia)       return showErr('ing-err','Indica la procedencia.');
  if(!responsable)       return showErr('ing-err','Indica el responsable.');

  const ok = await confirmDialog(`¿Confirmar ingreso de ${cantidad} unidades?`);
  if(!ok) return;

  const res = await API.post('/ingresos',{elemento_id,cantidad,fecha,procedencia,responsable,obs});
  if(!res.ok) return showErr('ing-err', res.error||'Error al registrar.');

  toast('Ingreso registrado correctamente.','success');
  document.getElementById('ing-form').reset();
  document.getElementById('ing-fecha').value = new Date().toISOString().slice(0,10);
  fillSelect('ing-elemento', DEMO.elementos, 'id', e=>`${e.codigo} – ${e.nombre}`);
  document.getElementById('ing-stock-info').textContent = '';
  window.dashboardLoad?.();
};

document.addEventListener('DOMContentLoaded',()=>{
  document.getElementById('ing-elemento')?.addEventListener('change', e=>{
    const el = DEMO.elementos.find(x=>x.id===parseInt(e.target.value));
    const info = document.getElementById('ing-stock-info');
    if(info) info.textContent = el ? `Stock actual: ${el.cantidad}` : '';
  });
});

})();
