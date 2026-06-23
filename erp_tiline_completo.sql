-- ============================================================
-- ElectroTrack ERP â€” TI Line Software
-- Schema DDL â€” MySQL 8.0
-- 18 tablas normalizadas en 3FN
-- ============================================================

-- ========================
-- CATÃLOGOS Y SEGURIDAD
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
-- MÃ“DULO DE COMPRAS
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
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ordenes_compra (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    proveedor_id    INT NOT NULL,
    fecha           DATE NOT NULL,
    estado          ENUM('borrador', 'confirmada', 'recibida', 'cancelada') NOT NULL DEFAULT 'borrador',
    tipo_cambio     DECIMAL(10,4) DEFAULT 1.0000 COMMENT 'Tipo de cambio USDâ†’MXN, 1.0 si es MXN',
    total_mxn       DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    notas           TEXT,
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
-- MÃ“DULO DE INVENTARIO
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
    numero_serie        VARCHAR(50) UNIQUE COMMENT 'DirecciÃ³n MAC del dispositivo',
    costo_produccion    DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    precio_venta        DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    estado              ENUM('en_produccion', 'disponible', 'vendido') NOT NULL DEFAULT 'en_produccion',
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
-- MÃ“DULO DE VENTAS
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
-- MÃ“DULO DE CONTABILIDAD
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
-- ============================================================
-- ElectroTrack ERP â€” Datos Simulados Iniciales (Seed)
-- Empresa: TI Line Software â€” MazatlÃ¡n, Sinaloa
-- ============================================================

-- ========================
-- ROLES
-- ========================
INSERT INTO roles (nombre, descripcion) VALUES
('admin',   'Administrador del ERP â€” acceso total, modifica contabilidad y precios'),
('compras', 'Responsable de Compras â€” gestiona proveedores y Ã³rdenes de compra'),
('almacen', 'Responsable de AlmacÃ©n â€” controla inventario y producciÃ³n'),
('ventas',  'Responsable de Ventas â€” gestiona clientes, pedidos y facturaciÃ³n');

-- ========================
-- USUARIOS DEL ERP
-- ========================
INSERT INTO usuarios_erp (nombre, email, contrasena, rol_id) VALUES
('Carlos Admin',     'admin@tiline.mx',    'admin123',   1),
('Laura Compras',    'compras@tiline.mx',   'compras123', 2),
('Miguel AlmacÃ©n',   'almacen@tiline.mx',   'almacen123', 3),
('Ana Ventas',       'ventas@tiline.mx',    'ventas123',  4);

-- ========================
-- DEPARTAMENTOS
-- ========================
INSERT INTO departamentos (nombre, descripcion) VALUES
('DirecciÃ³n General',   'AdministraciÃ³n y toma de decisiones estratÃ©gicas'),
('Compras',             'AdquisiciÃ³n de materia prima y gestiÃ³n de proveedores'),
('AlmacÃ©n / ProducciÃ³n','Control de inventario y ensamblaje de nodos sensores'),
('Ventas',              'ComercializaciÃ³n y atenciÃ³n a clientes'),
('Finanzas',            'Contabilidad, cuentas por cobrar y pagar');

-- ========================
-- PROVEEDORES
-- ========================
INSERT INTO proveedores (nombre, pais, moneda, tipo, contacto_email, contacto_tel) VALUES
('Espressif Systems',          'China',   'USD', 'internacional', 'sales@espressif.com',    '+86-21-31723009'),
('YHDC (Yueqing Hedu)',        'China',   'USD', 'internacional', 'export@yhdc.com',        '+86-577-62797270'),
('DigiKey Electronics',        'USA',     'USD', 'internacional', 'sales@digikey.com',      '+1-800-344-4539'),
('3D Print MazatlÃ¡n',          'MÃ©xico',  'MXN', 'local',         'contacto@3dprintmzt.mx', '669-123-4567'),
('ElectrÃ³nica Sinaloa S.A.',   'MÃ©xico',  'MXN', 'local',         'ventas@elecsinaloa.mx',  '669-987-6543');

-- ========================
-- COMPONENTES (Materia Prima)
-- ========================
INSERT INTO componentes (nombre, sku, categoria, unidad_medida, stock_actual, stock_minimo, costo_promedio) VALUES
('Microcontrolador ESP32-S3 DevKit',  'ESP32-S3-DK',  'microcontrolador', 'pieza',  45,  10, 185.50),
('Sensor de Corriente SCT-013-030',   'SCT-013-030',  'sensor',           'pieza',  38,  10, 125.00),
('Carcasa Impresa 3D (PLA)',          'CARC-3D-V2',   'carcasa',          'pieza',  60,  15,  35.00),
('Conector Jack 3.5mm Hembra',        'JACK-3.5F',    'conector',         'pieza', 120,  20,   8.50),
('Resistencia 10kÎ© 1/4W',            'RES-10K',      'componente',       'pieza', 200,  50,   0.50),
('Cable Dupont Hembra 20cm (pack 10)','CABLE-DPF20',  'cable',            'pack',   80,  20,  15.00),
('Soldadura de estaÃ±o 60/40 1m',      'SOLD-6040',    'insumo',           'metro', 150,  30,   5.00),
('Caja de empaque con espuma',         'CAJA-EMP-01',  'empaque',          'pieza',  70,  20,  12.00);

-- ========================
-- BOM â€” Lista de Materiales del Nodo Sensor ElectroTrack
-- ========================
INSERT INTO bom (producto_nombre, componente_id, cantidad_requerida) VALUES
('Nodo Sensor ElectroTrack', 1, 1),   -- 1Ã— ESP32-S3
('Nodo Sensor ElectroTrack', 2, 1),   -- 1Ã— SCT-013
('Nodo Sensor ElectroTrack', 3, 1),   -- 1Ã— Carcasa 3D
('Nodo Sensor ElectroTrack', 4, 2),   -- 2Ã— Jack 3.5mm
('Nodo Sensor ElectroTrack', 5, 3),   -- 3Ã— Resistencia 10kÎ©
('Nodo Sensor ElectroTrack', 6, 1),   -- 1Ã— Pack cable Dupont
('Nodo Sensor ElectroTrack', 7, 2),   -- 2Ã— metros soldadura
('Nodo Sensor ElectroTrack', 8, 1);   -- 1Ã— Caja empaque

-- ========================
-- CLIENTES
-- ========================
INSERT INTO clientes (nombre, tipo, rfc, email, telefono, direccion, dias_credito, limite_credito) VALUES
('MarÃ­a GarcÃ­a LÃ³pez',         'residencial', 'GALM880512AB1', 'maria.garcia@gmail.com',    '669-111-2233', 'Col. Centro, MazatlÃ¡n',          0,     0.00),
('Roberto HernÃ¡ndez Silva',    'residencial', 'HESR920301CD2', 'roberto.hs@hotmail.com',    '669-222-3344', 'Fracc. El Toreo, MazatlÃ¡n',      0,     0.00),
('Elena RamÃ­rez DÃ­az',         'residencial', 'RADE850715EF3', 'elena.rd@gmail.com',        '669-333-4455', 'Col. Lomas del Mar, MazatlÃ¡n',   0,     0.00),
('JosÃ© Luis Moreno Castro',    'residencial', 'MOCJ900428GH4', 'jlmoreno@yahoo.com',        '669-444-5566', 'Col. Palos Prietos, MazatlÃ¡n',   0,     0.00),
('Patricia SÃ¡nchez Ruiz',      'residencial', 'SARP780920IJ5', 'paty.sr@gmail.com',         '669-555-6677', 'Fracc. Real del Valle, MazatlÃ¡n',0,     0.00),
('Fernando Torres Blanco',     'residencial', 'TOBF950613KL6', 'fer.torres@outlook.com',    '669-666-7788', 'Col. TellerÃ­a, MazatlÃ¡n',        0,     0.00),
('LucÃ­a Mendoza Ortiz',        'residencial', 'MEOL870204MN7', 'lucia.mo@gmail.com',        '669-777-8899', 'Fracc. El Cid, MazatlÃ¡n',        0,     0.00),
('Distribuidora ElÃ©ctrica del PacÃ­fico S.A.',  'comercial', 'DEP200315OP8', 'compras@distelpac.mx', '669-888-9900', 'Zona Industrial, MazatlÃ¡n',  30, 50000.00),
('Instalaciones TÃ©cnicas del Noroeste S.C.',   'comercial', 'ITN190722QR9', 'admin@itnorte.mx',     '667-111-0011', 'Centro, CuliacÃ¡n',           30, 35000.00),
('SmartHome Sinaloa S.A. de C.V.',             'comercial', 'SHS210530ST0', 'pedidos@smarthomesln.mx','669-222-0022','Fracc. Marina, MazatlÃ¡n',    30, 60000.00);

-- ========================
-- CUENTAS CONTABLES (Plan de Cuentas Simplificado)
-- ========================
INSERT INTO cuentas_contables (codigo, nombre, tipo, saldo) VALUES
-- Activos
('1100', 'Caja y Bancos',                     'activo',   150000.00),
('1200', 'Cuentas por Cobrar',                'activo',        0.00),
('1300', 'Inventario de Materia Prima',       'activo',        0.00),
('1400', 'Inventario de Producto Terminado',  'activo',        0.00),
-- Pasivos
('2100', 'Cuentas por Pagar a Proveedores',   'pasivo',        0.00),
-- Ingresos
('4100', 'Ingresos por Venta de Nodos',       'ingreso',       0.00),
-- Gastos
('5100', 'Costo de Ventas',                   'gasto',         0.00),
('5200', 'Costo de Materia Prima',            'gasto',         0.00),
-- Capital
('3100', 'Capital Social',                    'capital',  150000.00);

-- ========================
-- Ã“RDENES DE COMPRA HISTÃ“RICAS (3 meses)
-- ========================

-- Orden 1: Compra internacional a Espressif (Marzo 2026)
INSERT INTO ordenes_compra (proveedor_id, fecha, estado, tipo_cambio, total_mxn, notas) VALUES
(1, '2026-03-15', 'recibida', 17.25, 0.00, 'Lote inicial ESP32-S3 para producciÃ³n Q2');
INSERT INTO detalle_orden_compra (orden_id, componente_id, cantidad, precio_unitario, subtotal_mxn) VALUES
(1, 1, 30, 10.75, 5563.13);   -- 30Ã— ESP32-S3 a $10.75 USD Ã— TC 17.25
UPDATE ordenes_compra SET total_mxn = 5563.13 WHERE id = 1;

-- Orden 2: Compra internacional a YHDC (Marzo 2026)
INSERT INTO ordenes_compra (proveedor_id, fecha, estado, tipo_cambio, total_mxn, notas) VALUES
(2, '2026-03-18', 'recibida', 17.25, 0.00, 'Lote inicial sensores SCT-013');
INSERT INTO detalle_orden_compra (orden_id, componente_id, cantidad, precio_unitario, subtotal_mxn) VALUES
(2, 2, 25, 7.25, 3128.13);    -- 25Ã— SCT-013 a $7.25 USD Ã— TC 17.25
UPDATE ordenes_compra SET total_mxn = 3128.13 WHERE id = 2;

-- Orden 3: Compra local a 3D Print MazatlÃ¡n (Abril 2026)
INSERT INTO ordenes_compra (proveedor_id, fecha, estado, tipo_cambio, total_mxn, notas) VALUES
(4, '2026-04-05', 'recibida', 1.0000, 0.00, 'Carcasas y cajas de empaque');
INSERT INTO detalle_orden_compra (orden_id, componente_id, cantidad, precio_unitario, subtotal_mxn) VALUES
(3, 3, 40, 35.00, 1400.00),   -- 40Ã— Carcasa 3D
(3, 8, 40, 12.00, 480.00);    -- 40Ã— Cajas empaque
UPDATE ordenes_compra SET total_mxn = 1880.00 WHERE id = 3;

-- Orden 4: Compra local a ElectrÃ³nica Sinaloa (Abril 2026)
INSERT INTO ordenes_compra (proveedor_id, fecha, estado, tipo_cambio, total_mxn, notas) VALUES
(5, '2026-04-10', 'recibida', 1.0000, 0.00, 'Conectores, resistencias, cables y soldadura');
INSERT INTO detalle_orden_compra (orden_id, componente_id, cantidad, precio_unitario, subtotal_mxn) VALUES
(4, 4, 80, 8.50, 680.00),     -- 80Ã— Jack 3.5mm
(4, 5, 150, 0.50, 75.00),     -- 150Ã— Resistencias
(4, 6, 50, 15.00, 750.00),    -- 50Ã— Pack cables
(4, 7, 100, 5.00, 500.00);    -- 100Ã— metros soldadura
UPDATE ordenes_compra SET total_mxn = 2005.00 WHERE id = 4;

-- Orden 5: Reorden ESP32 (Mayo 2026, TC subiÃ³)
INSERT INTO ordenes_compra (proveedor_id, fecha, estado, tipo_cambio, total_mxn, notas) VALUES
(1, '2026-05-20', 'recibida', 17.80, 0.00, 'Reorden ESP32-S3 â€” TC elevado');
INSERT INTO detalle_orden_compra (orden_id, componente_id, cantidad, precio_unitario, subtotal_mxn) VALUES
(5, 1, 20, 10.75, 3827.00);   -- 20Ã— ESP32-S3 a $10.75 USD Ã— TC 17.80
UPDATE ordenes_compra SET total_mxn = 3827.00 WHERE id = 5;

-- Orden 6: Pendiente de pago (Junio 2026)
INSERT INTO ordenes_compra (proveedor_id, fecha, estado, tipo_cambio, total_mxn, notas) VALUES
(3, '2026-06-10', 'confirmada', 17.50, 0.00, 'Componentes varios DigiKey â€” pendiente de recepciÃ³n');
INSERT INTO detalle_orden_compra (orden_id, componente_id, cantidad, precio_unitario, subtotal_mxn) VALUES
(6, 2, 20, 7.50, 2625.00);    -- 20Ã— SCT-013 a $7.50 USD Ã— TC 17.50
UPDATE ordenes_compra SET total_mxn = 2625.00 WHERE id = 6;

-- ========================
-- MOVIMIENTOS DE INVENTARIO (Entradas por compra)
-- ========================
INSERT INTO movimientos_inventario (tipo, componente_id, cantidad, referencia, fecha) VALUES
('entrada_compra', 1, 30,  'PO-1', '2026-03-20'),
('entrada_compra', 2, 25,  'PO-2', '2026-03-25'),
('entrada_compra', 3, 40,  'PO-3', '2026-04-08'),
('entrada_compra', 8, 40,  'PO-3', '2026-04-08'),
('entrada_compra', 4, 80,  'PO-4', '2026-04-13'),
('entrada_compra', 5, 150, 'PO-4', '2026-04-13'),
('entrada_compra', 6, 50,  'PO-4', '2026-04-13'),
('entrada_compra', 7, 100, 'PO-4', '2026-04-13'),
('entrada_compra', 1, 20,  'PO-5', '2026-05-25');

-- ========================
-- PRODUCTOS TERMINADOS (15 nodos ensamblados con MAC Ãºnicas)
-- ========================
INSERT INTO productos_terminados (nombre, sku, numero_serie, costo_produccion, precio_venta, estado) VALUES
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:01', 404.00, 899.00, 'vendido'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:02', 404.00, 899.00, 'vendido'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:03', 404.00, 899.00, 'vendido'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:04', 404.00, 899.00, 'vendido'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:05', 404.00, 899.00, 'vendido'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:06', 404.00, 899.00, 'vendido'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:07', 404.00, 899.00, 'vendido'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:08', 404.00, 899.00, 'vendido'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:09', 404.00, 899.00, 'disponible'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:0A', 404.00, 899.00, 'disponible'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:0B', 404.00, 899.00, 'disponible'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:0C', 404.00, 899.00, 'disponible'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:0D', 404.00, 899.00, 'disponible'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:0E', 404.00, 899.00, 'en_produccion'),
('Nodo Sensor ElectroTrack', 'NSE-001', 'A4:CF:12:E8:3B:0F', 404.00, 899.00, 'en_produccion');

-- Movimientos de producciÃ³n (componentes descontados)
INSERT INTO movimientos_inventario (tipo, componente_id, cantidad, referencia, fecha) VALUES
('salida_produccion', 1, 15, 'PROD-LOTE-1', '2026-04-20'),  -- 15Ã— ESP32
('salida_produccion', 2, 15, 'PROD-LOTE-1', '2026-04-20'),  -- 15Ã— SCT-013
('salida_produccion', 3, 15, 'PROD-LOTE-1', '2026-04-20'),  -- 15Ã— Carcasa
('salida_produccion', 4, 30, 'PROD-LOTE-1', '2026-04-20'),  -- 30Ã— Jack (2 por nodo)
('salida_produccion', 5, 45, 'PROD-LOTE-1', '2026-04-20'),  -- 45Ã— Resistencias (3 por nodo)
('salida_produccion', 6, 15, 'PROD-LOTE-1', '2026-04-20'),  -- 15Ã— Cable pack
('salida_produccion', 7, 30, 'PROD-LOTE-1', '2026-04-20'),  -- 30Ã— metros soldadura
('salida_produccion', 8, 15, 'PROD-LOTE-1', '2026-04-20');  -- 15Ã— Cajas empaque

-- Entradas de producto terminado
INSERT INTO movimientos_inventario (tipo, producto_id, cantidad, referencia, fecha) VALUES
('entrada_produccion', 1,  1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 2,  1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 3,  1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 4,  1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 5,  1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 6,  1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 7,  1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 8,  1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 9,  1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 10, 1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 11, 1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 12, 1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 13, 1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 14, 1, 'PROD-LOTE-1', '2026-04-20'),
('entrada_produccion', 15, 1, 'PROD-LOTE-1', '2026-04-20');

-- Desecho (2 componentes daÃ±ados)
INSERT INTO movimientos_inventario (tipo, componente_id, cantidad, referencia, fecha, notas) VALUES
('desecho', 5, 5, 'AJUSTE-001', '2026-04-22', 'Resistencias daÃ±adas por sobrecalentamiento en soldadura'),
('desecho', 4, 2, 'AJUSTE-002', '2026-05-10', 'Conectores defectuosos de fÃ¡brica');

-- ========================
-- PEDIDOS DE VENTA (12 pedidos â€” 8 residenciales contado, 4 comerciales crÃ©dito)
-- ========================
INSERT INTO pedidos_venta (cliente_id, fecha, estado, forma_pago, total_mxn) VALUES
(1, '2026-05-01', 'facturado', 'contado',     899.00),
(2, '2026-05-03', 'facturado', 'contado',     899.00),
(3, '2026-05-05', 'facturado', 'contado',     899.00),
(4, '2026-05-10', 'facturado', 'contado',     899.00),
(5, '2026-05-15', 'facturado', 'contado',     899.00),
(8, '2026-05-18', 'facturado', 'credito_30', 1798.00),  -- Distribuidor: 2 nodos
(6, '2026-05-25', 'facturado', 'contado',     899.00),
(9, '2026-06-01', 'facturado', 'credito_30',  899.00),
(7, '2026-06-05', 'facturado', 'contado',     899.00),
(10,'2026-06-10', 'confirmado','credito_30', 1798.00),  -- SmartHome: pendiente factura
(1, '2026-06-15', 'borrador',  'contado',     899.00),  -- Recompra MarÃ­a (borrador)
(8, '2026-06-18', 'confirmado','credito_30',  899.00);  -- Distribuidor: recompra

-- Detalle de pedidos
INSERT INTO detalle_pedido_venta (pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES
(1, 1, 1, 899.00, 899.00),
(2, 2, 1, 899.00, 899.00),
(3, 3, 1, 899.00, 899.00),
(4, 4, 1, 899.00, 899.00),
(5, 5, 1, 899.00, 899.00),
(6, 6, 1, 899.00, 899.00),
(6, 7, 1, 899.00, 899.00),  -- Distribuidor comprÃ³ 2
(7, 8, 1, 899.00, 899.00),
(8, 9, 1, 899.00, 899.00),
(9, 10, 1, 899.00, 899.00);

-- ========================
-- FACTURAS (de pedidos facturados)
-- ========================
INSERT INTO facturas (pedido_id, fecha_emision, fecha_vencimiento, estado, total_mxn) VALUES
(1, '2026-05-01', '2026-05-01', 'pagada',    899.00),   -- Contado â†’ pagada inmediato
(2, '2026-05-03', '2026-05-03', 'pagada',    899.00),
(3, '2026-05-05', '2026-05-05', 'pagada',    899.00),
(4, '2026-05-10', '2026-05-10', 'pagada',    899.00),
(5, '2026-05-15', '2026-05-15', 'pagada',    899.00),
(6, '2026-05-18', '2026-06-17', 'pendiente',1798.00),   -- CrÃ©dito 30 dÃ­as â†’ pendiente
(7, '2026-05-25', '2026-05-25', 'pagada',    899.00),
(8, '2026-06-01', '2026-07-01', 'pendiente',  899.00),  -- CrÃ©dito 30 dÃ­as
(9, '2026-06-05', '2026-06-05', 'pagada',    899.00);

-- ========================
-- CUENTAS POR COBRAR (solo ventas a crÃ©dito)
-- ========================
INSERT INTO cuentas_por_cobrar (factura_id, cliente_id, monto, fecha_emision, fecha_vencimiento, estado) VALUES
(6, 8,  1798.00, '2026-05-18', '2026-06-17', 'vencida'),    -- Distribuidor: venciÃ³ el 17 junio
(7, 9,   899.00, '2026-06-01', '2026-07-01', 'pendiente');  -- ITN: aÃºn en plazo

-- ========================
-- CUENTAS POR PAGAR (proveedores)
-- ========================
INSERT INTO cuentas_por_pagar (orden_compra_id, proveedor_id, monto, fecha_emision, fecha_vencimiento, estado) VALUES
(1, 1, 5563.13, '2026-03-15', '2026-04-14', 'pagada'),
(2, 2, 3128.13, '2026-03-18', '2026-04-17', 'pagada'),
(3, 4, 1880.00, '2026-04-05', '2026-05-05', 'pagada'),
(4, 5, 2005.00, '2026-04-10', '2026-05-10', 'pagada'),
(5, 1, 3827.00, '2026-05-20', '2026-06-19', 'vencida'),   -- VenciÃ³ ayer
(6, 3, 2625.00, '2026-06-10', '2026-07-10', 'pendiente'); -- DigiKey pendiente

-- ========================
-- ASIENTOS CONTABLES (generados por las operaciones)
-- ========================

-- Asiento 1: Compra PO-1 recibida
INSERT INTO asientos_contables (fecha, descripcion, referencia_origen) VALUES
('2026-03-20', 'RecepciÃ³n de 30Ã— ESP32-S3 de Espressif Systems', 'PO-1');
INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES
(1, 3, 5563.13, 0.00),    -- Debe: Inventario Materia Prima
(1, 5, 0.00, 5563.13);    -- Haber: Cuentas por Pagar

-- Asiento 2: Compra PO-2 recibida
INSERT INTO asientos_contables (fecha, descripcion, referencia_origen) VALUES
('2026-03-25', 'RecepciÃ³n de 25Ã— SCT-013 de YHDC', 'PO-2');
INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES
(2, 3, 3128.13, 0.00),
(2, 5, 0.00, 3128.13);

-- Asiento 3: Venta contado a MarÃ­a GarcÃ­a (Factura 1)
INSERT INTO asientos_contables (fecha, descripcion, referencia_origen) VALUES
('2026-05-01', 'Venta de contado â€” 1Ã— Nodo Sensor a MarÃ­a GarcÃ­a', 'FACTURA-1');
INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES
(3, 1,  899.00, 0.00),    -- Debe: Caja y Bancos
(3, 6,  0.00,   899.00),  -- Haber: Ingresos por Venta
(3, 7,  404.00, 0.00),    -- Debe: Costo de Ventas
(3, 4,  0.00,   404.00);  -- Haber: Inventario Prod. Terminado

-- Asiento 4: Venta a crÃ©dito a Distribuidora (Factura 6)
INSERT INTO asientos_contables (fecha, descripcion, referencia_origen) VALUES
('2026-05-18', 'Venta a crÃ©dito 30d â€” 2Ã— Nodo Sensor a Dist. ElÃ©ctrica del PacÃ­fico', 'FACTURA-6');
INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES
(4, 2,  1798.00, 0.00),   -- Debe: Cuentas por Cobrar
(4, 6,  0.00,   1798.00), -- Haber: Ingresos por Venta
(4, 7,  808.00,  0.00),   -- Debe: Costo de Ventas (2 nodos)
(4, 4,  0.00,    808.00); -- Haber: Inventario Prod. Terminado

-- Asiento 5: Pago a proveedor Espressif (PO-1)
INSERT INTO asientos_contables (fecha, descripcion, referencia_origen) VALUES
('2026-04-14', 'Pago a Espressif Systems â€” PO-1', 'PAGO-PO-1');
INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES
(5, 5, 5563.13, 0.00),    -- Debe: Cuentas por Pagar (se liquida)
(5, 1, 0.00, 5563.13);    -- Haber: Caja y Bancos

-- ========================
-- ALERTAS DE REORDEN (ninguna activa ahora â€” stock estÃ¡ bien)
-- ========================
INSERT INTO alertas_reorden (componente_id, stock_actual, stock_minimo, estado, created_at) VALUES
(1, 8, 10, 'resuelta', '2026-05-15 10:00:00'),  -- Alerta que se resolviÃ³ con PO-5
(2, 9, 10, 'resuelta', '2026-05-15 10:05:00');   -- Resuelta con recepciÃ³n pendiente
-- ============================================================
-- ElectroTrack ERP â€” Vistas SQL para Power BI
-- 6 vistas que precomputan los KPIs estratÃ©gicos
-- ============================================================

-- --------------------------------------------------------
-- VISTA 1: RotaciÃ³n de Inventario (DÃ­as)
-- FÃ³rmula: (Inventario Promedio / Costo de Ventas) Ã— 365
-- --------------------------------------------------------
CREATE OR REPLACE VIEW v_rotacion_inventario AS
SELECT
    c.id AS componente_id,
    c.nombre AS componente,
    c.sku,
    c.stock_actual,
    c.costo_promedio,
    (c.stock_actual * c.costo_promedio) AS valor_inventario,
    COALESCE(SUM(CASE WHEN mi.tipo = 'salida_produccion' THEN mi.cantidad ELSE 0 END), 0) AS total_salidas,
    COALESCE(SUM(CASE WHEN mi.tipo = 'salida_produccion' THEN mi.cantidad * c.costo_promedio ELSE 0 END), 0) AS costo_salidas,
    CASE
        WHEN SUM(CASE WHEN mi.tipo = 'salida_produccion' THEN mi.cantidad * c.costo_promedio ELSE 0 END) > 0
        THEN ROUND(
            ((c.stock_actual * c.costo_promedio) /
             SUM(CASE WHEN mi.tipo = 'salida_produccion' THEN mi.cantidad * c.costo_promedio ELSE 0 END)
            ) * 365, 1)
        ELSE 0
    END AS dias_rotacion
FROM componentes c
LEFT JOIN movimientos_inventario mi ON mi.componente_id = c.id
GROUP BY c.id, c.nombre, c.sku, c.stock_actual, c.costo_promedio;

-- --------------------------------------------------------
-- VISTA 2: Tasa de Desecho de Componentes (%)
-- FÃ³rmula: (Unidades daÃ±adas / Total usadas) Ã— 100
-- --------------------------------------------------------
CREATE OR REPLACE VIEW v_tasa_desecho AS
SELECT
    c.id AS componente_id,
    c.nombre AS componente,
    c.sku,
    COALESCE(SUM(CASE WHEN mi.tipo = 'desecho' THEN mi.cantidad ELSE 0 END), 0) AS unidades_desechadas,
    COALESCE(SUM(CASE WHEN mi.tipo IN ('salida_produccion', 'desecho') THEN mi.cantidad ELSE 0 END), 0) AS total_usadas,
    CASE
        WHEN SUM(CASE WHEN mi.tipo IN ('salida_produccion', 'desecho') THEN mi.cantidad ELSE 0 END) > 0
        THEN ROUND(
            (SUM(CASE WHEN mi.tipo = 'desecho' THEN mi.cantidad ELSE 0 END) * 100.0) /
             SUM(CASE WHEN mi.tipo IN ('salida_produccion', 'desecho') THEN mi.cantidad ELSE 0 END)
        , 2)
        ELSE 0
    END AS tasa_desecho_pct
FROM componentes c
LEFT JOIN movimientos_inventario mi ON mi.componente_id = c.id
GROUP BY c.id, c.nombre, c.sku;

-- --------------------------------------------------------
-- VISTA 3: Margen de Utilidad Bruta (%)
-- FÃ³rmula: [(Ingresos - Costo Ventas) / Ingresos] Ã— 100
-- --------------------------------------------------------
CREATE OR REPLACE VIEW v_margen_utilidad AS
SELECT
    MONTH(f.fecha_emision) AS mes_num,
    MONTHNAME(f.fecha_emision) AS mes_nombre,
    YEAR(f.fecha_emision) AS anio,
    SUM(f.total_mxn) AS ingresos_totales,
    COALESCE(SUM(
        (SELECT SUM(dpv.cantidad * pt.costo_produccion)
         FROM detalle_pedido_venta dpv
         JOIN productos_terminados pt ON pt.id = dpv.producto_id
         WHERE dpv.pedido_id = pv.id)
    ), 0) AS costo_ventas,
    SUM(f.total_mxn) - COALESCE(SUM(
        (SELECT SUM(dpv.cantidad * pt.costo_produccion)
         FROM detalle_pedido_venta dpv
         JOIN productos_terminados pt ON pt.id = dpv.producto_id
         WHERE dpv.pedido_id = pv.id)
    ), 0) AS utilidad_bruta,
    CASE
        WHEN SUM(f.total_mxn) > 0
        THEN ROUND(
            ((SUM(f.total_mxn) - COALESCE(SUM(
                (SELECT SUM(dpv.cantidad * pt.costo_produccion)
                 FROM detalle_pedido_venta dpv
                 JOIN productos_terminados pt ON pt.id = dpv.producto_id
                 WHERE dpv.pedido_id = pv.id)
            ), 0)) / SUM(f.total_mxn)) * 100
        , 2)
        ELSE 0
    END AS margen_bruto_pct
FROM facturas f
JOIN pedidos_venta pv ON pv.id = f.pedido_id
GROUP BY YEAR(f.fecha_emision), MONTH(f.fecha_emision), MONTHNAME(f.fecha_emision)
ORDER BY anio, mes_num;

-- --------------------------------------------------------
-- VISTA 4: Volumen de Ventas Mensuales
-- Desglosado por tipo de cliente (residencial/comercial)
-- --------------------------------------------------------
CREATE OR REPLACE VIEW v_ventas_mensuales AS
SELECT
    MONTH(pv.fecha) AS mes_num,
    MONTHNAME(pv.fecha) AS mes_nombre,
    YEAR(pv.fecha) AS anio,
    cl.tipo AS tipo_cliente,
    COUNT(DISTINCT pv.id) AS num_pedidos,
    COALESCE(SUM(dpv.cantidad), 0) AS unidades_vendidas,
    COALESCE(SUM(pv.total_mxn), 0) AS total_facturado_mxn
FROM pedidos_venta pv
JOIN clientes cl ON cl.id = pv.cliente_id
LEFT JOIN detalle_pedido_venta dpv ON dpv.pedido_id = pv.id
WHERE pv.estado IN ('confirmado', 'facturado')
GROUP BY YEAR(pv.fecha), MONTH(pv.fecha), MONTHNAME(pv.fecha), cl.tipo
ORDER BY anio, mes_num, cl.tipo;

-- --------------------------------------------------------
-- VISTA 5: Ãndice de Cuentas por Cobrar
-- FÃ³rmula: (Facturas vencidas / Total a crÃ©dito) Ã— 100
-- --------------------------------------------------------
CREATE OR REPLACE VIEW v_cuentas_por_cobrar AS
SELECT
    cl.id AS cliente_id,
    cl.nombre AS cliente,
    cl.tipo AS tipo_cliente,
    COUNT(cxc.id) AS total_cuentas,
    SUM(CASE WHEN cxc.estado = 'vencida' THEN 1 ELSE 0 END) AS cuentas_vencidas,
    SUM(cxc.monto) AS monto_total,
    SUM(CASE WHEN cxc.estado = 'pendiente' THEN cxc.monto ELSE 0 END) AS monto_pendiente,
    SUM(CASE WHEN cxc.estado = 'vencida' THEN cxc.monto ELSE 0 END) AS monto_vencido,
    SUM(CASE WHEN cxc.estado = 'pagada' THEN cxc.monto ELSE 0 END) AS monto_cobrado,
    CASE
        WHEN COUNT(cxc.id) > 0
        THEN ROUND(
            (SUM(CASE WHEN cxc.estado = 'vencida' THEN 1 ELSE 0 END) * 100.0) / COUNT(cxc.id)
        , 2)
        ELSE 0
    END AS indice_morosidad_pct
FROM clientes cl
LEFT JOIN cuentas_por_cobrar cxc ON cxc.cliente_id = cl.id
GROUP BY cl.id, cl.nombre, cl.tipo;

-- --------------------------------------------------------
-- VISTA 6: Tasa de VinculaciÃ³n de Hardware
-- FÃ³rmula: (Dispositivos con MAC en BD / Nodos vendidos) Ã— 100
-- --------------------------------------------------------
CREATE OR REPLACE VIEW v_vinculacion_hardware AS
SELECT
    COUNT(*) AS total_nodos_producidos,
    SUM(CASE WHEN estado = 'vendido' THEN 1 ELSE 0 END) AS total_vendidos,
    SUM(CASE WHEN estado = 'disponible' THEN 1 ELSE 0 END) AS total_disponibles,
    SUM(CASE WHEN numero_serie IS NOT NULL THEN 1 ELSE 0 END) AS con_mac_registrada,
    SUM(CASE WHEN numero_serie IS NOT NULL AND estado = 'vendido' THEN 1 ELSE 0 END) AS vendidos_con_mac,
    CASE
        WHEN SUM(CASE WHEN estado = 'vendido' THEN 1 ELSE 0 END) > 0
        THEN ROUND(
            (SUM(CASE WHEN numero_serie IS NOT NULL AND estado = 'vendido' THEN 1 ELSE 0 END) * 100.0) /
             SUM(CASE WHEN estado = 'vendido' THEN 1 ELSE 0 END)
        , 2)
        ELSE 0
    END AS tasa_vinculacion_pct
FROM productos_terminados;

-- --------------------------------------------------------
-- VISTA AUXILIAR: Resumen Financiero Global (Flujo de Caja)
-- --------------------------------------------------------
CREATE OR REPLACE VIEW v_flujo_efectivo AS
SELECT
    'Ingresos por Ventas' AS concepto,
    COALESCE(SUM(CASE WHEN f.estado = 'pagada' THEN f.total_mxn ELSE 0 END), 0) AS monto
FROM facturas f
UNION ALL
SELECT
    'Cuentas por Cobrar Pendientes' AS concepto,
    COALESCE(SUM(CASE WHEN cxc.estado IN ('pendiente', 'vencida') THEN cxc.monto ELSE 0 END), 0) AS monto
FROM cuentas_por_cobrar cxc
UNION ALL
SELECT
    'Cuentas por Pagar Pendientes' AS concepto,
    COALESCE(SUM(CASE WHEN cxp.estado IN ('pendiente', 'vencida') THEN cxp.monto ELSE 0 END), 0) AS monto
FROM cuentas_por_pagar cxp
UNION ALL
SELECT
    'Valor de Inventario (Componentes)' AS concepto,
    COALESCE(SUM(c.stock_actual * c.costo_promedio), 0) AS monto
FROM componentes c
WHERE c.activo = TRUE;
