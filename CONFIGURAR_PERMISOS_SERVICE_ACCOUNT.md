# 🔐 Configurar Permisos del Service Account

## ⚠️ **PASO CRÍTICO ANTES DE PROBAR CORRECCIONES**

Para que las correcciones funcionen, el Service Account debe tener permisos de **Editor** en tu hoja de cálculo.

### 📋 **Pasos para configurar permisos:**

1. **Abre tu hoja de cálculo de Google Sheets:**
   - ID: `1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I`

2. **Haz clic en "Compartir" (botón azul en la esquina superior derecha)**

3. **Agrega el email del Service Account:**
   ```
   inventarios-service@atlantean-theme-443114-n6.iam.gserviceaccount.com
   ```

4. **Selecciona el permiso "Editor"**

5. **Haz clic en "Enviar"**

### ✅ **Verificación:**
- El Service Account debe aparecer en la lista de colaboradores
- Debe tener el rol "Editor" (no "Lector")

### 🚨 **Importante:**
- Sin estos permisos, las correcciones fallarán
- El Service Account necesita acceso de escritura para modificar la hoja

### 🔍 **Si ya configuraste los permisos:**
- Puedes proceder a probar las correcciones
- El sistema usará Service Account como método principal
- Si falla, intentará con API Key como respaldo


