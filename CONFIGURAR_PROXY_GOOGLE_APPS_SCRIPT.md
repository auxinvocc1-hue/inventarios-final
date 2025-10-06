# 📋 Configuración del Proxy de Google Apps Script

## 🚨 **Problema Actual**
El sistema está mostrando el error: `❌ Proxy falló para escritura: Failed to fetch`

## ✅ **Solución: Configurar Google Apps Script Proxy**

### **Paso 1: Crear el Google Apps Script**

1. **Ir a Google Apps Script:**
   - Abrir: https://script.google.com/
   - Hacer clic en "Nuevo proyecto"

2. **Pegar el código del proxy:**
   ```javascript
   // Copiar todo el contenido del archivo google_apps_script_proxy.js
   ```

3. **Configurar el ID de la hoja:**
   - Cambiar `SPREADSHEET_ID` por: `1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I`

### **Paso 2: Desplegar el Script**

1. **Hacer clic en "Desplegar" → "Nueva implementación"**

2. **Configurar:**
   - Tipo: "Aplicación web"
   - Ejecutar como: "Yo"
   - Acceso: "Cualquier usuario"

3. **Autorizar permisos:**
   - Permitir acceso a Google Sheets
   - Permitir acceso a Google Drive

4. **Copiar la URL del despliegue:**
   - Formato: `https://script.google.com/macros/s/[SCRIPT_ID]/exec`

### **Paso 3: Actualizar la Configuración**

1. **Actualizar `src/config/spreadsheetConfig.js`:**
   ```javascript
   export const AUTH_CONFIG = {
     USE_PROXY: true,
     PROXY_SCRIPT_ID: 'TU_SCRIPT_ID_AQUI' // Reemplazar con el ID real
   };
   ```

### **Paso 4: Verificar Funcionamiento**

1. **Probar la conexión:**
   - Hacer clic en el botón verde de conexión
   - Verificar que muestre "🟢 En línea"

2. **Probar corrección:**
   - Intentar corregir un conteo
   - Verificar que se actualice en Google Sheets

## 🔧 **Alternativa: Solo Lectura (CSV Público)**

Si no necesitas escribir en Google Sheets:

1. **Hacer la hoja pública:**
   - Abrir la hoja de cálculo
   - Compartir → "Cualquier usuario con el enlace"
   - Permitir "Visor"

2. **El sistema funcionará automáticamente:**
   - Lectura de datos: ✅ Funcionando
   - Correcciones: ⚠️ Solo en memoria (no se guardan)

## 📞 **Soporte**

Si tienes problemas:
1. Verificar que la hoja sea pública para lectura
2. Verificar que el Google Apps Script esté desplegado correctamente
3. Revisar la consola del navegador para errores específicos


