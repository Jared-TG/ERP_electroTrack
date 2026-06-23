import { useState, useEffect } from 'react';
import { api } from '../api/client';
import Modal from '../components/Modal';

export default function ProveedoresPage() {
  const [proveedores, setProveedores] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    nombre: '', pais: '', moneda: 'MXN', tipo: 'local', 
    contacto_email: '', contacto_tel: '', activo: 1
  });

  const fetchProveedores = () => {
    setLoading(true);
    api.getProveedores().then(setProveedores).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProveedores();
  }, []);

  const handleOpenModal = (proveedor = null) => {
    if (proveedor) {
      setFormData(proveedor);
      setIsEditing(true);
    } else {
      setFormData({
        nombre: '', pais: '', moneda: 'MXN', tipo: 'local', 
        contacto_email: '', contacto_tel: '', activo: 1
      });
      setIsEditing(false);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await api.updateProveedor(formData.id, formData);
      } else {
        await api.createProveedor(formData);
      }
      handleCloseModal();
      fetchProveedores();
    } catch (error) {
      alert("Error al guardar proveedor: " + error.message);
    }
  };

  const handleToggleStatus = async (proveedor) => {
    try {
      await api.updateProveedor(proveedor.id, { ...proveedor, activo: proveedor.activo ? 0 : 1 });
      fetchProveedores();
    } catch (error) {
      alert("Error al cambiar estado: " + error.message);
    }
  };

  if (loading) return <p className="text-muted">Cargando proveedores...</p>;

  return (
    <div>
      <div className="page-header flex-between">
        <div>
          <h1 className="page-title">Proveedores</h1>
          <p className="page-subtitle">Directorio de proveedores locales e internacionales</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          + Nuevo Proveedor
        </button>
      </div>

      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>País</th>
                <th>Tipo</th>
                <th>Moneda</th>
                <th>Contacto</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {proveedores.map(p => (
                <tr key={p.id}>
                  <td className="font-mono">{p.id}</td>
                  <td style={{ fontWeight: 500 }}>{p.nombre}</td>
                  <td>{p.pais}</td>
                  <td><span className={`badge ${p.tipo === 'internacional' ? 'purple' : 'blue'}`}>{p.tipo}</span></td>
                  <td>{p.moneda}</td>
                  <td>
                    {p.contacto_email}<br/>
                    <span className="text-muted" style={{ fontSize: 'var(--font-xs)' }}>{p.contacto_tel}</span>
                  </td>
                  <td>{p.activo ? <span className="badge green">Activo</span> : <span className="badge red">Inactivo</span>}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleOpenModal(p)} style={{ marginRight: '8px' }}>
                      Editar
                    </button>
                    <button className={`btn btn-sm ${p.activo ? 'btn-danger' : 'btn-success'}`} onClick={() => handleToggleStatus(p)}>
                      {p.activo ? 'Inactivar' : 'Activar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={isEditing ? 'Editar Proveedor' : 'Nuevo Proveedor'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Nombre del Proveedor</label>
            <input type="text" name="nombre" className="form-input" value={formData.nombre || ''} onChange={handleChange} required />
          </div>
          
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tipo</label>
              <select name="tipo" className="form-select" value={formData.tipo} onChange={handleChange}>
                <option value="local">Local</option>
                <option value="internacional">Internacional</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">País</label>
              <input type="text" name="pais" className="form-input" value={formData.pais || ''} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Moneda</label>
              <select name="moneda" className="form-select" value={formData.moneda} onChange={handleChange}>
                <option value="MXN">MXN - Peso Mexicano</option>
                <option value="USD">USD - Dólar Estadounidense</option>
                <option value="EUR">EUR - Euro</option>
                <option value="CNY">CNY - Yuan Chino</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Teléfono de Contacto</label>
              <input type="text" name="contacto_tel" className="form-input" value={formData.contacto_tel || ''} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email de Contacto</label>
            <input type="email" name="contacto_email" className="form-input" value={formData.contacto_email || ''} onChange={handleChange} />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={handleCloseModal}>Cancelar</button>
            <button type="submit" className="btn btn-primary">{isEditing ? 'Guardar Cambios' : 'Crear Proveedor'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
