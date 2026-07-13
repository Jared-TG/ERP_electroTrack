# ElectroTrack ERP - TI Line Software

ElectroTrack ERP es un sistema integral de Planificación de Recursos Empresariales (ERP) desarrollado por **TI Line Software**, diseñado específicamente para la gestión de la producción, inventario, compras, ventas y contabilidad de dispositivos de hardware (con enfoque en el producto *Nodo Sensor ElectroTrack*).

El sistema está construido con una arquitectura moderna que separa el frontend (React/Vite), el backend (Node.js/Express) y la base de datos (MySQL 8.0), todo orquestado mediante Docker Compose para facilitar su despliegue y desarrollo.

---

## 🏗 Arquitectura del Proyecto

El proyecto está dividido en tres contenedores principales definidos en el archivo `docker-compose.yml`:

1.  **Frontend (`erp-tiline-frontend`)**
    *   **Tecnologías:** React 19, Vite, React Router DOM, Recharts.
    *   **Puerto:** `5173`
    *   **Descripción:** Interfaz de usuario dinámica y responsiva (SPA). Contiene módulos para visualizar dashboards interactivos (usando Recharts) y gestionar todas las entidades del negocio (clientes, proveedores, inventario, producción, contabilidad, compras y ventas).

2.  **Backend (`erp-tiline-api`)**
    *   **Tecnologías:** Node.js, Express, `mysql2`, `express-session`, `cookie-parser`, Integración Odoo (XML-RPC).
    *   **Puerto:** `4000`
    *   **Descripción:** API RESTful que maneja la lógica de negocio, autenticación basada en sesiones, el acceso a la base de datos y la **sincronización automática con Odoo ERP** (creación de proveedores y componentes). Expone rutas organizadas por dominios (`/auth`, `/proveedores`, `/compras`, `/ventas`, etc.).

3.  **Base de Datos (`erp-tiline-db`)**
    *   **Tecnologías:** MySQL 8.0.
    *   **Puerto:** `3307` (mapeado al `3306` interno).
    *   **Descripción:** Base de datos relacional normalizada en 3FN (Tercera Forma Normal) con 18 tablas interconectadas que garantizan la integridad referencial.

---

## 📦 Módulos Principales (Funcionalidad)

El ERP cubre todo el ciclo de vida de producción y ventas a través de los siguientes módulos integrados:

### 1. Seguridad y Catálogos
Manejo de usuarios, roles (para control de acceso) y departamentos de la empresa.

### 2. Compras y Proveedores
*   **Gestión de Proveedores:** Registro de proveedores locales e internacionales, manejo de monedas (MXN/USD). Incluye **sincronización automática con Odoo ERP** para mantener los catálogos de *partners* actualizados.
*   **Órdenes de Compra:** Creación y seguimiento de órdenes de compra (borrador, confirmada, recibida, cancelada). Relación detallada de componentes adquiridos y sus costos.

### 3. Inventario y Producción
*   **Componentes:** Catálogo de materias primas con control de stock actual, stock mínimo (alertas de reorden) y costo promedio. Los nuevos componentes **se sincronizan automáticamente con el catálogo de productos de Odoo ERP**.
*   **BOM (Bill of Materials):** Recetas de producción que definen cuántos componentes se necesitan para ensamblar un producto terminado.
*   **Productos Terminados:** Seguimiento de los productos finales (ej. *Nodo Sensor ElectroTrack*), incluyendo número de serie/MAC, costo de producción y precio de venta.
*   **Movimientos de Inventario:** Trazabilidad completa de entradas por compras, salidas a producción, entradas de productos terminados, ventas, ajustes y mermas.

### 4. Ventas y Clientes
*   **Gestión de Clientes:** Perfiles residenciales o comerciales con asignación de límites y días de crédito.
*   **Pedidos de Venta:** Ciclo de ventas desde la cotización (borrador) hasta la facturación.
*   **Facturación:** Generación y control de facturas asociadas a pedidos de venta.

### 5. Contabilidad
*   **Catálogo de Cuentas:** Cuentas contables organizadas por tipo (activo, pasivo, ingreso, gasto, capital).
*   **Asientos y Movimientos Contables:** Registro de doble partida (debe/haber) para todos los eventos económicos del sistema.
*   **Cuentas por Cobrar (CxC) y por Pagar (CxP):** Seguimiento de deudas de clientes (derivadas de facturas) y obligaciones con proveedores (derivadas de órdenes de compra).

### 6. Dashboards y Reportes
Análisis visual de los datos a través del frontend mediante un **Dashboard Ejecutivo y Analítico** dinámico (usando `recharts`). Incluye endpoints de integración dedicados para la extracción de datos analíticos estructurados hacia **Power BI**, además de exportaciones a CSV.

---

## ⚖️ Reglas Operativas del Negocio

El sistema está diseñado para cumplir estrictamente con las siguientes políticas operativas:

1. **Política de Reorden de Inventario:**
   * **Implementación:** La tabla `componentes` tiene un campo `stock_minimo` que por defecto es 10. Existe una tabla `alertas_reorden` que registra cuándo un componente (como el ESP32-S3 o el SCT-013) cae por debajo de este umbral. Un *trigger* en la base de datos o una tarea programada en el backend evalúa si `stock_actual < stock_minimo` en cada movimiento de salida y automáticamente genera una entrada en `alertas_reorden` con estado `activa`, notificando al departamento de compras.

2. **Método de Costeo Obligatorio (Costo Promedio Ponderado):**
   * **Implementación:** La tabla `componentes` almacena el `costo_promedio`. Al registrar una entrada en `detalle_orden_compra`, el sistema toma el `precio_unitario` y lo multiplica por el `tipo_cambio` (de USD a MXN) ubicado en la tabla `ordenes_compra` para calcular el `subtotal_mxn`. Luego, el backend recalcula el `costo_promedio` del componente usando la fórmula: `((Stock Anterior * Costo Promedio Anterior) + (Nueva Cantidad * Nuevo Costo en MXN)) / (Stock Anterior + Nueva Cantidad)`. Este costo promedio es el que usa la lista de materiales (`bom`) para calcular el costo de producción final.

3. **Trazabilidad y Vinculación Única:**
   * **Implementación:** La tabla `productos_terminados` cuenta con la columna `numero_serie` (destinada a la dirección MAC) con restricción `UNIQUE`. El backend, en las rutas de ventas, implementa una validación estricta que bloquea el cambio de `estado` a `vendido` si al hacer un `SELECT numero_serie FROM productos_terminados` el valor resulta nulo o vacío. Esto garantiza que ningún equipo sale del almacén sin estar registrado en el ecosistema.

4. **Políticas de Crédito y Cobranza:**
   * **Implementación:** La tabla `clientes` clasifica por `tipo` (`residencial` o `comercial`) y define `dias_credito` y `limite_credito`. En el backend, al crear registros en `pedidos_venta`, la lógica valida:
     * Si el cliente es `residencial`, el campo `forma_pago` forzosamente es `contado` y se valida el cobro inmediato.
     * Si es `comercial`, se permite `credito_30` (30 días), pero validando que la suma de cuentas por cobrar activas más el nuevo pedido no exceda su `limite_credito` previamente autorizado por finanzas.

5. **Seguridad y Privilegios de Datos:**
   * **Implementación:** Todo está respaldado por la tabla `roles` y `usuarios_erp`. En el backend (`backend/src/middleware/auth.js` o similar), existe protección de rutas basada en roles. Cualquier petición `PUT`, `POST` o `DELETE` dirigida a costos, precios de venta (`productos_terminados`) o la sección contable, es interceptada. Si el `rol_id` de la sesión activa no pertenece al "Administrador del ERP", la solicitud se rechaza con un error `403 Forbidden`, bloqueando el acceso de escritura al personal técnico o de QA.

---

## 🚀 Guía de Instalación y Ejecución

El proyecto utiliza Docker Compose, por lo que la configuración inicial es muy sencilla.

### Requisitos Previos
*   Docker y Docker Compose instalados.
*   Node.js (si deseas ejecutar los servicios localmente sin Docker).

### Ejecución con Docker Compose (Recomendado)

1.  Abre una terminal en la raíz del proyecto (`c:\ERP-Electrotrack`).
2.  Construye y levanta los contenedores en segundo plano:
    ```bash
    docker compose up -d
    ```
    *Nota: El backend requiere conexión a una instancia de Odoo (configurada en el `docker-compose.yml` mediante las variables `ODOO_URL`, `ODOO_DB`, etc.). En la primera ejecución, la base de datos ejecutará automáticamente los scripts `schema.sql`, `views.sql`, y `seed.sql` ubicados en `backend/src/db/`.*

3.  Verifica que los servicios estén corriendo:
    ```bash
    docker compose ps
    ```

### Accesos
*   **Frontend (Aplicación Web):** [http://localhost:5173](http://localhost:5173)
*   **Backend (API Base URL):** [http://localhost:4000](http://localhost:4000)
*   **Conexión a Base de Datos (Externa):** `localhost:3307` (Usuario: `erp_admin`, Contraseña: `erp_password_2026`)

---

## 📂 Estructura de Directorios

```text
ERP-Electrotrack/
├── backend/                  # Servidor API (Node.js/Express)
│   ├── src/
│   │   ├── db/               # Configuración de BD, schemas y seeds SQL
│   │   ├── middleware/       # Middlewares (ej. autenticación)
│   │   ├── routes/           # Rutas (auth, clientes, ventas, etc.)
│   │   ├── powerbi_exports/  # Lógica de exportación de datos
│   │   ├── index.js          # Punto de entrada de la API
│   │   └── export_csv.js     # Utilidades para exportación
│   ├── Dockerfile
│   └── package.json
├── frontend/                 # Aplicación Web (React/Vite)
│   ├── public/               # Assets estáticos
│   ├── src/
│   │   ├── api/              # Llamadas axios/fetch al backend
│   │   ├── components/       # Componentes React reutilizables (UI)
│   │   ├── context/          # Estados globales (ej. AuthContext)
│   │   ├── pages/            # Vistas principales (Dashboard, Clientes, etc.)
│   │   ├── App.jsx           # Enrutador principal
│   │   ├── main.jsx          # Punto de entrada de React
│   │   └── index.css         # Estilos globales y utilidades
│   ├── Dockerfile
│   ├── vite.config.js
│   └── package.json
├── erp_tiline_completo.sql   # Respaldo completo de la base de datos
└── docker-compose.yml        # Orquestación de contenedores
```

## 🛠️ Tecnologías Empleadas

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend** | React 19, Vite, React Router DOM, Recharts |
| **Backend** | Node.js, Express, MySQL2, Express-Session |
| **Base de Datos** | MySQL 8.0 |
| **Infraestructura**| Docker, Docker Compose |
