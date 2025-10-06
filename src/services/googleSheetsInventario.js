// Servicio específico para la hoja de cálculo de inventarios
import { SPREADSHEET_CONFIG, AUTH_CONFIG } from '../config/spreadsheetConfig.js';

class SpreadsheetInventarioService {
  constructor() {
    this.spreadsheetId = SPREADSHEET_CONFIG.SPREADSHEET_ID;
    this.config = SPREADSHEET_CONFIG;
    this.authConfig = AUTH_CONFIG;
  }

  // Método principal para obtener datos - prueba diferentes estrategias
  async getSheetData(range = null) {
    console.log(`📊 Obteniendo datos de la hoja de cálculo: ${this.spreadsheetId}`);
    
    // Estrategia 1: Intentar con CSV público (más directo)
    try {
      console.log('🔄 Intentando con CSV público...');
      return await this.getDataViaCSV();
    } catch (error) {
      console.log('❌ CSV público falló:', error.message);
    }

    // Estrategia 2: Intentar con Google Apps Script Proxy
    if (this.authConfig.USE_PROXY) {
      try {
        console.log('🔄 Intentando con Google Apps Script Proxy...');
        return await this.getDataViaProxy(range);
      } catch (error) {
        console.log('❌ Proxy falló:', error.message);
      }
    }

    // Estrategia 3: Intentar con API Key pública
    try {
      console.log('🔄 Intentando con API Key pública...');
      return await this.getDataViaApiKey(range);
    } catch (error) {
      console.log('❌ API Key falló:', error.message);
    }

    // Service Account deshabilitado en browser
    console.log('⚠️ Service Account no disponible en browser');

    throw new Error('No se pudo conectar con la hoja de cálculo usando ningún método de autenticación');
  }

  // Obtener datos vía CSV público (método más directo)
  async getDataViaCSV() {
    try {
      console.log('📊 Accediendo a la hoja de cálculo vía CSV público...');
      
      // URL para exportar como CSV (más confiable)
      const csvUrl = `https://docs.google.com/spreadsheets/d/${this.spreadsheetId}/export?format=csv&gid=0`;
      
      console.log(`🔗 URL CSV: ${csvUrl}`);
      
      // Crear un timeout para evitar que se quede cargando indefinidamente
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 segundos timeout
      
      const response = await fetch(csvUrl, {
        method: 'GET',
        mode: 'cors',
        signal: controller.signal,
        headers: {
          'Accept': 'text/csv'
        }
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const csvText = await response.text();
      
      if (!csvText || csvText.trim().length === 0) {
        throw new Error('La hoja de cálculo está vacía o no es accesible');
      }

      console.log('📄 CSV obtenido exitosamente, procesando...');
      
      // Parsear CSV
      const lines = csvText.split('\n').filter(line => line.trim().length > 0);
      
      if (lines.length < 2) {
        throw new Error('La hoja de cálculo no tiene suficientes datos (necesita al menos header + 1 fila)');
      }

      // Convertir CSV a array de arrays
      const rows = lines.map(line => {
        // Manejar CSV con comillas y comas
        const result = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            result.push(current.trim().replace(/"/g, ''));
            current = '';
          } else {
            current += char;
          }
        }
        
        result.push(current.trim().replace(/"/g, ''));
        return result;
      });

      console.log(`✅ CSV parseado: ${rows.length} filas`);
      console.log('📋 Headers:', rows[0]);
      
      return this.parseSheetData(rows);

    } catch (error) {
      if (error.name === 'AbortError') {
        console.error('❌ Timeout: La hoja de cálculo no responde (probablemente no es pública)');
        throw new Error('Timeout: La hoja de cálculo no es pública o no responde. Haz la hoja pública para acceder a los datos.');
      }
      console.error('❌ Error accediendo al CSV público:', error);
      throw new Error(`Error accediendo al CSV: ${error.message}`);
    }
  }

  // Obtener datos vía Script Proxy
  async getDataViaProxy(range = null) {
    const proxyUrl = `https://script.google.com/macros/s/${this.authConfig.PROXY_SCRIPT_ID}/exec`;
    
    const params = new URLSearchParams();
    if (range) params.append('range', range);
    params.append('spreadsheetId', this.spreadsheetId);
    
    const response = await fetch(`${proxyUrl}?${params}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.success && data.data) {
      return this.parseSheetData(data.data);
    } else if (data.values) {
      return this.parseSheetData(data.values);
    } else {
      throw new Error('Formato de respuesta inesperado del proxy');
    }
  }

  // Obtener datos vía API Key pública (solo lectura)
  async getDataViaApiKey(range = null) {
    const apiKey = import.meta.env.VITE_GOOGLE_API_KEY;
    if (!apiKey) {
      throw new Error('API Key no configurada');
    }

    const rangeToUse = range || this.config.RANGES.DEFAULT;
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${this.spreadsheetId}/values/${rangeToUse}?key=${apiKey}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (!data.values || data.values.length === 0) {
      return [];
    }

    return this.parseSheetData(data.values);
  }

  // Obtener datos vía Service Account (lectura y escritura)
  async getDataViaServiceAccount(range = null) {
    // Importar googleapis dinámicamente
    const { google } = await import('googleapis');
    
    const credentials = {
      type: 'service_account',
      project_id: import.meta.env.VITE_GOOGLE_PROJECT_ID,
      private_key_id: import.meta.env.VITE_GOOGLE_PRIVATE_KEY_ID,
      private_key: import.meta.env.VITE_GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      client_email: import.meta.env.VITE_GOOGLE_CLIENT_EMAIL,
      client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
      auth_uri: 'https://accounts.google.com/o/oauth2/auth',
      token_uri: 'https://oauth2.googleapis.com/token',
      auth_provider_x509_cert_url: 'https://www.googleapis.com/oauth2/v1/certs',
      client_x509_cert_url: `https://www.googleapis.com/robot/v1/metadata/x509/${encodeURIComponent(import.meta.env.VITE_GOOGLE_CLIENT_EMAIL)}`,
      universe_domain: 'googleapis.com'
    };

    const auth = new google.auth.GoogleAuth({
      credentials: credentials,
      scopes: ['https://www.googleapis.com/auth/spreadsheets']
    });

    const sheets = google.sheets({ version: 'v4', auth: auth });
    
    // Probar diferentes rangos
    const rangosAlternativos = [
      range,
      this.config.RANGES.INVENTARIO,
      this.config.RANGES.CONTEOS,
      this.config.RANGES.DATOS,
      this.config.RANGES.DEFAULT,
      'A:I'
    ].filter(Boolean);

    for (const rangoAlt of rangosAlternativos) {
      try {
        const response = await sheets.spreadsheets.values.get({
          spreadsheetId: this.spreadsheetId,
          range: rangoAlt,
        });
        
        if (response.data.values && response.data.values.length > 0) {
          return this.parseSheetData(response.data.values);
        }
      } catch (err) {
        console.log(`❌ Error con rango ${rangoAlt}:`, err.message);
      }
    }

    throw new Error('No se pudo acceder a ningún rango del Google Sheet');
  }

  // Convertir datos del sheet a objetos
  parseSheetData(rows) {
    if (!rows || rows.length === 0) return [];

    const headers = rows[0];
    const dataRows = rows.slice(1);

    console.log('📋 Headers encontrados:', headers);
    console.log(`📊 Total filas de datos: ${dataRows.length}`);

    const conteos = dataRows.map((row, index) => {
      const conteo = {};
      headers.forEach((header, headerIndex) => {
        const valor = row[headerIndex] || '';
        const headerUpper = header.toUpperCase().trim();
        
        switch (headerUpper) {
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
          case 'FECHA':
          case 'TIMESTAMP':
            conteo.fechaHora = valor;
            break;
          default:
            conteo[header.toLowerCase()] = valor;
        }
      });
      
      // Agregar estado por defecto si no existe
      conteo.estado = conteo.estado || 'Completado';
      
      return conteo;
    });

    // Filtrar línea específica problemática (EAN: 665716812127, Estado: Corregido, Usuario: admin, Cantidad: 10)
    const conteosFiltrados = conteos.filter(conteo => {
      const esLineaProblematica = 
        conteo.ean === '665716812127' && 
        conteo.estado === 'Corregido' && 
        conteo.usuario === 'admin' && 
        conteo.cantidad === 10;
      
      if (esLineaProblematica) {
        console.log('🗑️ Eliminando línea problemática:', conteo);
      }
      
      return !esLineaProblematica;
    });

    console.log(`✅ Datos procesados: ${conteosFiltrados.length} conteos (${conteos.length - conteosFiltrados.length} líneas eliminadas)`);
    return conteosFiltrados;
  }

  // Escribir corrección (solo funciona con Service Account o Proxy)
  async escribirCorreccion(conteoOriginal, nuevaCantidad, usuarioCorreccion) {
    try {
      // Crear corrección actualizando la fila existente
      const correccion = {
        numero: conteoOriginal.numero, // Mantener el mismo número
        almacen: conteoOriginal.almacen || '',
        area: conteoOriginal.area || '',
        lote: conteoOriginal.lote || '',
        ean: conteoOriginal.ean || '',
        descripcion: conteoOriginal.descripcion || '',
        cantidad: parseInt(nuevaCantidad),
        usuario: usuarioCorreccion, // Usuario que hace la corrección
        fechaHora: new Date().toLocaleString(),
        estado: 'Corregido',
        cantidadAnterior: conteoOriginal.cantidad, // Guardar cantidad anterior para historial
        usuarioOriginal: conteoOriginal.usuario // Guardar usuario original
      };

      // Intentar escribir vía proxy primero
      if (this.authConfig.USE_PROXY) {
        try {
          return await this.escribirViaProxy(correccion);
        } catch (error) {
          console.log('❌ Proxy falló para escritura:', error.message);
          console.log('💡 Verificar que el Google Apps Script esté desplegado y configurado correctamente');
        }
      }

      // Service Account no funciona en browser - omitir
      console.log('⚠️ Service Account no disponible en browser');

      throw new Error('No se pudo escribir la corrección con ningún método disponible');

    } catch (error) {
      console.error('❌ Error escribiendo corrección:', error);
      return {
        success: false,
        error: error.message,
        mensaje: 'Error aplicando corrección en Google Sheets'
      };
    }
  }

  // Escribir vía Proxy
  async escribirViaProxy(correccion) {
    const proxyUrl = `https://script.google.com/macros/s/${this.authConfig.PROXY_SCRIPT_ID}/exec`;
    
    console.log('📡 Enviando corrección al proxy:', {
      url: proxyUrl,
      action: 'updateCorrection',
      data: correccion
    });
    
    const response = await fetch(proxyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'updateCorrection',
        data: correccion
      })
    });

    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    console.log('✅ Corrección actualizada vía proxy:', result);
    
    if (result.success) {
      return {
        success: true,
        correccion: correccion,
        mensaje: `Corrección actualizada: ${correccion.descripcion} - Cantidad: ${correccion.cantidadAnterior} → ${correccion.cantidad}`,
        rowUpdated: result.rowUpdated
      };
    } else {
      throw new Error(result.message || 'Error en el proxy');
    }
  }

  // Escribir vía Service Account
  async escribirViaServiceAccount(correccion) {
    const { google } = await import('googleapis');
    
    const credentials = {
      type: 'service_account',
      project_id: import.meta.env.VITE_GOOGLE_PROJECT_ID,
      private_key_id: import.meta.env.VITE_GOOGLE_PRIVATE_KEY_ID,
      private_key: import.meta.env.VITE_GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      client_email: import.meta.env.VITE_GOOGLE_CLIENT_EMAIL,
      client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
      auth_uri: 'https://accounts.google.com/o/oauth2/auth',
      token_uri: 'https://oauth2.googleapis.com/token',
      auth_provider_x509_cert_url: 'https://www.googleapis.com/oauth2/v1/certs',
      client_x509_cert_url: `https://www.googleapis.com/robot/v1/metadata/x509/${encodeURIComponent(import.meta.env.VITE_GOOGLE_CLIENT_EMAIL)}`,
      universe_domain: 'googleapis.com'
    };

    const auth = new google.auth.GoogleAuth({
      credentials: credentials,
      scopes: ['https://www.googleapis.com/auth/spreadsheets']
    });

    const sheets = google.sheets({ version: 'v4', auth: auth });
    
    // Primero obtener todos los datos para encontrar la fila a actualizar
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: this.spreadsheetId,
      range: this.config.RANGES.DEFAULT,
    });

    if (!response.data.values || response.data.values.length === 0) {
      throw new Error('No se encontraron datos en la hoja');
    }

    const rows = response.data.values;
    const headers = rows[0];
    
    // Buscar la fila con el número de conteo específico
    let rowIndex = -1;
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === correccion.numero) { // Comparar con la columna NUMERO
        rowIndex = i + 1; // +1 porque las filas en Google Sheets empiezan en 1
        break;
      }
    }

    if (rowIndex === -1) {
      throw new Error(`No se encontró la fila con número ${correccion.numero}`);
    }

    // Actualizar la fila específica
    const values = [
      [
        correccion.numero,
        correccion.almacen,
        correccion.area,
        correccion.lote,
        correccion.ean,
        correccion.descripcion,
        correccion.cantidad.toString(),
        correccion.usuario,
        correccion.fechaHora,
        correccion.estado
      ]
    ];

    const updateResponse = await sheets.spreadsheets.values.update({
      spreadsheetId: this.spreadsheetId,
      range: `${this.config.RANGES.DEFAULT.split('!')[0] || 'Sheet1'}!A${rowIndex}:J${rowIndex}`,
      valueInputOption: 'RAW',
      requestBody: { values: values }
    });

    console.log('✅ Corrección actualizada vía Service Account en fila:', rowIndex);
    
    return {
      success: true,
      correccion: correccion,
      mensaje: `Corrección aplicada en fila ${rowIndex}: ${correccion.descripcion} - Cantidad: ${correccion.cantidadAnterior} → ${correccion.cantidad}`,
      rowUpdated: rowIndex
    };
  }

  // Probar conexión
  async testConnection() {
    try {
      console.log('🔍 Probando conexión con Google Sheet...');
      
      const data = await this.getSheetData();
      const sheetInfo = await this.getSheetInfo();
      
      return {
        success: true,
        sheetInfo: sheetInfo,
        dataCount: data.length,
        message: `Conexión exitosa con Google Sheet: ${this.spreadsheetId}`
      };
    } catch (error) {
      console.error('❌ Error probando conexión:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Obtener información del sheet
  async getSheetInfo() {
    try {
      // Intentar con API Key primero
      const apiKey = import.meta.env.VITE_GOOGLE_API_KEY;
      if (apiKey) {
        const url = `https://sheets.googleapis.com/v4/spreadsheets/${this.spreadsheetId}?key=${apiKey}`;
        const response = await fetch(url);
        
        if (response.ok) {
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
        }
      }

      // Fallback: información básica
      return {
        title: 'Google Sheet de Inventarios',
        sheets: [
          { title: 'Inventario', sheetId: 0, rowCount: 1000, columnCount: 9 },
          { title: 'Conteos', sheetId: 1, rowCount: 1000, columnCount: 9 }
        ]
      };
    } catch (error) {
      console.error('Error obteniendo información del sheet:', error);
      return null;
    }
  }
}

export default new SpreadsheetInventarioService();
