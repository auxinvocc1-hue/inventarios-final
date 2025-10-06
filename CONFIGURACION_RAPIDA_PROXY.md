# 🚀 Configuración Rápida del Proxy

## ⚠️ **Error Actual**
```
Error al actualizar en Google Sheets: Error: No se pudo conectar con Google Sheets para actualizar la corrección.
```

## 🛠️ **Solución Rápida (5 minutos)**

### **Paso 1: Crear Google Apps Script**
1. **Abrir:** https://script.google.com/
2. **Nuevo proyecto**
3. **Pegar este código:**
```javascript
const SPREADSHEET_ID = '1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I';
const SHEET_NAME = 'Inventario';

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    
    if (data.action === 'updateCorrection') {
      const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
      const sheet = spreadsheet.getSheetByName(SHEET_NAME);
      
      // Buscar la fila por número
      const range = sheet.getDataRange();
      const values = range.getValues();
      
      let rowIndex = -1;
      for (let i = 1; i < values.length; i++) {
        if (values[i][0] === data.data.numero) {
          rowIndex = i + 1;
          break;
        }
      }
      
      if (rowIndex === -1) {
        throw new Error(`No se encontró la fila con número ${data.data.numero}`);
      }
      
      // Actualizar la fila
      const rowData = [
        data.data.numero || '',
        data.data.almacen || '',
        data.data.area || '',
        data.data.lote || '',
        data.data.ean || '',
        data.data.descripcion || '',
        data.data.cantidad || 0,
        data.data.usuario || '',
        data.data.fechaHora || new Date().toLocaleString(),
        data.data.estado || 'Corregido'
      ];
      
      const rangeToUpdate = sheet.getRange(rowIndex, 1, 1, rowData.length);
      rangeToUpdate.setValues([rowData]);
      
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          message: 'Corrección actualizada exitosamente',
          rowUpdated: rowIndex
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: error.message
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService
    .createTextOutput('Proxy funcionando')
    .setMimeType(ContentService.MimeType.TEXT);
}
```

### **Paso 2: Desplegar**
1. **Hacer clic en "Desplegar" → "Nueva implementación"**
2. **Configurar:**
   - Tipo: "Aplicación web"
   - Ejecutar como: "Yo"
   - Acceso: "Cualquier usuario"
3. **Autorizar permisos**
4. **Copiar la URL** (ejemplo: `https://script.google.com/macros/s/ABC123.../exec`)

### **Paso 3: Extraer Script ID**
De la URL: `https://script.google.com/macros/s/ABC123DEF456.../exec`
El Script ID es: `ABC123DEF456...`

### **Paso 4: Actualizar Configuración**
En `src/config/spreadsheetConfig.js`:
```javascript
export const AUTH_CONFIG = {
  USE_PROXY: true,
  PROXY_SCRIPT_ID: 'TU_SCRIPT_ID_AQUI' // Pegar el Script ID aquí
};
```

## ✅ **Probar**
1. Hacer clic en "Actualizar Datos"
2. Intentar una corrección
3. Debería funcionar sin errores

## 🔍 **Si Sigue Fallando**
1. Verificar que el Script ID sea correcto
2. Verificar que el acceso sea "Cualquier usuario"
3. Verificar que la hoja se llame "Inventario"
4. Revisar la consola del navegador para más detalles

## 📞 **Soporte**
Si tienes problemas, revisa:
- `CONFIGURAR_CORRECCIONES_COMPLETAS.md` (instrucciones detalladas)
- Consola del navegador (F12) para errores específicos


