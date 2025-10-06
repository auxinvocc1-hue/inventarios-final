# 📊 Configuración de Google Sheets para Dashboard de Inventarios

## 🎯 Objetivo
Conectar tu dashboard a tu Google Sheet específico con ID: `1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I` para visualizar y modificar datos de inventarios en tiempo real.

## 📋 Pasos para Configurar

### 1. 🔧 Configurar el Google Sheet

#### A. Hacer el Sheet Accesible
1. Abre tu Google Sheet: https://docs.google.com/spreadsheets/d/1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I
2. Haz clic en **"Compartir"** (botón azul en la esquina superior derecha)
3. Cambia los permisos a:
   - **"Cualquier persona con el enlace puede ver"** (para lectura)
   - **"Cualquier persona con el enlace puede editar"** (para escritura)

#### B. Estructura de Datos Recomendada
Tu Google Sheet debe tener estas columnas en la primera fila:
```
NUMERO | ALMACEN | AREA | LOTE | EAN | DESCRIPCION | CANTIDAD | USUARIO | FECHAHORA
```

### 2. 🔑 Configuración de Autenticación (Opcional)

#### Opción A: Google Apps Script Proxy (Recomendado - Más Fácil)
1. Ve a https://script.google.com
2. Crea un nuevo proyecto
3. Copia y pega el código del archivo `google_apps_script_proxy.js`
4. Configura el ID del Google Sheet en el script
5. Despliega como aplicación web
6. Copia el ID del script y úsalo en la configuración

#### Opción B: API Key de Google (Para Solo Lectura)
1. Ve a https://console.developers.google.com
2. Crea un nuevo proyecto o selecciona uno existente
3. Habilita la API de Google Sheets
4. Crea una API Key
5. Configura la API Key en las variables de entorno

#### Opción C: Service Account (Para Lectura y Escritura)
1. Ve a https://console.developers.google.com
2. Crea un Service Account
3. Descarga el archivo JSON de credenciales
4. Configura las credenciales en las variables de entorno

### 3. ⚙️ Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto con:

```env
# ID de tu Google Sheet específico
VITE_GOOGLE_SHEET_ID=1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I

# Para API Key (solo lectura)
VITE_GOOGLE_API_KEY=tu-api-key-aqui

# Para Service Account (lectura y escritura)
VITE_GOOGLE_PROJECT_ID=tu-project-id
VITE_GOOGLE_PRIVATE_KEY_ID=tu-private-key-id
VITE_GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\ntu-private-key\n-----END PRIVATE KEY-----\n"
VITE_GOOGLE_CLIENT_EMAIL=tu-service-account@tu-project.iam.gserviceaccount.com
VITE_GOOGLE_CLIENT_ID=tu-client-id
```

### 4. 🚀 Ejecutar la Aplicación

```bash
# Instalar dependencias
npm install

# Ejecutar en modo desarrollo
npm run dev

# Construir para producción
npm run build
```

## 📊 Funcionalidades Disponibles

### ✅ Lectura de Datos
- **Sincronización automática** cada 30 segundos
- **Múltiples estrategias** de conexión (Proxy, API Key, Service Account)
- **Fallback a datos mock** si no hay conexión
- **Filtros avanzados** por usuario, almacén, área, lote, fecha

### ✅ Escritura de Datos
- **Corrección de conteos** directamente en el Google Sheet
- **Agregar nuevos conteos** desde la interfaz
- **Historial de correcciones** con usuario y timestamp

### ✅ Visualización en Tiempo Real
- **KPIs principales** en sidebar
- **Tabla de conteos** con filtros
- **Exportación a CSV**
- **Búsqueda en tiempo real**

## 🔧 Solución de Problemas

### ❌ Error: "No se pudo conectar con el Google Sheet"
**Soluciones:**
1. Verifica que el Google Sheet sea público o tengas permisos
2. Confirma que el ID del Google Sheet sea correcto
3. Revisa la configuración de autenticación

### ❌ Error: "API Key no configurada"
**Soluciones:**
1. Configura una API Key en Google Cloud Console
2. Habilita la API de Google Sheets
3. Agrega la API Key al archivo `.env`

### ❌ Error: "Service Account no tiene permisos"
**Soluciones:**
1. Comparte el Google Sheet con el email del Service Account
2. Dale permisos de "Editor" al Service Account
3. Verifica las credenciales en el archivo `.env`

## 📱 Uso de la Aplicación

### 🔄 Actualización Automática
- Los datos se actualizan automáticamente cada 30 segundos
- Usa el botón "🔄 Actualizar Datos" para actualización manual
- Usa "📡 Probar Conexión" para verificar la conectividad

### ✏️ Modificar Conteos
1. Haz clic en "✏️ Corregir" en cualquier fila
2. Ingresa la nueva cantidad
3. Ingresa tu usuario
4. La corrección se guarda en el Google Sheet

### ➕ Agregar Conteos
1. Haz clic en "➕ Agregar Conteo"
2. Completa los campos requeridos
3. El conteo se agrega al Google Sheet

### 📄 Exportar Datos
1. Aplica filtros si es necesario
2. Haz clic en "📄 Exportar CSV"
3. Se descarga un archivo CSV con los datos filtrados

## 🎉 ¡Listo!

Tu dashboard ahora está conectado a tu Google Sheet específico y puede:
- ✅ Leer datos en tiempo real
- ✅ Modificar conteos directamente
- ✅ Agregar nuevos registros
- ✅ Exportar datos filtrados
- ✅ Actualizarse automáticamente

**ID del Google Sheet:** `1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I`