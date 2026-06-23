-- ============================================================
-- ElectroTrack ERP — Vistas SQL para Power BI
-- 6 vistas que precomputan los KPIs estratégicos
-- ============================================================

-- --------------------------------------------------------
-- VISTA 1: Rotación de Inventario (Días)
-- Fórmula: (Inventario Promedio / Costo de Ventas) × 365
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
-- Fórmula: (Unidades dañadas / Total usadas) × 100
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
-- Fórmula: [(Ingresos - Costo Ventas) / Ingresos] × 100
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
-- VISTA 5: Índice de Cuentas por Cobrar
-- Fórmula: (Facturas vencidas / Total a crédito) × 100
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
-- VISTA 6: Tasa de Vinculación de Hardware
-- Fórmula: (Dispositivos con MAC en BD / Nodos vendidos) × 100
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
