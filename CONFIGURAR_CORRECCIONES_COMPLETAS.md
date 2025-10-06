# 📝 Configuración de Correcciones Completas

## 🎯 **Objetivo**
Configurar el sistema para que las correcciones:
1. **PASO 1:** Actualicen la fila específica en Google Sheets
2. **PASO 2:** Actualicen la tabla en el dashboard

## 🔧 **Configuración del Google Apps Script**

### **Paso 1: Crear el Script**

1. **Ir a Google Apps Script:**
   - Abrir: https://script.google.com/
   - Hacer clic en "Nuevo proyecto"

2. **Pegar el código:**
   - Copiar todo el contenido del archivo `google_apps_script_proxy_mejorado.js`
   - Pegar en el editor de Google Apps Script

3. **Configurar el ID de la hoja:**
   - Verificar que `SPREADSHEET_ID = '1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I'`
   - Verificar que `SHEET_NAME = 'Inventario'`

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
   - **¡IMPORTANTE!** Copiar el SCRIPT_ID de la URL

### **Paso 3: Actualizar la Configuración**

1. **Actualizar `src/config/spreadsheetConfig.js`:**
   ```javascript
   export const AUTH_CONFIG = {
     USE_PROXY: true,
     PROXY_SCRIPT_ID: 'TU_SCRIPT_ID_AQUI' // Reemplazar con el ID real
   };
   ```

## 🧪 **Probar la Configuración**

### **Paso 1: Probar Conexión**
1. Hacer clic en el botón verde de conexión
2. Verificar que muestre "🟢 En línea"

### **Paso 2: Probar Corrección**
1. Buscar una fila en la tabla
2. Hacer clic en "Corregir"
3. Cambiar la cantidad
4. Hacer clic en "Aplicar Corrección"

### **Resultado Esperado:**
```
📝 PASO 1: Escribiendo corrección en Google Sheets...
🔄 Intentando actualización con servicio específico...
📡 Enviando corrección al proxy: {...}
✅ Corrección actualizada vía proxy: {...}
✅ PASO 1 COMPLETADO: Corrección actualizada en Google Sheets
📍 Fila actualizada: 15
📝 PASO 2: Actualizando interfaz después de éxito...
✅ PASO 2 COMPLETADO: Interfaz actualizada
```

## 🔍 **Verificar en Google Sheets**

1. **Abrir la hoja de cálculo:**
   - https://docs.google.com/spreadsheets/d/1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I

2. **Verificar cambios:**
   - La cantidad debe cambiar en la fila específica
   - El usuario debe cambiar al que hizo la corrección
   - La fecha debe actualizarse
   - El estado debe cambiar a "Corregido"

## 📊 **Flujo Completo de Corrección**

### **ANTES:**
```
Fila en Google Sheets: [1, "INV", "Bodega", "1", "665716812127", "libro", "1", "luis", "04/10/2025 19:34:59"]
Fila en Dashboard:    [1, "INV", "Bodega", "1", "665716812127", "libro", "1", "luis", "04/10/2025 19:34:59"]
```

### **DESPUÉS (Corrección: cantidad 1 → 10, usuario: admin):**
```
Fila en Google Sheets: [1, "INV", "Bodega", "1", "665716812127", "libro", "10", "admin", "4/10/2025, 21:05:24"]
Fila en Dashboard:    [1, "INV", "Bodega", "1", "665716812127", "libro", "10", "admin", "4/10/2025, 21:05:24"]
```

## ⚠️ **Troubleshooting**

### **Error: "Failed to fetch"**
- Verificar que el Google Apps Script esté desplegado
- Verificar que el SCRIPT_ID esté correcto
- Verificar que el acceso sea "Cualquier usuario"

### **Error: "No se encontró la fila"**
- Verificar que el número de conteo exista en Google Sheets
- Verificar que la columna A contenga el número correcto

### **Error: "No se encontró la hoja"**
- Verificar que la hoja se llame "Inventario"
- Verificar que exista en el spreadsheet

## 🎉 **Resultado Final**

Una vez configurado correctamente:
- ✅ Las correcciones se guardan en Google Sheets
- ✅ La tabla se actualiza inmediatamente
- ✅ Los cambios persisten al recargar
- ✅ No hay líneas duplicadas
- ✅ La fila se actualiza en lugar, no se agrega al final


