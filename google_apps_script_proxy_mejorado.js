/**
 * Google Apps Script Proxy Mejorado para Inventarios
 * Este script actúa como proxy para actualizar Google Sheets desde el dashboard
 */

// CONFIGURACIÓN - CAMBIAR ESTOS VALORES
const SPREADSHEET_ID = '1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I';
const SHEET_NAME = 'Inventario'; // Nombre de la hoja de trabajo

/**
 * Función principal que maneja las peticiones POST
 */
function doPost(e) {
  try {
    console.log('📥 Petición recibida:', e.postData.contents);
    
    const data = JSON.parse(e.postData.contents);
    console.log('📋 Datos parseados:', data);
    
    let result;
    
    switch (data.action) {
      case 'updateCorrection':
        result = updateCorrection(data);
        break;
      case 'testConnection':
        result = testConnection();
        break;
      default:
        throw new Error(`Acción no reconocida: ${data.action}`);
    }
    
    console.log('✅ Resultado:', result);
    
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    console.error('❌ Error en doPost:', error);
    
    const errorResult = {
      success: false,
      error: error.message,
      message: 'Error procesando la petición'
    };
    
    return ContentService
      .createTextOutput(JSON.stringify(errorResult))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Función para manejar peticiones GET (pruebas)
 */
function doGet(e) {
  return ContentService
    .createTextOutput('Google Apps Script Proxy funcionando correctamente')
    .setMimeType(ContentService.MimeType.TEXT);
}

/**
 * Actualizar corrección en fila existente del Google Sheet
 */
function updateCorrection(data) {
  try {
    console.log('✏️ Actualizando corrección:', data);
    
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = spreadsheet.getSheetByName(SHEET_NAME);
    
    if (!sheet) {
      throw new Error(`No se encontró la hoja: ${SHEET_NAME}`);
    }
    
    console.log(`📝 Buscando fila para actualizar en hoja: ${SHEET_NAME}`);
    
    // Obtener todos los datos para encontrar la fila
    const range = sheet.getDataRange();
    const values = range.getValues();
    
    if (!values || values.length < 2) {
      throw new Error('No hay suficientes datos en la hoja');
    }
    
    const headers = values[0];
    console.log('📋 Headers encontrados:', headers);
    
    // Buscar la fila con el número específico
    let rowIndex = -1;
    for (let i = 1; i < values.length; i++) { // Empezar desde la fila 2 (índice 1)
      if (values[i][0] === data.data.numero) { // Comparar con la columna A (NUMERO)
        rowIndex = i + 1; // +1 porque las filas en Google Sheets empiezan en 1
        console.log(`✅ Fila encontrada en posición: ${rowIndex}`);
        break;
      }
    }
    
    if (rowIndex === -1) {
      throw new Error(`No se encontró la fila con número ${data.data.numero}`);
    }
    
    // Preparar los datos de la fila actualizada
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
    
    // Actualizar la fila específica
    const rangeToUpdate = sheet.getRange(rowIndex, 1, 1, rowData.length);
    rangeToUpdate.setValues([rowData]);
    
    console.log(`✅ Corrección actualizada en fila ${rowIndex}:`, rowData);
    
    return {
      success: true,
      message: 'Corrección actualizada exitosamente',
      sheetName: SHEET_NAME,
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
 * Probar conexión con el Google Sheet
 */
function testConnection() {
  try {
    console.log('🔍 Probando conexión...');
    
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = spreadsheet.getSheetByName(SHEET_NAME);
    
    if (!sheet) {
      throw new Error(`No se encontró la hoja: ${SHEET_NAME}`);
    }
    
    const range = sheet.getDataRange();
    const values = range.getValues();
    
    console.log('✅ Conexión exitosa');
    
    return {
      success: true,
      message: 'Conexión exitosa con Google Sheets',
      spreadsheetId: SPREADSHEET_ID,
      sheetName: SHEET_NAME,
      totalRows: values.length,
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    console.error('❌ Error probando conexión:', error);
    throw new Error(`Error probando conexión: ${error.message}`);
  }
}

/**
 * Función auxiliar para obtener información del spreadsheet
 */
function getSpreadsheetInfo() {
  try {
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheets = spreadsheet.getSheets();
    
    return {
      spreadsheetId: SPREADSHEET_ID,
      spreadsheetName: spreadsheet.getName(),
      sheets: sheets.map(sheet => ({
        name: sheet.getName(),
        lastRow: sheet.getLastRow(),
        lastColumn: sheet.getLastColumn()
      }))
    };
  } catch (error) {
    console.error('Error obteniendo información:', error);
    return { error: error.message };
  }
}


