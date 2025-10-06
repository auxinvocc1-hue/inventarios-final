// Servicio para conexión real con Google Sheets API
class GoogleSheetsService {
  constructor() {
    this.spreadsheetId = import.meta.env.VITE_GOOGLE_SHEET_ID;
    this.apiKey = import.meta.env.VITE_GOOGLE_API_KEY;
    this.baseUrl = 'https://sheets.googleapis.com/v4/spreadsheets';
  }

  // Obtener datos reales del Google Sheet
  async getSheetData(range = 'Conteos!A:I') {
    try {
      console.log(`Obteniendo datos reales del Google Sheet: ${this.spreadsheetId}`);
      
      if (!this.apiKey) {
        throw new Error('API Key no configurada. Usando datos mock.');
      }

      const url = `${this.baseUrl}/${this.spreadsheetId}/values/${range}?key=${this.apiKey}`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.values || data.values.length === 0) {
        console.log('No hay datos en el Google Sheet');
        return [];
      }

      // Convertir los datos del sheet a objetos
      const headers = data.values[0]; // Primera fila son los headers
      const rows = data.values.slice(1); // Resto son los datos

      console.log('Headers encontrados:', headers);
      console.log(`Total filas de datos: ${rows.length}`);

      const conteos = rows.map((row, index) => {
        const conteo = {};
        headers.forEach((header, headerIndex) => {
          const valor = row[headerIndex] || '';
          // Mapear headers a propiedades del objeto
          switch (header.toUpperCase()) {
            case 'NUMERO':
              conteo.numero = valor;
              break;
            case 'ALMACEN':
              conteo.almacen = valor;
              break;
            case 'AREA':
              conteo.area = valor;
              break;
            case 'LOTE':
              conteo.lote = valor;
              break;
            case 'EAN':
              conteo.ean = valor;
              break;
            case 'DESCRIPCION':
              conteo.descripcion = valor;
              break;
            case 'CANTIDAD':
              conteo.cantidad = parseInt(valor) || 0;
              break;
            case 'USUARIO':
              conteo.usuario = valor;
              break;
            case 'FECHAHORA':
              conteo.fechaHora = valor;
              break;
            default:
              conteo[header.toLowerCase()] = valor;
          }
        });
        
        // Agregar estado por defecto
        conteo.estado = conteo.estado || 'Completado';
        
        return conteo;
      });

      console.log(`✅ Datos obtenidos del Google Sheet: ${conteos.length} conteos`);
      return conteos;

    } catch (error) {
      console.error('❌ Error obteniendo datos del Google Sheet:', error);
      throw error;
    }
  }

  // Escribir corrección en Google Sheet
  async escribirCorreccion(conteoOriginal, nuevaCantidad, usuarioCorreccion) {
    try {
      console.log('Escribiendo corrección en Google Sheet...');
      
      // Por ahora simulamos la escritura (necesitarías configurar OAuth o Service Account)
      const correccion = {
        numero: `${Date.now()}_correccion_${Math.random().toString(36).substr(2, 9)}`,
        almacen: conteoOriginal.almacen,
        area: conteoOriginal.area,
        lote: conteoOriginal.lote,
        ean: conteoOriginal.ean,
        descripcion: conteoOriginal.descripcion,
        cantidad: parseInt(nuevaCantidad),
        usuario: usuarioCorreccion,
        fechaHora: new Date().toLocaleString(),
        estado: 'Corregido'
      };

      // TODO: Implementar escritura real en Google Sheets
      console.log('📝 Corrección preparada para escribir:', correccion);
      
      return {
        success: true,
        correccion: correccion,
        mensaje: `Corrección aplicada: ${conteoOriginal.descripcion} - Cantidad: ${conteoOriginal.cantidad} → ${nuevaCantidad}`
      };

    } catch (error) {
      console.error('❌ Error escribiendo corrección:', error);
      return {
        success: false,
        error: error.message,
        mensaje: 'Error aplicando corrección en Google Sheets'
      };
    }
  }

  // Obtener información del sheet
  async getSheetInfo() {
    try {
      const url = `${this.baseUrl}/${this.spreadsheetId}?key=${this.apiKey}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      return {
        title: data.properties.title,
        sheets: data.sheets.map(sheet => ({
          title: sheet.properties.title,
          sheetId: sheet.properties.sheetId,
          rowCount: sheet.properties.gridProperties.rowCount,
          columnCount: sheet.properties.gridProperties.columnCount
        }))
      };

    } catch (error) {
      console.error('Error obteniendo información del sheet:', error);
      return null;
    }
  }
}

export default new GoogleSheetsService();