import { useState, useEffect } from 'react';
import { api } from '../api/client';
import Modal from '../components/Modal';

export default function ComponentesPage() {
  const [componentes, setComponentes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    nombre: '', sku: '', categoria: 'general', unidad_medida: 'pieza', 
    stock_actual: 0, stock_minimo: 10, costo_promedio: 0, activo: 1
  });

  const fetchComponentes = () => {
    setLoading(true);
    api.getComponentes().then(setComponentes).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchComponentes();
  }, []);

  const handleOpenModal = (componente = null) => {
    if (componente) {
      setFormData(componente);
      setIsEditing(true);
    } else {
      setFormData({
        nombre: '', sku: '', categoria: 'general', unidad_medida: 'pieza', 
        stock_actual: 0, stock_minimo: 10, costo_promedio: 0, activo: 1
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
        await api.updateComponente(formData.id, formData);
      } else {
        await api.createComponente(formData);
      }
      handleCloseModal();
      fetchComponentes();
    } catch (error) {
      alert("Error al guardar componente: " + error.message);
    }
  };

  const handleToggleStatus = async (componente) => {
    try {
      await api.updateComponente(componente.id, { ...componente, activo: componente.activo ? 0 : 1 });
      fetchComponentes();
    } catch (error) {
      alert("Error al cambiar estado: " + error.message);
    }
  };

  const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

  if (loading) return <p className="text-muted">Cargando componentes...</p>;

  return (
    <div>
      <div className="page-header flex-between">
        <div>
          <h1 className="page-title">Catálogo de Componentes</h1>
          <p className="page-subtitle">Materias primas e insumos</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          + Nuevo Componente
        </button>
      </div>

      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>U.M.</th>
                <th>Stock Mín.</th>
                <th>Costo Prom.</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {componentes.map(c => (
                <tr key={c.id}>
                  <td className="font-mono">{c.sku}</td>
                  <td style={{ fontWeight: 500 }}>{c.nombre}</td>
                  <td>{c.categoria}</td>
                  <td>{c.unidad_medida}</td>
                  <td className="text-right">{c.stock_minimo}</td>
                  <td className="text-right">{fmt(c.costo_promedio)}</td>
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

      <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={isEditing ? 'Editar Componente' : 'Nuevo Componente'}>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">SKU / Código</label>
              <input type="text" name="sku" className="form-input font-mono" value={formData.sku || ''} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Categoría</label>
              <select name="categoria" className="form-select" value={formData.categoria} onChange={handleChange}>
                <option value="general">General</option>
                <option value="electronica">Electrónica</option>
                <option value="mecanica">Mecánica</option>
                <option value="empaque">Empaque</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Nombre del Componente</label>
            <input type="text" name="nombre" className="form-input" value={formData.nombre || ''} onChange={handleChange} required />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Unidad de Medida</label>
              <select name="unidad_medida" className="form-select" value={formData.unidad_medida} onChange={handleChange}>
                <option value="pieza">Pieza (pz)</option>
                <option value="caja">Caja (cj)</option>
                <option value="metro">Metro (m)</option>
                <option value="kg">Kilogramo (kg)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Stock Mínimo</label>
              <input type="number" name="stock_minimo" className="form-input" value={formData.stock_minimo || 0} onChange={handleChange} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Costo Promedio (MXN)</label>
              <input type="number" step="0.01" name="costo_promedio" className="form-input" value={formData.costo_promedio || 0} onChange={handleChange} />
            </div>
            {!isEditing && (
              <div className="form-group">
                <label className="form-label">Stock Inicial</label>
                <input type="number" name="stock_actual" className="form-input" value={formData.stock_actual || 0} onChange={handleChange} />
              </div>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={handleCloseModal}>Cancelar</button>
            <button type="submit" className="btn btn-primary">{isEditing ? 'Guardar Cambios' : 'Crear Componente'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
