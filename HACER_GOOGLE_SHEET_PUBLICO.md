# 🔓 Hacer tu Google Sheet Público - INSTRUCCIONES RÁPIDAS

## 🎯 Para que el dashboard funcione AHORA MISMO:

### 📋 **PASO 1: Hacer el Google Sheet Público**

1. **Abre tu Google Sheet:**
   ```
   https://docs.google.com/spreadsheets/d/1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I
   ```

2. **Haz clic en "Compartir"** (botón azul en la esquina superior derecha)

3. **Cambia los permisos:**
   - Haz clic en "Restringido" 
   - Selecciona **"Cualquier persona con el enlace"**
   - Cambia el permiso a **"Lector"** (para solo lectura) o **"Editor"** (para lectura y escritura)

4. **Haz clic en "Listo"**

### ✅ **RESULTADO ESPERADO:**
Una vez que hagas esto, el dashboard debería:
- ✅ Conectarse automáticamente a tu Google Sheet
- ✅ Mostrar los datos reales en lugar de los datos mock
- ✅ Actualizarse cada 30 segundos con datos reales

### 🔍 **VERIFICAR QUE FUNCIONA:**
1. Refresca la página del dashboard
2. Haz clic en "📡 Probar Conexión"
3. Deberías ver: "✅ Conexión exitosa con Google Sheets!"

### 📊 **ESTRUCTURA DE DATOS RECOMENDADA:**
Tu Google Sheet debe tener estas columnas en la primera fila:
```
NUMERO | ALMACEN | AREA | LOTE | EAN | DESCRIPCION | CANTIDAD | USUARIO | FECHAHORA
```

### ⚠️ **SI SIGUE MOSTRANDO DATOS MOCK:**
1. Verifica que el Google Sheet tenga al menos 2 filas (header + datos)
2. Asegúrate de que la primera fila tenga headers válidos
3. Revisa la consola del navegador (F12) para ver errores específicos

### 🚀 **¡LISTO!**
Una vez público, tu dashboard estará conectado a datos reales de tu Google Sheet específico.

