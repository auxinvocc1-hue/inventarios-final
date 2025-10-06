// Servicio para Google Sheets usando Google Apps Script como proxy
class GoogleSheetsProxyService {
  constructor() {
    // ID del Google Apps Script que actuará como proxy
    // Necesitarás crear este script y obtener su ID
    this.scriptId = 'AKfycbwmPVWT_zV-LufChtxRMfyCZ8_ezyBSTPp13GMmfBDk_XsnQaajtunE8IuGkrHknzXy';
    this.baseUrl = `https://script.google.com/macros/s/${this.scriptId}/exec`;
  }

  // Obtener datos del Google Sheet a través del proxy
  async getSheetData() {
    try {
      console.log('📡 Obteniendo datos a través de Google Apps Script proxy...');
      
      const response = await fetch(this.baseUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ Datos obtenidos del proxy:', data);
      
      // Si la respuesta tiene la estructura correcta, procesarla
      if (data.success && data.data) {
        return this.parseSheetData(data.data);
      } else {
        // Si no, intentar procesar la respuesta directamente
        return this.parseSheetData(data);
      }

    } catch (error) {
      console.error('Error obteniendo datos del proxy:', error);
      throw error;
    }
  }

  // Convertir datos del sheet a objetos
  parseSheetData(rows) {
    if (!rows || rows.length === 0) return [];

    const headers = rows[0];
    const dataRows = rows.slice(1);

    return dataRows.map(row => {
      const conteo = {};
      headers.forEach((header, headerIndex) => {
        const valor = row[headerIndex] || '';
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
      
      conteo.estado = conteo.estado || 'Completado';
      return conteo;
    });
  }

  // Escribir corrección a través del proxy (ACTUALIZAR FILA EXISTENTE)
  async escribirCorreccion(conteoOriginal, nuevaCantidad, usuarioCorreccion) {
    try {
      console.log('📝 Actualizando corrección a través del proxy...');
      
      // Crear corrección manteniendo el número original
      const correccion = {
        numero: conteoOriginal.numero, // Mantener el número original
        almacen: conteoOriginal.almacen,
        area: conteoOriginal.area,
        lote: conteoOriginal.lote,
        ean: conteoOriginal.ean,
        descripcion: conteoOriginal.descripcion,
        cantidad: parseInt(nuevaCantidad),
        usuario: usuarioCorreccion,
        fechaHora: new Date().toLocaleString(),
        estado: 'Corregido',
        cantidadAnterior: conteoOriginal.cantidad,
        usuarioOriginal: conteoOriginal.usuario
      };

      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          action: 'updateCorrection',
          data: correccion
        })
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      console.log('✅ Corrección actualizada a través del proxy:', result);
      
      if (result.success) {
        return {
          success: true,
          correccion: correccion,
          mensaje: `Corrección aplicada: ${conteoOriginal.descripcion} - Cantidad: ${conteoOriginal.cantidad} → ${nuevaCantidad}`,
          rowUpdated: result.rowUpdated
        };
      } else {
        throw new Error(result.message || 'Error en el proxy');
      }

    } catch (error) {
      console.error('Error actualizando corrección:', error);
      return {
        success: false,
        error: error.message,
        mensaje: 'Error aplicando corrección en Google Sheets'
      };
    }
  }

  // Probar conexión
  async testConnection() {
    try {
      console.log('🔍 Probando conexión con Google Apps Script proxy...');
      
      const response = await fetch(this.baseUrl + '?test=true', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ Conexión exitosa con proxy:', data);
      
      return {
        success: true,
        message: 'Conexión exitosa con Google Apps Script proxy',
        data: data
      };

    } catch (error) {
      console.error('❌ Error probando conexión:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

export default new GoogleSheetsProxyService();
