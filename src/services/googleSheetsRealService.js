// Servicio real para Google Sheets con Service Account
import { google } from 'googleapis';
import { GOOGLE_SHEETS_CONFIG } from '../config/googleSheets.js';

class GoogleSheetsRealService {
  constructor() {
    // Usar el ID específico del Google Sheet proporcionado
    this.spreadsheetId = GOOGLE_SHEETS_CONFIG.SPREADSHEET_ID;
    this.auth = null;
    this.sheets = null;
    this.config = GOOGLE_SHEETS_CONFIG;
  }

  // Configurar autenticación con Service Account
  async initializeAuth() {
    try {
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

      this.auth = new google.auth.GoogleAuth({
        credentials: credentials,
        scopes: ['https://www.googleapis.com/auth/spreadsheets']
      });

      this.sheets = google.sheets({ version: 'v4', auth: this.auth });
      
      console.log('✅ Autenticación con Google Sheets configurada');
      return true;
    } catch (error) {
      console.error('❌ Error configurando autenticación:', error);
      return false;
    }
  }

  // Obtener datos reales del Google Sheet
  async getSheetData(range = null) {
    try {
      if (!this.sheets) {
        const authSuccess = await this.initializeAuth();
        if (!authSuccess) {
          throw new Error('No se pudo configurar la autenticación');
        }
      }

      console.log(`Obteniendo datos reales del Google Sheet: ${this.spreadsheetId}`);

      // Primero, obtener información del sheet para ver qué hojas están disponibles
      let sheetInfo;
      try {
        sheetInfo = await this.getSheetInfo();
        console.log('📋 Hojas disponibles:', sheetInfo?.sheets?.map(s => s.title));
      } catch (error) {
        console.log('No se pudo obtener información del sheet, continuando...');
      }

      // Si no se especifica rango, intentar con todas las hojas disponibles
      const rangosAlternativos = [];
      
      if (sheetInfo?.sheets) {
        // Agregar todas las hojas disponibles
        sheetInfo.sheets.forEach(sheet => {
          rangosAlternativos.push(`${sheet.title}!${this.config.RANGES.DEFAULT}`);
        });
      }
      
      // Agregar rangos genéricos y específicos de configuración
      rangosAlternativos.push(
        this.config.RANGES.INVENTARIO,
        this.config.RANGES.CONTEOS,
        this.config.RANGES.DATOS,
        this.config.RANGES.DEFAULT,
        '1:1000'
      );

      console.log('🔍 Probando rangos:', rangosAlternativos);

      let response;
      let rangoExitoso = null;
      
      for (const rangoAlt of rangosAlternativos) {
        try {
          console.log(`Probando rango: ${rangoAlt}`);
          response = await this.sheets.spreadsheets.values.get({
            spreadsheetId: this.spreadsheetId,
            range: rangoAlt,
          });
          
          if (response.data.values && response.data.values.length > 0) {
            rangoExitoso = rangoAlt;
            console.log(`✅ Datos obtenidos con rango: ${rangoAlt}`);
            break;
          }
        } catch (err) {
          console.log(`❌ Error con rango ${rangoAlt}:`, err.message);
        }
      }
      
      if (!rangoExitoso) {
        throw new Error('No se pudo acceder a ningún rango del Google Sheet con datos');
      }

      const rows = response.data.values;

      if (!rows || rows.length === 0) {
        console.log('No hay datos en el Google Sheet');
        return [];
      }

      // Convertir los datos del sheet a objetos
      const headers = rows[0]; // Primera fila son los headers
      const dataRows = rows.slice(1); // Resto son los datos

      console.log('Headers encontrados:', headers);
      console.log(`Total filas de datos: ${dataRows.length}`);

      const conteos = dataRows.map((row, index) => {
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
      if (!this.sheets) {
        const authSuccess = await this.initializeAuth();
        if (!authSuccess) {
          throw new Error('No se pudo configurar la autenticación');
        }
      }

      console.log('Escribiendo corrección en Google Sheet...');
      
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

      // Agregar la corrección como nueva fila al final del sheet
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
          correccion.fechaHora
        ]
      ];

       const response = await this.sheets.spreadsheets.values.append({
         spreadsheetId: this.spreadsheetId,
         range: 'Inventario!A:I',
         valueInputOption: 'RAW',
         requestBody: {
           values: values
         }
       });

      console.log('✅ Corrección escrita exitosamente en Google Sheet');
      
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
      if (!this.sheets) {
        const authSuccess = await this.initializeAuth();
        if (!authSuccess) {
          throw new Error('No se pudo configurar la autenticación');
        }
      }

      const response = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId
      });

      return {
        title: response.data.properties.title,
        sheets: response.data.sheets.map(sheet => ({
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

export default new GoogleSheetsRealService();
