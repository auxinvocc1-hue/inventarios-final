/**
 * Google Apps Script para actuar como proxy entre el dashboard y Google Sheets
 * 
 * INSTRUCCIONES DE CONFIGURACIÓN:
 * 1. Ve a https://script.google.com
 * 2. Crea un nuevo proyecto
 * 3. Copia y pega este código
 * 4. Configura el SPREADSHEET_ID con tu ID específico
 * 5. Guarda el proyecto
 * 6. Despliega como aplicación web con permisos para "Cualquiera"
 * 7. Copia el ID del script para usar en la configuración
 */

// CONFIGURACIÓN - CAMBIA ESTE ID POR EL TUYO
const SPREADSHEET_ID = '1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I';

/**
 * Función principal que maneja las peticiones HTTP
 */
function doGet(e) {
  try {
    console.log('📡 Petición GET recibida:', e.parameter);
    
    // Si es una petición de prueba
    if (e.parameter.test === 'true') {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          message: 'Google Apps Script Proxy funcionando correctamente',
          spreadsheetId: SPREADSHEET_ID,
          timestamp: new Date().toISOString()
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    // Obtener datos del Google Sheet
    const data = getSheetData();
    
    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        data: data,
        count: data.length,
        timestamp: new Date().toISOString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    console.error('❌ Error en GET:', error);
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: error.toString(),
        message: 'Error obteniendo datos del Google Sheet'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Función para manejar peticiones POST (escritura de datos)
 */
function doPost(e) {
  try {
    console.log('📝 Petición POST recibida');
    
    const postData = JSON.parse(e.postData.contents);
    console.log('Datos recibidos:', postData);
    
    if (postData.action === 'writeCorrection') {
      const result = writeCorrection(postData.data);
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          message: 'Corrección escrita exitosamente',
          data: result,
          timestamp: new Date().toISOString()
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (postData.action === 'updateCorrection') {
      const result = updateCorrection(postData.data);
      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          message: 'Corrección actualizada exitosamente',
          rowUpdated: result.rowUpdated,
          data: result,
          timestamp: new Date().toISOString()
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Acción no reconocida',
        message: 'Solo se soporta la acción "writeCorrection"'
      }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    console.error('❌ Error en POST:', error);
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: error.toString(),
        message: 'Error procesando petición POST'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Obtener datos del Google Sheet
 */
function getSheetData() {
  try {
    console.log('📊 Obteniendo datos del Google Sheet:', SPREADSHEET_ID);
    
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheets = spreadsheet.getSheets();
    
    console.log('📋 Hojas disponibles:', sheets.map(sheet => sheet.getName()));
    
    // Intentar diferentes hojas hasta encontrar datos
    const sheetNames = ['Inventario', 'Conteos', 'Datos', 'Sheet1'];
    
    for (const sheetName of sheetNames) {
      try {
        const sheet = spreadsheet.getSheetByName(sheetName);
        if (sheet) {
          console.log(`🔍 Probando hoja: ${sheetName}`);
          
          const range = sheet.getDataRange();
          const values = range.getValues();
          
          if (values && values.length > 1) { // Al menos header + 1 fila de datos
            console.log(`✅ Datos encontrados en hoja: ${sheetName} (${values.length} filas)`);
            return values;
          }
        }
      } catch (error) {
        console.log(`❌ Error accediendo a hoja ${sheetName}:`, error.message);
      }
    }
    
    // Si no encuentra datos en hojas específicas, usar la primera hoja
    const firstSheet = sheets[0];
    const range = firstSheet.getDataRange();
    const values = range.getValues();
    
    console.log(`📊 Usando primera hoja: ${firstSheet.getName()} (${values.length} filas)`);
    return values;
    
  } catch (error) {
    console.error('❌ Error obteniendo datos del sheet:', error);
    throw new Error(`No se pudo acceder al Google Sheet: ${error.message}`);
  }
}

/**
 * Actualizar corrección en fila existente del Google Sheet
 */
function updateCorrection(correccionData) {
  try {
    console.log('✏️ Actualizando corrección en fila existente:', correccionData);
    
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheets = spreadsheet.getSheets();
    
    // Usar la primera hoja disponible
    const sheet = sheets[0];
    const sheetName = sheet.getName();
    
    console.log(`📝 Buscando fila para actualizar en hoja: ${sheetName}`);
    
    // Obtener todos los datos para encontrar la fila
    const range = sheet.getDataRange();
    const values = range.getValues();
    
    if (!values || values.length < 2) {
      throw new Error('No hay suficientes datos en la hoja');
    }
    
    // Buscar la fila con el número específico
    let rowIndex = -1;
    for (let i = 1; i < values.length; i++) { // Empezar desde la fila 2 (índice 1)
      if (values[i][0] === correccionData.numero) { // Comparar con la columna A (NUMERO)
        rowIndex = i + 1; // +1 porque las filas en Google Sheets empiezan en 1
        console.log(`✅ Fila encontrada en posición: ${rowIndex}`);
        break;
      }
    }
    
    if (rowIndex === -1) {
      throw new Error(`No se encontró la fila con número ${correccionData.numero}`);
    }
    
    // Actualizar la fila específica
    const rowData = [
      correccionData.numero || '',
      correccionData.almacen || '',
      correccionData.area || '',
      correccionData.lote || '',
      correccionData.ean || '',
      correccionData.descripcion || '',
      correccionData.cantidad || 0,
      correccionData.usuario || '',
      correccionData.fechaHora || new Date().toLocaleString(),
      correccionData.estado || 'Corregido'
    ];
    
    // Actualizar la fila específica
    const rangeToUpdate = sheet.getRange(rowIndex, 1, 1, rowData.length);
    rangeToUpdate.setValues([rowData]);
    
    console.log(`✅ Corrección actualizada en fila ${rowIndex}:`, rowData);
    
    return {
      sheetName: sheetName,
      rowUpdated: rowIndex,
      rowData: rowData,
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    console.error('❌ Error actualizando corrección:', error);
    throw new Error(`Error actualizando corrección: ${error.message}`);
  }
}

/**
 * Escribir corrección en el Google Sheet
 */
function writeCorrection(correccionData) {
  try {
    console.log('✏️ Escribiendo corrección:', correccionData);
    
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheets = spreadsheet.getSheets();
    
    // Usar la primera hoja disponible
    const sheet = sheets[0];
    const sheetName = sheet.getName();
    
    console.log(`📝 Escribiendo en hoja: ${sheetName}`);
    
    // Preparar los datos para escribir
    const rowData = [
      correccionData.numero || '',
      correccionData.almacen || '',
      correccionData.area || '',
      correccionData.lote || '',
      correccionData.ean || '',
      correccionData.descripcion || '',
      correccionData.cantidad || 0,
      correccionData.usuario || '',
      correccionData.fechaHora || new Date().toLocaleString(),
      correccionData.estado || 'Corregido'
    ];
    
    // Agregar la fila al final del sheet
    sheet.appendRow(rowData);
    
    console.log('✅ Corrección escrita exitosamente');
    
    return {
      sheetName: sheetName,
      rowData: rowData,
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    console.error('❌ Error escribiendo corrección:', error);
    throw new Error(`Error escribiendo en Google Sheet: ${error.message}`);
  }
}

/**
 * Función de prueba para verificar la configuración
 */
function testConfiguration() {
  try {
    console.log('🧪 Probando configuración...');
    
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheets = spreadsheet.getSheets();
    
    console.log('✅ Configuración exitosa:');
    console.log(`📊 ID del Sheet: ${SPREADSHEET_ID}`);
    console.log(`📋 Título: ${spreadsheet.getName()}`);
    console.log(`📄 Hojas: ${sheets.map(s => s.getName()).join(', ')}`);
    
    // Probar lectura de datos
    const data = getSheetData();
    console.log(`📈 Datos encontrados: ${data.length} filas`);
    
    return {
      success: true,
      spreadsheetId: SPREADSHEET_ID,
      title: spreadsheet.getName(),
      sheets: sheets.map(s => s.getName()),
      dataCount: data.length
    };
    
  } catch (error) {
    console.error('❌ Error en configuración:', error);
    return {
      success: false,
      error: error.toString()
    };
  }
}

/**
 * Función para obtener información del sheet
 */
function getSheetInfo() {
  try {
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheets = spreadsheet.getSheets();
    
    return {
      title: spreadsheet.getName(),
      sheets: sheets.map(sheet => ({
        title: sheet.getName(),
        sheetId: sheet.getSheetId(),
        rowCount: sheet.getLastRow(),
        columnCount: sheet.getLastColumn()
      }))
    };
    
  } catch (error) {
    console.error('Error obteniendo información del sheet:', error);
    return null;
  }
}