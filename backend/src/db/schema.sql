-- ============================================================
-- ElectroTrack ERP — TI Line Software
-- Schema DDL — MySQL 8.0
-- 18 tablas normalizadas en 3FN
-- ============================================================

-- ========================
-- CATÁLOGOS Y SEGURIDAD
-- ========================

CREATE TABLE IF NOT EXISTS roles (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    nombre      VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(200)
);

CREATE TABLE IF NOT EXISTS usuarios_erp (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    nombre      VARCHAR(100) NOT NULL,
    email       VARCHAR(100) NOT NULL UNIQUE,
    contrasena  VARCHAR(255) NOT NULL,
    rol_id      INT NOT NULL,
    activo      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (rol_id) REFERENCES roles(id)
);

CREATE TABLE IF NOT EXISTS departamentos (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    nombre      VARCHAR(100) NOT NULL UNIQUE,
    descripcion VARCHAR(200)
);

-- ========================
-- MÓDULO DE COMPRAS
-- ========================

CREATE TABLE IF NOT EXISTS proveedores (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    nombre          VARCHAR(150) NOT NULL,
    pais            VARCHAR(80) NOT NULL,
    moneda          ENUM('USD', 'MXN') NOT NULL DEFAULT 'MXN',
    tipo            ENUM('internacional', 'local') NOT NULL DEFAULT 'local',
    contacto_email  VARCHAR(100),
    contacto_tel    VARCHAR(30),
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    odoo_id         INT DEFAULT NULL COMMENT 'ID del partner en Odoo',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ordenes_compra (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    proveedor_id    INT NOT NULL,
    fecha           DATE NOT NULL,
    estado          ENUM('borrador', 'confirmada', 'recibida', 'cancelada') NOT NULL DEFAULT 'borrador',
    tipo_cambio     DECIMAL(10,4) DEFAULT 1.0000 COMMENT 'Tipo de cambio USD→MXN, 1.0 si es MXN',
    total_mxn       DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    notas           TEXT,
    odoo_id         INT DEFAULT NULL COMMENT 'ID de la purchase.order en Odoo',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (proveedor_id) REFERENCES proveedores(id)
);

CREATE TABLE IF NOT EXISTS detalle_orden_compra (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    orden_id        INT NOT NULL,
    componente_id   INT NOT NULL,
    cantidad        INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL COMMENT 'Precio en la moneda del proveedor',
    subtotal_mxn    DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    FOREIGN KEY (orden_id) REFERENCES ordenes_compra(id) ON DELETE CASCADE
);

-- ========================
-- MÓDULO DE INVENTARIO
-- ========================

CREATE TABLE IF NOT EXISTS componentes (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    nombre          VARCHAR(150) NOT NULL,
    sku             VARCHAR(50) NOT NULL UNIQUE,
    categoria       VARCHAR(80) DEFAULT 'general',
    unidad_medida   VARCHAR(20) DEFAULT 'pieza',
    stock_actual    INT NOT NULL DEFAULT 0,
    stock_minimo    INT NOT NULL DEFAULT 10,
    costo_promedio  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    odoo_id         INT DEFAULT NULL COMMENT 'ID del producto en Odoo',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Agregar FK al detalle de compra ahora que componentes existe
ALTER TABLE detalle_orden_compra
    ADD CONSTRAINT fk_detalle_compra_componente
    FOREIGN KEY (componente_id) REFERENCES componentes(id);

CREATE TABLE IF NOT EXISTS productos_terminados (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    nombre              VARCHAR(150) NOT NULL DEFAULT 'Nodo Sensor ElectroTrack',
    sku                 VARCHAR(50) NOT NULL DEFAULT 'NSE-001',
    numero_serie        VARCHAR(50) UNIQUE COMMENT 'Dirección MAC del dispositivo',
    costo_produccion    DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    precio_venta        DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    estado              ENUM('en_produccion', 'disponible', 'vendido') NOT NULL DEFAULT 'en_produccion',
    notas               TEXT,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bom (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    producto_nombre     VARCHAR(150) NOT NULL DEFAULT 'Nodo Sensor ElectroTrack',
    componente_id       INT NOT NULL,
    cantidad_requerida  INT NOT NULL DEFAULT 1,
    FOREIGN KEY (componente_id) REFERENCES componentes(id)
);

CREATE TABLE IF NOT EXISTS movimientos_inventario (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    tipo            ENUM('entrada_compra', 'salida_produccion', 'entrada_produccion', 'salida_venta', 'ajuste', 'desecho') NOT NULL,
    componente_id   INT DEFAULT NULL,
    producto_id     INT DEFAULT NULL,
    cantidad        INT NOT NULL,
    referencia      VARCHAR(150) COMMENT 'Ej: PO-5, PROD-3, VENTA-12',
    fecha           DATE NOT NULL,
    notas           VARCHAR(255),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (componente_id) REFERENCES componentes(id),
    FOREIGN KEY (producto_id) REFERENCES productos_terminados(id)
);

CREATE TABLE IF NOT EXISTS alertas_reorden (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    componente_id   INT NOT NULL,
    stock_actual    INT NOT NULL,
    stock_minimo    INT NOT NULL,
    estado          ENUM('activa', 'resuelta') NOT NULL DEFAULT 'activa',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (componente_id) REFERENCES componentes(id)
);

-- ========================
-- MÓDULO DE VENTAS
-- ========================

CREATE TABLE IF NOT EXISTS clientes (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    nombre          VARCHAR(150) NOT NULL,
    tipo            ENUM('residencial', 'comercial') NOT NULL DEFAULT 'residencial',
    rfc             VARCHAR(20),
    email           VARCHAR(100),
    telefono        VARCHAR(30),
    direccion       VARCHAR(255),
    dias_credito    INT NOT NULL DEFAULT 0 COMMENT '0 para residencial, 30 para comercial',
    limite_credito  DECIMAL(12,2) DEFAULT 0.00,
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pedidos_venta (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    cliente_id      INT NOT NULL,
    fecha           DATE NOT NULL,
    estado          ENUM('borrador', 'confirmado', 'facturado', 'cancelado') NOT NULL DEFAULT 'borrador',
    forma_pago      ENUM('contado', 'credito_30') NOT NULL DEFAULT 'contado',
    total_mxn       DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    notas           TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id)
);

CREATE TABLE IF NOT EXISTS detalle_pedido_venta (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id       INT NOT NULL,
    producto_id     INT NOT NULL,
    cantidad        INT NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal        DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    FOREIGN KEY (pedido_id) REFERENCES pedidos_venta(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos_terminados(id)
);

CREATE TABLE IF NOT EXISTS facturas (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id           INT NOT NULL UNIQUE,
    fecha_emision       DATE NOT NULL,
    fecha_vencimiento   DATE NOT NULL,
    estado              ENUM('pendiente', 'pagada', 'vencida') NOT NULL DEFAULT 'pendiente',
    total_mxn           DECIMAL(12,2) NOT NULL,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pedido_id) REFERENCES pedidos_venta(id)
);

-- ========================
-- MÓDULO DE CONTABILIDAD
-- ========================

CREATE TABLE IF NOT EXISTS cuentas_contables (
    id      INT AUTO_INCREMENT PRIMARY KEY,
    codigo  VARCHAR(20) NOT NULL UNIQUE,
    nombre  VARCHAR(150) NOT NULL,
    tipo    ENUM('activo', 'pasivo', 'ingreso', 'gasto', 'capital') NOT NULL,
    saldo   DECIMAL(14,2) NOT NULL DEFAULT 0.00
);

CREATE TABLE IF NOT EXISTS asientos_contables (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    fecha               DATE NOT NULL,
    descripcion         VARCHAR(255) NOT NULL,
    referencia_origen   VARCHAR(100) COMMENT 'Ej: FACTURA-5, PO-3',
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS movimientos_contables (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    asiento_id  INT NOT NULL,
    cuenta_id   INT NOT NULL,
    debe        DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    haber       DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    FOREIGN KEY (asiento_id) REFERENCES asientos_contables(id) ON DELETE CASCADE,
    FOREIGN KEY (cuenta_id) REFERENCES cuentas_contables(id)
);

CREATE TABLE IF NOT EXISTS cuentas_por_cobrar (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    factura_id          INT NOT NULL,
    cliente_id          INT NOT NULL,
    monto               DECIMAL(12,2) NOT NULL,
    fecha_emision       DATE NOT NULL,
    fecha_vencimiento   DATE NOT NULL,
    estado              ENUM('pendiente', 'pagada', 'vencida') NOT NULL DEFAULT 'pendiente',
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (factura_id) REFERENCES facturas(id),
    FOREIGN KEY (cliente_id) REFERENCES clientes(id)
);

CREATE TABLE IF NOT EXISTS cuentas_por_pagar (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    orden_compra_id     INT NOT NULL,
    proveedor_id        INT NOT NULL,
    monto               DECIMAL(12,2) NOT NULL,
    fecha_emision       DATE NOT NULL,
    fecha_vencimiento   DATE NOT NULL,
    estado              ENUM('pendiente', 'pagada', 'vencida') NOT NULL DEFAULT 'pendiente',
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (orden_compra_id) REFERENCES ordenes_compra(id),
    FOREIGN KEY (proveedor_id) REFERENCES proveedores(id)
);
