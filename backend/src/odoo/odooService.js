const xmlrpc = require('xmlrpc');

class OdooService {
  constructor() {
    this.url = process.env.ODOO_URL || 'localhost';
    this.port = parseInt(process.env.ODOO_PORT || '8069', 10);
    this.db = process.env.ODOO_DB || 'erpElectrotrack';
    this.username = process.env.ODOO_USERNAME || 'api@electrotrack.local';
    this.password = process.env.ODOO_PASSWORD || 'electro_api_123';

    this.common = xmlrpc.createClient({ host: this.url, port: this.port, path: '/xmlrpc/2/common' });
    this.models = xmlrpc.createClient({ host: this.url, port: this.port, path: '/xmlrpc/2/object' });
    
    this.uid = null;
  }

  // Autenticar y obtener el UID, reutilizando si ya existe
  authenticate() {
    return new Promise((resolve, reject) => {
      if (this.uid) return resolve(this.uid);

      this.common.methodCall('authenticate', [this.db, this.username, this.password, {}], (error, uid) => {
        if (error) {
          console.error('Error autenticando con Odoo:', error);
          return reject(error);
        }
        if (!uid) {
          return reject(new Error('Fallo de autenticación con Odoo (UID nulo)'));
        }
        this.uid = uid;
        resolve(uid);
      });
    });
  }

  // Método genérico para ejecutar llamadas (crear, buscar, etc.)
  async executeKw(model, method, args, kwargs = {}) {
    try {
      const uid = await this.authenticate();
      return new Promise((resolve, reject) => {
        this.models.methodCall('execute_kw', [this.db, uid, this.password, model, method, args, kwargs], (error, result) => {
          if (error) return reject(error);
          resolve(result);
        });
      });
    } catch (err) {
      throw err;
    }
  }

  // Helpers específicos

  async createProveedor(data) {
    const odooId = await this.executeKw('res.partner', 'create', [[{
      name: data.nombre,
      is_company: true,
      email: data.contacto_email || false,
      phone: data.contacto_tel || false,
    }]]);
    return odooId;
  }

  async createComponente(data) {
    const odooId = await this.executeKw('product.product', 'create', [[{
      name: data.nombre,
      default_code: data.sku,
      type: 'consu', // Consumible (Odoo 18+ usa consu e is_storable)
      is_storable: true,
      standard_price: data.costo_promedio || 0,
    }]]);
    return odooId;
  }

  async createOrdenCompra(proveedorOdooId, detalle) {
    // 1. Crear el encabezado de la orden de compra
    const orderIdResult = await this.executeKw('purchase.order', 'create', [[{
      partner_id: proveedorOdooId,
    }]]);
    const orderId = Array.isArray(orderIdResult) ? orderIdResult[0] : orderIdResult;

    // 2. Crear las líneas de la orden
    for (const item of detalle) {
      await this.executeKw('purchase.order.line', 'create', [[{
        order_id: orderId,
        product_id: item.componente_odoo_id,
        product_qty: parseFloat(item.cantidad) || 1,
        price_unit: parseFloat(item.precio_unitario) || 0,
        date_planned: new Date().toISOString().split('T')[0] // Fecha requerida
      }]]);
    }

    return orderId;
  }
}

// Exportar una única instancia para reutilizar la conexión/UID
module.exports = new OdooService();
