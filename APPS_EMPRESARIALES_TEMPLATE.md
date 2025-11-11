# 🏢 PLANTILLA: APLICACIONES EMPRESARIALES INTERNAS

**Tipo:** Configuración predefinida para apps de uso interno empresarial  
**Público:** Empresas que necesitan sistemas de gestión internos  
**Diferenciador:** Apps profesionales, listas para producción

---

## 🎯 CARACTERÍSTICAS DE APPS EMPRESARIALES

### VS CRUD Básico:
| Aspecto | CRUD Básico | App Empresarial |
|---------|-------------|-----------------|
| **UI** | Simple | Material Design profesional |
| **DB** | H2 (memoria) | PostgreSQL (producción) |
| **Seguridad** | Opcional | JWT + Roles |
| **Logging** | Consola | Archivo + Consola + Rotación |
| **Monitoreo** | No | Actuator + Prometheus |
| **Cache** | No | Redis/Simple Cache |
| **Validaciones** | Básicas | Exhaustivas + Auditoría |
| **Documentación** | Básica | Swagger + Postman completo |
| **Docker** | Simple | Multi-stage + Health checks |
| **Escalabilidad** | No | Connection pool + Optimizaciones |

---

## 📋 TIPOS DE APPS EMPRESARIALES SOPORTADAS

### 1. 🏢 Sistema ERP (Enterprise Resource Planning)

**Módulos comunes:**
- Gestión de recursos humanos
- Control de inventario
- Contabilidad y finanzas
- Ventas y CRM
- Compras y proveedores
- Producción y manufactura

**Entidades típicas:**
```
Empleado, Departamento, Puesto
Producto, Inventario, Almacén
Cliente, Proveedor, Contacto
Venta, Factura, Pago
OrdenCompra, Recepción
```

**Configuración:**
- DB: PostgreSQL
- Security: JWT + Roles (Admin, Gerente, Empleado)
- Cache: Habilitado
- Auditoría: createdAt, updatedAt, deletedBy

---

### 2. 📦 Sistema de Inventario y Almacén

**Funcionalidades:**
- Control de stock en tiempo real
- Movimientos de entrada/salida
- Alertas de stock mínimo
- Seguimiento de lotes
- Reportes de rotación
- Transferencias entre almacenes

**Entidades típicas:**
```
Producto, Categoría
Almacén, Ubicación
Movimiento, Entrada, Salida
Proveedor, OrdenCompra
Lote, Serial
```

**Configuración especial:**
- Validaciones de stock (no negativo)
- Transacciones ACID críticas
- Logs de auditoría exhaustivos

---

### 3. 👥 Sistema CRM (Customer Relationship Management)

**Funcionalidades:**
- Gestión de clientes y contactos
- Pipeline de ventas
- Seguimiento de interacciones
- Cotizaciones y propuestas
- Reportes de conversión
- Email marketing

**Entidades típicas:**
```
Cliente, Contacto, Empresa
Oportunidad, Lead, Cotización
Interacción, Seguimiento
Venta, Factura
Campaña, Email
```

**Configuración especial:**
- Relaciones complejas (muchos a muchos)
- Soft deletes habilitado
- Full-text search

---

### 4. 👔 Sistema de Recursos Humanos

**Funcionalidades:**
- Control de asistencia
- Gestión de nómina
- Vacaciones y permisos
- Evaluaciones de desempeño
- Contratación y onboarding
- Capacitaciones

**Entidades típicas:**
```
Empleado, Departamento, Puesto
Asistencia, Horario, Turno
Nómina, Bono, Deducción
Vacación, Permiso
Evaluación, Objetivo
Capacitación, Certificación
```

**Configuración especial:**
- Cálculos complejos (nómina)
- Triggers para reglas de negocio
- Reportes PDF

---

### 5. 💰 Sistema Financiero y Contable

**Funcionalidades:**
- Libro mayor
- Balance y estados financieros
- Cuentas por cobrar/pagar
- Conciliación bancaria
- Presupuestos
- Centro de costos

**Entidades típicas:**
```
CuentaContable, Asiento, Transacción
Cliente, Proveedor
CuentaPorCobrar, CuentaPorPagar
Banco, MovimientoBancario
Presupuesto, CentroCosto
```

**Configuración especial:**
- Precisión decimal (BigDecimal)
- Auditoría completa
- Reportes financieros
- Cierre de periodos

---

### 6. 🏭 Sistema de Producción

**Funcionalidades:**
- Órdenes de producción
- Lista de materiales (BOM)
- Control de calidad
- Mantenimiento de equipos
- Planificación de producción

**Entidades típicas:**
```
OrdenProducción, Etapa
Producto, MateriaPrima, BOM
Maquinaria, Mantenimiento
ControlCalidad, Defecto
Operario, Turno
```

---

### 7. 🚚 Sistema de Logística

**Funcionalidades:**
- Gestión de transportes
- Rutas y entregas
- Tracking de envíos
- Gestión de flotas
- Costos de envío

**Entidades típicas:**
```
Envío, Ruta, Entrega
Vehículo, Conductor
Paquete, Tracking
Cliente, Dirección
CostoTransporte
```

---

## ⚙️ CONFIGURACIÓN TÉCNICA EMPRESARIAL

### application.properties optimizado:

```properties
# ============================================================================
# APLICACIÓN EMPRESARIAL - ${projectName}
# ============================================================================

# PostgreSQL (PRODUCCIÓN)
spring.datasource.url=jdbc:postgresql://${DB_HOST:localhost}:${DB_PORT:5432}/${DB_NAME}
spring.datasource.username=${DB_USER:postgres}
spring.datasource.password=${DB_PASSWORD}

# Connection Pool Empresarial (HikariCP)
spring.datasource.hikari.maximum-pool-size=20
spring.datasource.hikari.minimum-idle=10
spring.datasource.hikari.connection-timeout=30000
spring.datasource.hikari.idle-timeout=600000
spring.datasource.hikari.max-lifetime=1800000
spring.datasource.hikari.leak-detection-threshold=60000

# JPA/Hibernate
spring.jpa.hibernate.ddl-auto=update
spring.jpa.properties.hibernate.jdbc.time_zone=America/La_Paz
spring.jpa.properties.hibernate.jdbc.batch_size=50
spring.jpa.properties.hibernate.order_inserts=true
spring.jpa.open-in-view=false

# Logging Empresarial
logging.level.root=INFO
logging.level.${packageName}=DEBUG
logging.file.name=logs/${projectName}.log
logging.file.max-size=100MB
logging.file.max-history=90
logging.pattern.file=%d{yyyy-MM-dd HH:mm:ss} [%X{user}] [%thread] %-5level %logger{36} - %msg%n

# Actuator (Monitoreo)
management.endpoints.web.exposure.include=health,metrics,info,prometheus,loggers
management.endpoint.health.show-details=always
management.metrics.export.prometheus.enabled=true

# Seguridad
spring.security.user.name=${ADMIN_USER:admin}
spring.security.user.password=${ADMIN_PASSWORD:admin123}

# Auditoría
spring.jpa.properties.hibernate.envers.enabled=true
```

### .env recomendado:

```env
# Base de Datos PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=nombre_proyecto
DB_USER=postgres
DB_PASSWORD=tu_password_aqui

# Administración
ADMIN_USER=admin
ADMIN_PASSWORD=admin123

# API Keys (si aplica)
GEMINI_API_KEY=tu_api_key
```

---

## 🎨 UI EMPRESARIAL (Flutter)

### Tema Material Design Profesional:

```dart
ThemeData(
  primarySwatch: Colors.blue,
  primaryColor: Color(0xFF1976D2),
  accentColor: Color(0xFF448AFF),
  
  // Tipografía profesional
  textTheme: TextTheme(
    headline1: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
    bodyText1: TextStyle(fontSize: 14, color: Colors.black87),
  ),
  
  // Botones elevados
  elevatedButtonTheme: ElevatedButtonThemeData(
    style: ElevatedButton.styleFrom(
      padding: EdgeInsets.symmetric(horizontal: 24, vertical: 12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(8),
      ),
    ),
  ),
  
  // Cards con sombra
  cardTheme: CardTheme(
    elevation: 2,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(12),
    ),
  ),
)
```

### Componentes empresariales:

- **DataTables** con paginación y filtros
- **Gráficos** (charts) para dashboards
- **Formularios** con validación exhaustiva
- **Sidebar** de navegación
- **Headers** con logo y perfil de usuario
- **Notificaciones** en tiempo real
- **Exportación** a Excel/PDF

---

## 📊 DIFERENCIAS CLAVE

### CRUD Básico:
```
Funcionalidad: Operaciones simples
UI: Material básico
DB: H2 en memoria
Deploy: Manual
Usuarios: Sin autenticación
```

### App Empresarial:
```
Funcionalidad: Reglas de negocio complejas
UI: Material profesional + Dashboards
DB: PostgreSQL con backup
Deploy: Docker + CI/CD ready
Usuarios: JWT + Roles + Auditoría
Monitoreo: Prometheus + Grafana ready
Cache: Redis/Simple para performance
Logs: Archivo con rotación 90 días
Validaciones: Exhaustivas en backend y frontend
```

---

## 🚀 GENERACIÓN AUTOMÁTICA

Al seleccionar tipo "Empresarial":

**Backend:**
- PostgreSQL configurado
- Connection pool empresarial
- Swagger profesional
- Actuator completo
- Logging avanzado
- Auditoría en entidades

**Frontend:**
- Tema corporativo
- Pantallas con DataTables
- Validaciones exhaustivas
- Manejo de errores robusto
- Loading states
- Confirmaciones de acciones

**Docker:**
- Multi-stage builds
- Health checks
- Volúmenes persistentes
- Redes configuradas
- Variables de entorno

---

## 💼 CASO DE USO: SISTEMA DE NÓMINA

**Diagrama UML:**
```
Empleado (nombre, apellido, puesto, salarioBase)
Asistencia (fecha, horaEntrada, horaSalida)
Horario (horaInicio, horaFin, diasLaborables)
Nómina (periodo, salarioNeto, totalBonos, totalDeducciones)
Bono (monto, motivo, fecha)
Deducción (monto, motivo, fecha)
SistemaControl (métodos de cálculo)
```

**Código generado:**
- 7 entidades JPA con relaciones
- 35 endpoints REST
- Cálculos automáticos (nómina)
- Validaciones de negocio
- Pantallas Flutter completas
- Docker listo para producción

---

**Esto es lo que diferencia una app empresarial de un CRUD básico: configuración de producción desde el día 1.** 🏢✨

