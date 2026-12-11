/* usuarios.js - Módulo de usuarios SIGIRT */
'use strict';
(function(){

let _editUsr = null;

window.usuariosLoad = async function(){
  renderUsuarios();
};

async function renderUsuarios(){
  const tbody = document.getElementById('usr-tbody');
  if(!tbody) return;
  const res = await API.get('/usuarios');
  if(!res.ok){ toast(res.error,'error'); return; }
  const data = res.data;
  if(!data.length){ tbody.innerHTML='<tr><td colspan="5" class="table-empty">Sin usuarios registrados.</td></tr>'; return; }
  tbody.innerHTML = data.map(u=>{
    const r = {Administrador:'badge-blue','Encargado Inventario':'badge-green','Encargado Acopio':'badge-yellow',Instructor:'badge-gray'};
    return `<tr>
      <td class="fw-bold">${u.nombre}</td>
      <td>${u.usuario}</td>
      <td><span class="badge ${r[u.rol]||'badge-gray'}">${u.rol}</span></td>
      <td>${u.activo ? '<span class="badge badge-green">Activo</span>' : '<span class="badge badge-red">Inactivo</span>'}</td>
      <td>
        <button class="btn btn-sm btn-ghost" onclick="usrEditar(${u.id})"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-ghost" style="color:var(--${u.activo?'red':'green'})" onclick="usrToggle(${u.id})">
          <i class="bi bi-${u.activo?'person-dash':'person-check'}"></i>
        </button>
      </td>
    </tr>`;
  }).join('');
}

window.usrNuevo = function(){
  _editUsr = null;
  document.getElementById('usr-modal-title').textContent = 'Nuevo usuario';
  document.getElementById('usr-form').reset();
  document.getElementById('usr-pass-group').style.display = '';
  hideErr('usr-err');
  openModal('modal-usuario');
};

window.usrEditar = function(id){
  _editUsr = id;
  const u = DEMO.usuarios.find(x=>x.id===id);
  if(!u) return;
  document.getElementById('usr-modal-title').textContent = 'Editar usuario';
  setVal('usr-nombre', u.nombre);
  setVal('usr-usuario', u.usuario);
  setVal('usr-rol', u.rol);
  setVal('usr-pass','');
  document.getElementById('usr-pass-group').style.display = 'none';
  hideErr('usr-err');
  openModal('modal-usuario');
};

window.usrGuardar = async function(){
  hideErr('usr-err');
  const nombre  = getVal('usr-nombre');
  const usuario = getVal('usr-usuario');
  const rol     = getVal('usr-rol');
  const pass    = getVal('usr-pass');

  if(!nombre)  return showErr('usr-err','El nombre es obligatorio.');
  if(!usuario) return showErr('usr-err','El usuario es obligatorio.');
  if(!rol)     return showErr('usr-err','Selecciona un rol.');
  if(!_editUsr && !pass) return showErr('usr-err','La contraseña es obligatoria.');

  let res;
  if(_editUsr){
    res = await API.put(`/usuarios/${_editUsr}`,{nombre,usuario,rol});
  } else {
    res = await API.post('/usuarios',{nombre,usuario,rol,pass});
  }
  if(!res.ok) return showErr('usr-err', res.error||'Error al guardar.');

  closeModal('modal-usuario');
  toast(_editUsr?'Usuario actualizado.':'Usuario creado.','success');
  _editUsr = null;
  renderUsuarios();
};

window.usrToggle = async function(id){
  const u = DEMO.usuarios.find(x=>x.id===id);
  if(!u) return;
  const ok = await confirmDialog(`¿${u.activo?'Desactivar':'Activar'} al usuario ${u.nombre}?`);
  if(!ok) return;
  const res = await API.put(`/usuarios/${id}`,{ activo: !u.activo });
  if(!res.ok) return toast(res.error,'error');
  toast(`Usuario ${!u.activo?'activado':'desactivado'}.`,'success');
  renderUsuarios();
};

})();
