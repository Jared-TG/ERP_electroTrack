import { useState, useEffect } from 'react';
import { api } from '../api/client';
import Modal from '../components/Modal';

export default function ClientesPage() {
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    nombre: '', tipo: 'residencial', rfc: '', email: '', 
    telefono: '', direccion: '', dias_credito: 0, limite_credito: 0, activo: 1
  });

  const fetchClientes = () => {
    setLoading(true);
    api.getClientes().then(setClientes).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchClientes();
  }, []);

  const handleOpenModal = (cliente = null) => {
    if (cliente) {
      setFormData(cliente);
      setIsEditing(true);
    } else {
      setFormData({
        nombre: '', tipo: 'residencial', rfc: '', email: '', 
        telefono: '', direccion: '', dias_credito: 0, limite_credito: 0, activo: 1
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
        await api.updateCliente(formData.id, formData);
      } else {
        await api.createCliente(formData);
      }
      handleCloseModal();
      fetchClientes();
    } catch (error) {
      alert("Error al guardar cliente: " + error.message);
    }
  };

  const handleToggleStatus = async (cliente) => {
    try {
      await api.updateCliente(cliente.id, { ...cliente, activo: cliente.activo ? 0 : 1 });
      fetchClientes();
    } catch (error) {
      alert("Error al cambiar estado: " + error.message);
    }
  };

  const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

  if (loading) return <p className="text-muted">Cargando clientes...</p>;

  return (
    <div>
      <div className="page-header flex-between">
        <div>
          <h1 className="page-title">Directorio de Clientes</h1>
          <p className="page-subtitle">Clientes residenciales y comerciales</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          + Nuevo Cliente
        </button>
      </div>

      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Tipo</th>
                <th>Contacto</th>
                <th>Días Crédito</th>
                <th>Límite Crédito</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map(c => (
                <tr key={c.id}>
                  <td className="font-mono">{c.id}</td>
                  <td style={{ fontWeight: 500 }}>
                    {c.nombre}<br/>
                    {c.rfc && <span className="text-muted font-mono" style={{ fontSize: 'var(--font-xs)' }}>{c.rfc}</span>}
                  </td>
                  <td><span className={`badge ${c.tipo === 'comercial' ? 'purple' : 'blue'}`}>{c.tipo}</span></td>
                  <td>
                    {c.email}<br/>
                    <span className="text-muted" style={{ fontSize: 'var(--font-xs)' }}>{c.telefono}</span>
                  </td>
                  <td className="text-right">{c.dias_credito}</td>
                  <td className="text-right">{fmt(c.limite_credito)}</td>
                  <td>{c.activo ? <span className="badge green">Activo</span> : <span className="badge red">Inactivo</span>}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleOpenModal(c)} style={{ marginRight: '8px' }}>
                      Editar
                    </button>
                    <button className={`btn btn-sm ${c.activo ? 'btn-danger' : 'btn-success'}`} onClick={() => handleToggleStatus(c)}>
                      {c.activo ? 'Inactivar' : 'Activar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={isEditing ? 'Editar Cliente' : 'Nuevo Cliente'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Nombre del Cliente</label>
            <input type="text" name="nombre" className="form-input" value={formData.nombre || ''} onChange={handleChange} required />
          </div>
          
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tipo</label>
              <select name="tipo" className="form-select" value={formData.tipo} onChange={handleChange}>
                <option value="residencial">Residencial</option>
                <option value="comercial">Comercial</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">RFC</label>
              <input type="text" name="rfc" className="form-input" value={formData.rfc || ''} onChange={handleChange} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Email</label>
              <input type="email" name="email" className="form-input" value={formData.email || ''} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Teléfono</label>
              <input type="text" name="telefono" className="form-input" value={formData.telefono || ''} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Dirección</label>
            <input type="text" name="direccion" className="form-input" value={formData.direccion || ''} onChange={handleChange} />
          </div>

          {formData.tipo === 'comercial' && (
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Días de Crédito</label>
                <input type="number" name="dias_credito" className="form-input" value={formData.dias_credito || 0} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label className="form-label">Límite de Crédito</label>
                <input type="number" name="limite_credito" className="form-input" value={formData.limite_credito || 0} onChange={handleChange} />
              </div>
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={handleCloseModal}>Cancelar</button>
            <button type="submit" className="btn btn-primary">{isEditing ? 'Guardar Cambios' : 'Crear Cliente'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
