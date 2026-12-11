/* inventory.js – Módulo de inventario SIGIRT */
'use strict';

(function(){

const PER_PAGE = 10;
let _page = 1;
let _filtros = { q:'', categoria:'', ubicacion:'' };
let _editId = null;

window.inventarioLoad = async function(){
  await renderTabla();
  poblarFiltros();
};

async function renderTabla(){
  const tbody = document.getElementById('inv-tbody');
  if(!tbody) return;
  tbody.innerHTML = '<tr><td colspan="7" class="table-empty"><span class="spinner" style="border-color:#ccc;border-top-color:#2563eb;"></span></td></tr>';
  try {
    const res = await API.get('/elementos');
    if(!res.ok){ toast(res.error||'Error al cargar inventario','error'); return; }
    let data = res.data;
    if(_filtros.q){ const q=_filtros.q.toLowerCase(); data=data.filter(e=>e.nombre.toLowerCase().includes(q)||e.codigo.toLowerCase().includes(q)); }
    if(_filtros.categoria) data = data.filter(e=>e.categoria===_filtros.categoria);
    if(_filtros.ubicacion)  data = data.filter(e=>e.ubicacion===_filtros.ubicacion);
    const pg = paginate(data, _page, PER_PAGE);
    if(!pg.items.length){
      tbody.innerHTML = '<tr><td colspan="8" class="table-empty">No se encontraron elementos.</td></tr>';
    } else {
      tbody.innerHTML = pg.items.map(e=>`
        <tr>
          <td><span class="badge badge-purple">${e.id_equipo||'—'}</span></td>
          <td class="text-sm text-muted">${e.id_serie||'<span style="color:#ccc;">—</span>'}</td>
          <td class="text-sm text-muted">${e.id_dispositivo||'<span style="color:#ccc;">—</span>'}</td>
          <td class="fw-bold">${e.nombre}</td>
          <td>${e.categoria}</td>
          <td>${e.cantidad}</td>
          <td>${e.ubicacion}</td>
          <td>${estadoBadge(e.estado)}</td>
          <td>
            <button class="btn btn-sm btn-ghost" onclick="invEditar(${e.id})" title="Editar"><i class="bi bi-pencil"></i></button>
            <button class="btn btn-sm btn-ghost" style="color:var(--red)" onclick="invEliminar(${e.id})" title="Eliminar"><i class="bi bi-trash"></i></button>
          </td>
        </tr>`).join('');
    }
    renderPagination('inv-pagination', pg.total, pg.page, 'invPagina');
  } catch(err){
    tbody.innerHTML = '<tr><td colspan="7" class="table-empty">Error de comunicación con el servidor.</td></tr>';
    toast('Error de red','error');
  }
}

function poblarFiltros(){
  const cats = [...new Set(DEMO.elementos.map(e=>e.categoria))];
  const ubs  = [...new Set(DEMO.elementos.map(e=>e.ubicacion))];
  const sc = document.getElementById('inv-filter-cat');
  const su = document.getElementById('inv-filter-ub');
  if(sc) sc.innerHTML = '<option value="">Todas las categorías</option>'+cats.map(c=>`<option>${c}</option>`).join('');
  if(su) su.innerHTML = '<option value="">Todas las ubicaciones</option>'+ubs.map(u=>`<option>${u}</option>`).join('');
}

window.invPagina = function(p){ _page=p; renderTabla(); };

document.addEventListener('DOMContentLoaded',()=>{
  document.getElementById('inv-search')?.addEventListener('input',e=>{ _filtros.q=e.target.value; _page=1; renderTabla(); });
  document.getElementById('inv-filter-cat')?.addEventListener('change',e=>{ _filtros.categoria=e.target.value; _page=1; renderTabla(); });
  document.getElementById('inv-filter-ub')?.addEventListener('change',e=>{ _filtros.ubicacion=e.target.value; _page=1; renderTabla(); });
});

window.invNuevo = function(){
  _editId = null;
  document.getElementById('inv-modal-title').textContent = 'Registrar elemento';
  document.getElementById('inv-form').reset();
  // Ocultar fila ID equipo al crear (aún no existe)
  const row = document.getElementById('inv-id-equipo-row');
  if(row) row.style.display = 'none';
  hideErr('inv-form-err');
  openModal('modal-inventario');
};

window.invEditar = async function(id){
  _editId = id;
  const el  = DEMO.elementos.find(e=>e.id===id);
  if(!el){ toast('Elemento no encontrado','error'); return; }
  document.getElementById('inv-modal-title').textContent = 'Editar elemento';

  // ID de equipo: editable solo para Administrador
  const idRow   = document.getElementById('inv-id-equipo-row');
  const idInput = document.getElementById('inv-id-equipo');
  const idLabel = document.getElementById('inv-id-equipo-label');
  if(idRow) idRow.style.display = '';
  const esAdmin = window.APP?.session?.rol === 'Administrador';
  if(idInput){
    idInput.value    = el.id_equipo || '';
    idInput.readOnly = !esAdmin;
    idInput.style.background = esAdmin ? '#fff' : 'var(--primary-l)';
    idInput.style.color      = esAdmin ? 'var(--text-main)' : 'var(--primary)';
    idInput.style.fontWeight = esAdmin ? '400' : '700';
  }
  if(idLabel){
    idLabel.innerHTML = esAdmin
      ? 'ID de equipo <span style="font-size:11px;color:var(--yellow);font-weight:700;">(editable · solo Administrador)</span>'
      : 'ID de equipo <span style="font-size:11px;color:var(--green);font-weight:700;">(solo lectura)</span>';
  }

  setVal('inv-id-serie',       el.id_serie||'');
  setVal('inv-id-dispositivo', el.id_dispositivo||'');
  setVal('inv-nombre',         el.nombre);
  setVal('inv-categoria',      el.categoria);
  setVal('inv-cantidad',       el.cantidad);
  setVal('inv-estado',         el.estado);
  setVal('inv-ubicacion',      el.ubicacion);
  hideErr('inv-form-err');
  openModal('modal-inventario');
};

window.invGuardar = async function(){
  hideErr('inv-form-err');
  const id_serie       = getVal('inv-id-serie');
  const id_dispositivo = getVal('inv-id-dispositivo');
  const nombre         = getVal('inv-nombre');
  const categoria      = getVal('inv-categoria');
  const cantidad       = parseInt(getVal('inv-cantidad'));
  const estado         = getVal('inv-estado');
  const ubicacion      = getVal('inv-ubicacion');

  if(!nombre)    return showErr('inv-form-err','El nombre es obligatorio.');
  if(!categoria) return showErr('inv-form-err','Selecciona una categoría.');
  if(isNaN(cantidad)||cantidad<0) return showErr('inv-form-err','La cantidad no puede ser negativa.');
  if(!estado)    return showErr('inv-form-err','Selecciona un estado.');
  if(!ubicacion) return showErr('inv-form-err','La ubicación es obligatoria.');

  const body = { id_serie, id_dispositivo, nombre, categoria, cantidad, estado, ubicacion };

  // Si es edición y el admin cambió el ID de equipo, incluirlo
  if(_editId && window.APP?.session?.rol === 'Administrador'){
    const idEq = getVal('inv-id-equipo');
    if(idEq) body.id_equipo = idEq;
  }

  const res = _editId ? await API.put(`/elementos/${_editId}`, body) : await API.post('/elementos', body);
  if(!res.ok) return showErr('inv-form-err', res.error||'Error al guardar.');

  const idGenerado = res.data?.id_equipo || '';
  closeModal('modal-inventario');
  toast(_editId ? 'Elemento actualizado.' : `Elemento registrado. ID: ${idGenerado}`, 'success');
  _editId = null;
  renderTabla();
  window.dashboardLoad?.();
};

window.invEliminar = async function(id){
  const ok = await confirmDialog('¿Eliminar este elemento? Esta acción no se puede deshacer.');
  if(!ok) return;
  const res = await API.del(`/elementos/${id}`);
  if(!res.ok) return toast(res.error||'Error al eliminar.','error');
  toast('Elemento eliminado.','warning');
  renderTabla();
  window.dashboardLoad?.();
};

})();
