import { useState, useEffect } from 'react';
import { api } from '../api/client';
import Modal from '../components/Modal';

const estadoMap = {
  en_produccion: { label: 'En Producción', cls: 'yellow' },
  disponible: { label: 'Disponible', cls: 'green' },
  vendido: { label: 'Vendido', cls: 'purple' },
};

export default function ProductosPage() {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    sku: '', nombre: '', numero_serie: '', costo_produccion: 0, 
    precio_venta: 0, estado: 'disponible', notas: ''
  });

  const fetchProductos = () => {
    setLoading(true);
    api.getProductos().then(setProductos).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProductos();
  }, []);

  const handleOpenModal = (producto = null) => {
    if (producto) {
      setFormData(producto);
      setIsEditing(true);
    } else {
      setFormData({
        sku: '', nombre: '', numero_serie: '', costo_produccion: 0, 
        precio_venta: 0, estado: 'disponible', notas: ''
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
        await api.updateProducto(formData.id, formData);
      } else {
        await api.createProducto(formData);
      }
      handleCloseModal();
      fetchProductos();
    } catch (error) {
      alert("Error al guardar producto: " + error.message);
    }
  };

  const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

  if (loading) return <p className="text-muted">Cargando productos terminados...</p>;

  return (
    <div>
      <div className="page-header flex-between">
        <div>
          <h1 className="page-title">Productos Terminados</h1>
          <p className="page-subtitle">Trazabilidad de Nodos Sensores ElectroTrack</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          + Registrar Producto
        </button>
      </div>

      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>SKU</th>
                <th>Nombre</th>
                <th>MAC Address / NS</th>
                <th>Costo Prod.</th>
                <th>Precio Venta</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {productos.map(p => {
                const st = estadoMap[p.estado] || { label: p.estado, cls: 'gray' };
                return (
                  <tr key={p.id}>
                    <td className="font-mono">{p.id}</td>
                    <td className="font-mono">{p.sku}</td>
                    <td style={{ fontWeight: 500 }}>{p.nombre}</td>
                    <td className="font-mono" style={{ color: p.numero_serie ? 'inherit' : 'var(--accent-red-light)' }}>
                      {p.numero_serie || 'NO ASIGNADA'}
                    </td>
                    <td className="text-right">{fmt(p.costo_produccion)}</td>
                    <td className="text-right">{fmt(p.precio_venta)}</td>
                    <td><span className={`badge ${st.cls}`}>{st.label}</span></td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => handleOpenModal(p)}>
                        Editar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={isEditing ? 'Editar Producto' : 'Registrar Producto Terminado'}>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">SKU del Producto</label>
              <input type="text" name="sku" className="form-input font-mono" value={formData.sku || ''} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Estado</label>
              <select name="estado" className="form-select" value={formData.estado} onChange={handleChange}>
                <option value="en_produccion">En Producción</option>
                <option value="disponible">Disponible</option>
                <option value="vendido">Vendido</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Nombre / Descripción</label>
            <input type="text" name="nombre" className="form-input" value={formData.nombre || ''} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label className="form-label">Número de Serie / MAC Address</label>
            <input type="text" name="numero_serie" className="form-input font-mono" value={formData.numero_serie || ''} onChange={handleChange} placeholder="Ej. 00:1A:2B:3C:4D:5E" />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Costo de Producción (MXN)</label>
              <input type="number" step="0.01" name="costo_produccion" className="form-input" value={formData.costo_produccion || 0} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Precio de Venta (MXN)</label>
              <input type="number" step="0.01" name="precio_venta" className="form-input" value={formData.precio_venta || 0} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Notas Adicionales</label>
            <input type="text" name="notas" className="form-input" value={formData.notas || ''} onChange={handleChange} />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={handleCloseModal}>Cancelar</button>
            <button type="submit" className="btn btn-primary">{isEditing ? 'Guardar Cambios' : 'Registrar Producto'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
