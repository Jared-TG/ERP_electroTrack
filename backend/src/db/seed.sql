-- ============================================================
-- ElectroTrack ERP — Datos Simulados Iniciales (Seed)
-- Empresa: TI Line Software — Mazatlán, Sinaloa
-- ============================================================

-- ========================
-- ROLES
-- ========================
INSERT INTO roles (nombre, descripcion) VALUES
('admin',   'Administrador del ERP — acceso total, modifica contabilidad y precios'),
('compras', 'Responsable de Compras — gestiona proveedores y órdenes de compra'),
('almacen', 'Responsable de Almacén — controla inventario y producción'),
('ventas',  'Responsable de Ventas — gestiona clientes, pedidos y facturación');

-- ========================
-- USUARIOS DEL ERP
-- ========================
INSERT INTO usuarios_erp (nombre, email, contrasena, rol_id) VALUES
('Carlos Admin',     'admin@tiline.mx',    'admin123',   1),
('Laura Compras',    'compras@tiline.mx',   'compras123', 2),
('Miguel Almacén',   'almacen@tiline.mx',   'almacen123', 3),
('Ana Ventas',       'ventas@tiline.mx',    'ventas123',  4);

-- ========================
-- DEPARTAMENTOS
-- ========================
INSERT INTO departamentos (nombre, descripcion) VALUES
('Dirección General',   'Administración y toma de decisiones estratégicas'),
('Compras',             'Adquisición de materia prima y gestión de proveedores'),
('Almacén / Producción','Control de inventario y ensamblaje de nodos sensores'),
('Ventas',              'Comercialización y atención a clientes'),
('Finanzas',            'Contabilidad, cuentas por cobrar y pagar');

-- ========================
-- PROVEEDORES
-- ========================
INSERT INTO proveedores (nombre, pais, moneda, tipo, contacto_email, contacto_tel) VALUES
('Espressif Systems',          'China',   'USD', 'internacional', 'sales@espressif.com',    '+86-21-31723009'),
('YHDC (Yueqing Hedu)',        'China',   'USD', 'internacional', 'export@yhdc.com',        '+86-577-62797270'),
('DigiKey Electronics',        'USA',     'USD', 'internacional', 'sales@digikey.com',      '+1-800-344-4539'),
('3D Print Mazatlán',          'México',  'MXN', 'local',         'contacto@3dprintmzt.mx', '669-123-4567'),
('Electrónica Sinaloa S.A.',   'México',  'MXN', 'local',         'ventas@elecsinaloa.mx',  '669-987-6543');

-- ========================
-- COMPONENTES (Materia Prima)
-- ========================
INSERT INTO componentes (nombre, sku, categoria, unidad_medida, stock_actual, stock_minimo, costo_promedio) VALUES
('Microcontrolador ESP32-S3 DevKit',  'ESP32-S3-DK',  'microcontrolador', 'pieza',  45,  10, 185.50),
('Sensor de Corriente SCT-013-030',   'SCT-013-030',  'sensor',           'pieza',  38,  10, 125.00),
('Carcasa Impresa 3D (PLA)',          'CARC-3D-V2',   'carcasa',          'pieza',  60,  15,  35.00),
('Conector Jack 3.5mm Hembra',        'JACK-3.5F',    'conector',         'pieza', 120,  20,   8.50),
('Resistencia 10kΩ 1/4W',            'RES-10K',      'componente',       'pieza', 200,  50,   0.50),
('Cable Dupont Hembra 20cm (pack 10)','CABLE-DPF20',  'cable',            'pack',   80,  20,  15.00),
('Soldadura de estaño 60/40 1m',      'SOLD-6040',    'insumo',           'metro', 150,  30,   5.00),
('Caja de empaque con espuma',         'CAJA-EMP-01',  'empaque',          'pieza',  70,  20,  12.00);

-- ========================
-- BOM — Lista de Materiales del Nodo Sensor ElectroTrack
-- ========================
INSERT INTO bom (producto_nombre, componente_id, cantidad_requerida) VALUES
('Nodo Sensor ElectroTrack', 1, 1),   -- 1× ESP32-S3
('Nodo Sensor ElectroTrack', 2, 1),   -- 1× SCT-013
('Nodo Sensor ElectroTrack', 3, 1),   -- 1× Carcasa 3D
('Nodo Sensor ElectroTrack', 4, 2),   -- 2× Jack 3.5mm
('Nodo Sensor ElectroTrack', 5, 3),   -- 3× Resistencia 10kΩ
('Nodo Sensor ElectroTrack', 6, 1),   -- 1× Pack cable Dupont
('Nodo Sensor ElectroTrack', 7, 2),   -- 2× metros soldadura
('Nodo Sensor ElectroTrack', 8, 1);   -- 1× Caja empaque

-- ========================
-- CLIENTES
-- ========================
INSERT INTO clientes (nombre, tipo, rfc, email, telefono, direccion, dias_credito, limite_credito) VALUES
('María García López',         'residencial', 'GALM880512AB1', 'maria.garcia@gmail.com',    '669-111-2233', 'Col. Centro, Mazatlán',          0,     0.00),
('Roberto Hernández Silva',    'residencial', 'HESR920301CD2', 'roberto.hs@hotmail.com',    '669-222-3344', 'Fracc. El Toreo, Mazatlán',      0,     0.00),
('Elena Ramírez Díaz',         'residencial', 'RADE850715EF3', 'elena.rd@gmail.com',        '669-333-4455', 'Col. Lomas del Mar, Mazatlán',   0,     0.00),
('José Luis Moreno Castro',    'residencial', 'MOCJ900428GH4', 'jlmoreno@yahoo.com',        '669-444-5566', 'Col. Palos Prietos, Mazatlán',   0,     0.00),
('Patricia Sánchez Ruiz',      'residencial', 'SARP780920IJ5', 'paty.sr@gmail.com',         '669-555-6677', 'Fracc. Real del Valle, Mazatlán',0,     0.00),
('Fernando Torres Blanco',     'residencial', 'TOBF950613KL6', 'fer.torres@outlook.com',    '669-666-7788', 'Col. Tellería, Mazatlán',        0,     0.00),
('Lucía Mendoza Ortiz',        'residencial', 'MEOL870204MN7', 'lucia.mo@gmail.com',        '669-777-8899', 'Fracc. El Cid, Mazatlán',        0,     0.00),
('Distribuidora Eléctrica del Pacífico S.A.',  'comercial', 'DEP200315OP8', 'compras@distelpac.mx', '669-888-9900', 'Zona Industrial, Mazatlán',  30, 50000.00),
('Instalaciones Técnicas del Noroeste S.C.',   'comercial', 'ITN190722QR9', 'admin@itnorte.mx',     '667-111-0011', 'Centro, Culiacán',           30, 35000.00),
('SmartHome Sinaloa S.A. de C.V.',             'comercial', 'SHS210530ST0', 'pedidos@smarthomesln.mx','669-222-0022','Fracc. Marina, Mazatlán',    30, 60000.00);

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
-- ÓRDENES DE COMPRA HISTÓRICAS (3 meses)
-- ========================

-- Orden 1: Compra internacional a Espressif (Marzo 2026)
INSERT INTO ordenes_compra (proveedor_id, fecha, estado, tipo_cambio, total_mxn, notas) VALUES
(1, '2026-03-15', 'recibida', 17.25, 0.00, 'Lote inicial ESP32-S3 para producción Q2');
INSERT INTO detalle_orden_compra (orden_id, componente_id, cantidad, precio_unitario, subtotal_mxn) VALUES
(1, 1, 30, 10.75, 5563.13);   -- 30× ESP32-S3 a $10.75 USD × TC 17.25
UPDATE ordenes_compra SET total_mxn = 5563.13 WHERE id = 1;

-- Orden 2: Compra internacional a YHDC (Marzo 2026)
INSERT INTO ordenes_compra (proveedor_id, fecha, estado, tipo_cambio, total_mxn, notas) VALUES
(2, '2026-03-18', 'recibida', 17.25, 0.00, 'Lote inicial sensores SCT-013');
INSERT INTO detalle_orden_compra (orden_id, componente_id, cantidad, precio_unitario, subtotal_mxn) VALUES
(2, 2, 25, 7.25, 3128.13);    -- 25× SCT-013 a $7.25 USD × TC 17.25
UPDATE ordenes_compra SET total_mxn = 3128.13 WHERE id = 2;

-- Orden 3: Compra local a 3D Print Mazatlán (Abril 2026)
INSERT INTO ordenes_compra (proveedor_id, fecha, estado, tipo_cambio, total_mxn, notas) VALUES
(4, '2026-04-05', 'recibida', 1.0000, 0.00, 'Carcasas y cajas de empaque');
INSERT INTO detalle_orden_compra (orden_id, componente_id, cantidad, precio_unitario, subtotal_mxn) VALUES
(3, 3, 40, 35.00, 1400.00),   -- 40× Carcasa 3D
(3, 8, 40, 12.00, 480.00);    -- 40× Cajas empaque
UPDATE ordenes_compra SET total_mxn = 1880.00 WHERE id = 3;

-- Orden 4: Compra local a Electrónica Sinaloa (Abril 2026)
INSERT INTO ordenes_compra (proveedor_id, fecha, estado, tipo_cambio, total_mxn, notas) VALUES
(5, '2026-04-10', 'recibida', 1.0000, 0.00, 'Conectores, resistencias, cables y soldadura');
INSERT INTO detalle_orden_compra (orden_id, componente_id, cantidad, precio_unitario, subtotal_mxn) VALUES
(4, 4, 80, 8.50, 680.00),     -- 80× Jack 3.5mm
(4, 5, 150, 0.50, 75.00),     -- 150× Resistencias
(4, 6, 50, 15.00, 750.00),    -- 50× Pack cables
(4, 7, 100, 5.00, 500.00);    -- 100× metros soldadura
UPDATE ordenes_compra SET total_mxn = 2005.00 WHERE id = 4;

-- Orden 5: Reorden ESP32 (Mayo 2026, TC subió)
INSERT INTO ordenes_compra (proveedor_id, fecha, estado, tipo_cambio, total_mxn, notas) VALUES
(1, '2026-05-20', 'recibida', 17.80, 0.00, 'Reorden ESP32-S3 — TC elevado');
INSERT INTO detalle_orden_compra (orden_id, componente_id, cantidad, precio_unitario, subtotal_mxn) VALUES
(5, 1, 20, 10.75, 3827.00);   -- 20× ESP32-S3 a $10.75 USD × TC 17.80
UPDATE ordenes_compra SET total_mxn = 3827.00 WHERE id = 5;

-- Orden 6: Pendiente de pago (Junio 2026)
INSERT INTO ordenes_compra (proveedor_id, fecha, estado, tipo_cambio, total_mxn, notas) VALUES
(3, '2026-06-10', 'confirmada', 17.50, 0.00, 'Componentes varios DigiKey — pendiente de recepción');
INSERT INTO detalle_orden_compra (orden_id, componente_id, cantidad, precio_unitario, subtotal_mxn) VALUES
(6, 2, 20, 7.50, 2625.00);    -- 20× SCT-013 a $7.50 USD × TC 17.50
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
-- PRODUCTOS TERMINADOS (15 nodos ensamblados con MAC únicas)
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

-- Movimientos de producción (componentes descontados)
INSERT INTO movimientos_inventario (tipo, componente_id, cantidad, referencia, fecha) VALUES
('salida_produccion', 1, 15, 'PROD-LOTE-1', '2026-04-20'),  -- 15× ESP32
('salida_produccion', 2, 15, 'PROD-LOTE-1', '2026-04-20'),  -- 15× SCT-013
('salida_produccion', 3, 15, 'PROD-LOTE-1', '2026-04-20'),  -- 15× Carcasa
('salida_produccion', 4, 30, 'PROD-LOTE-1', '2026-04-20'),  -- 30× Jack (2 por nodo)
('salida_produccion', 5, 45, 'PROD-LOTE-1', '2026-04-20'),  -- 45× Resistencias (3 por nodo)
('salida_produccion', 6, 15, 'PROD-LOTE-1', '2026-04-20'),  -- 15× Cable pack
('salida_produccion', 7, 30, 'PROD-LOTE-1', '2026-04-20'),  -- 30× metros soldadura
('salida_produccion', 8, 15, 'PROD-LOTE-1', '2026-04-20');  -- 15× Cajas empaque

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

-- Desecho (2 componentes dañados)
INSERT INTO movimientos_inventario (tipo, componente_id, cantidad, referencia, fecha, notas) VALUES
('desecho', 5, 5, 'AJUSTE-001', '2026-04-22', 'Resistencias dañadas por sobrecalentamiento en soldadura'),
('desecho', 4, 2, 'AJUSTE-002', '2026-05-10', 'Conectores defectuosos de fábrica');

-- ========================
-- PEDIDOS DE VENTA (12 pedidos — 8 residenciales contado, 4 comerciales crédito)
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
(1, '2026-06-15', 'borrador',  'contado',     899.00),  -- Recompra María (borrador)
(8, '2026-06-18', 'confirmado','credito_30',  899.00);  -- Distribuidor: recompra

-- Detalle de pedidos
INSERT INTO detalle_pedido_venta (pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES
(1, 1, 1, 899.00, 899.00),
(2, 2, 1, 899.00, 899.00),
(3, 3, 1, 899.00, 899.00),
(4, 4, 1, 899.00, 899.00),
(5, 5, 1, 899.00, 899.00),
(6, 6, 1, 899.00, 899.00),
(6, 7, 1, 899.00, 899.00),  -- Distribuidor compró 2
(7, 8, 1, 899.00, 899.00),
(8, 9, 1, 899.00, 899.00),
(9, 10, 1, 899.00, 899.00);

-- ========================
-- FACTURAS (de pedidos facturados)
-- ========================
INSERT INTO facturas (pedido_id, fecha_emision, fecha_vencimiento, estado, total_mxn) VALUES
(1, '2026-05-01', '2026-05-01', 'pagada',    899.00),   -- Contado → pagada inmediato
(2, '2026-05-03', '2026-05-03', 'pagada',    899.00),
(3, '2026-05-05', '2026-05-05', 'pagada',    899.00),
(4, '2026-05-10', '2026-05-10', 'pagada',    899.00),
(5, '2026-05-15', '2026-05-15', 'pagada',    899.00),
(6, '2026-05-18', '2026-06-17', 'pendiente',1798.00),   -- Crédito 30 días → pendiente
(7, '2026-05-25', '2026-05-25', 'pagada',    899.00),
(8, '2026-06-01', '2026-07-01', 'pendiente',  899.00),  -- Crédito 30 días
(9, '2026-06-05', '2026-06-05', 'pagada',    899.00);

-- ========================
-- CUENTAS POR COBRAR (solo ventas a crédito)
-- ========================
INSERT INTO cuentas_por_cobrar (factura_id, cliente_id, monto, fecha_emision, fecha_vencimiento, estado) VALUES
(6, 8,  1798.00, '2026-05-18', '2026-06-17', 'vencida'),    -- Distribuidor: venció el 17 junio
(7, 9,   899.00, '2026-06-01', '2026-07-01', 'pendiente');  -- ITN: aún en plazo

-- ========================
-- CUENTAS POR PAGAR (proveedores)
-- ========================
INSERT INTO cuentas_por_pagar (orden_compra_id, proveedor_id, monto, fecha_emision, fecha_vencimiento, estado) VALUES
(1, 1, 5563.13, '2026-03-15', '2026-04-14', 'pagada'),
(2, 2, 3128.13, '2026-03-18', '2026-04-17', 'pagada'),
(3, 4, 1880.00, '2026-04-05', '2026-05-05', 'pagada'),
(4, 5, 2005.00, '2026-04-10', '2026-05-10', 'pagada'),
(5, 1, 3827.00, '2026-05-20', '2026-06-19', 'vencida'),   -- Venció ayer
(6, 3, 2625.00, '2026-06-10', '2026-07-10', 'pendiente'); -- DigiKey pendiente

-- ========================
-- ASIENTOS CONTABLES (generados por las operaciones)
-- ========================

-- Asiento 1: Compra PO-1 recibida
INSERT INTO asientos_contables (fecha, descripcion, referencia_origen) VALUES
('2026-03-20', 'Recepción de 30× ESP32-S3 de Espressif Systems', 'PO-1');
INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES
(1, 3, 5563.13, 0.00),    -- Debe: Inventario Materia Prima
(1, 5, 0.00, 5563.13);    -- Haber: Cuentas por Pagar

-- Asiento 2: Compra PO-2 recibida
INSERT INTO asientos_contables (fecha, descripcion, referencia_origen) VALUES
('2026-03-25', 'Recepción de 25× SCT-013 de YHDC', 'PO-2');
INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES
(2, 3, 3128.13, 0.00),
(2, 5, 0.00, 3128.13);

-- Asiento 3: Venta contado a María García (Factura 1)
INSERT INTO asientos_contables (fecha, descripcion, referencia_origen) VALUES
('2026-05-01', 'Venta de contado — 1× Nodo Sensor a María García', 'FACTURA-1');
INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES
(3, 1,  899.00, 0.00),    -- Debe: Caja y Bancos
(3, 6,  0.00,   899.00),  -- Haber: Ingresos por Venta
(3, 7,  404.00, 0.00),    -- Debe: Costo de Ventas
(3, 4,  0.00,   404.00);  -- Haber: Inventario Prod. Terminado

-- Asiento 4: Venta a crédito a Distribuidora (Factura 6)
INSERT INTO asientos_contables (fecha, descripcion, referencia_origen) VALUES
('2026-05-18', 'Venta a crédito 30d — 2× Nodo Sensor a Dist. Eléctrica del Pacífico', 'FACTURA-6');
INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES
(4, 2,  1798.00, 0.00),   -- Debe: Cuentas por Cobrar
(4, 6,  0.00,   1798.00), -- Haber: Ingresos por Venta
(4, 7,  808.00,  0.00),   -- Debe: Costo de Ventas (2 nodos)
(4, 4,  0.00,    808.00); -- Haber: Inventario Prod. Terminado

-- Asiento 5: Pago a proveedor Espressif (PO-1)
INSERT INTO asientos_contables (fecha, descripcion, referencia_origen) VALUES
('2026-04-14', 'Pago a Espressif Systems — PO-1', 'PAGO-PO-1');
INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES
(5, 5, 5563.13, 0.00),    -- Debe: Cuentas por Pagar (se liquida)
(5, 1, 0.00, 5563.13);    -- Haber: Caja y Bancos

-- ========================
-- ALERTAS DE REORDEN (ninguna activa ahora — stock está bien)
-- ========================
INSERT INTO alertas_reorden (componente_id, stock_actual, stock_minimo, estado, created_at) VALUES
(1, 8, 10, 'resuelta', '2026-05-15 10:00:00'),  -- Alerta que se resolvió con PO-5
(2, 9, 10, 'resuelta', '2026-05-15 10:05:00');   -- Resuelta con recepción pendiente
