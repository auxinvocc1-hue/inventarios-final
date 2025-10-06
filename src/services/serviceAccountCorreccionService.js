// Servicio de corrección usando Service Account
import { SERVICE_ACCOUNT_CONFIG, SPREADSHEET_CONFIG } from '../config/serviceAccountConfig.js';

class ServiceAccountCorreccionService {
  constructor() {
    this.spreadsheetId = SPREADSHEET_CONFIG.SPREADSHEET_ID;
    this.sheetName = SPREADSHEET_CONFIG.SHEET_NAME;
    this.accessToken = null;
    this.tokenExpiry = null;
  }

  /**
   * Generar token de acceso usando Service Account
   */
  async generateAccessToken() {
    try {
      console.log('🔐 Generando token de acceso con Service Account...');
      
      // Verificar si ya tenemos un token válido
      if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
        console.log('✅ Token existente aún válido');
        return this.accessToken;
      }

      // Crear JWT
      const jwt = await this.createJWT();
      
      // Intercambiar JWT por token de acceso
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
          assertion: jwt
        })
      });

      if (!tokenResponse.ok) {
        throw new Error(`Error obteniendo token: ${tokenResponse.status} ${tokenResponse.statusText}`);
      }

      const tokenData = await tokenResponse.json();
      this.accessToken = tokenData.access_token;
      this.tokenExpiry = new Date(Date.now() + (tokenData.expires_in - 300) * 1000); // 5 min antes del vencimiento
      
      console.log('✅ Token de acceso generado exitosamente');
      return this.accessToken;

    } catch (error) {
      console.error('❌ Error generando token:', error);
      throw new Error(`Error generando token de acceso: ${error.message}`);
    }
  }

  /**
   * Crear JWT para autenticación
   */
  async createJWT() {
    try {
      const header = {
        alg: 'RS256',
        typ: 'JWT'
      };

      const now = Math.floor(Date.now() / 1000);
      const payload = {
        iss: SERVICE_ACCOUNT_CONFIG.client_email,
        scope: 'https://www.googleapis.com/auth/spreadsheets',
        aud: 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600, // 1 hora
        sub: SERVICE_ACCOUNT_CONFIG.client_email
      };

      // Crear la parte del header y payload
      const headerBase64 = btoa(JSON.stringify(header)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
      const payloadBase64 = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
      const unsignedJWT = `${headerBase64}.${payloadBase64}`;

      // Importar la clave privada
      const privateKey = await this.importPrivateKey(SERVICE_ACCOUNT_CONFIG.private_key);
      
      // Firmar el JWT
      const signature = await crypto.subtle.sign(
        'RSASSA-PKCS1-v1_5',
        privateKey,
        new TextEncoder().encode(unsignedJWT)
      );

      const signatureBase64 = btoa(String.fromCharCode(...new Uint8Array(signature)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');

      return `${unsignedJWT}.${signatureBase64}`;

    } catch (error) {
      console.error('❌ Error creando JWT:', error);
      throw new Error(`Error creando JWT: ${error.message}`);
    }
  }

  /**
   * Importar clave privada para firmar
   */
  async importPrivateKey(privateKeyPem) {
    try {
      // Limpiar la clave privada
      const privateKeyCleaned = privateKeyPem
        .replace(/-----BEGIN PRIVATE KEY-----/g, '')
        .replace(/-----END PRIVATE KEY-----/g, '')
        .replace(/\n/g, '')
        .replace(/\r/g, '');

      // Convertir de base64 a ArrayBuffer
      const privateKeyBuffer = Uint8Array.from(atob(privateKeyCleaned), c => c.charCodeAt(0));

      // Importar la clave
      const privateKey = await crypto.subtle.importKey(
        'pkcs8',
        privateKeyBuffer,
        {
          name: 'RSASSA-PKCS1-v1_5',
          hash: 'SHA-256'
        },
        false,
        ['sign']
      );

      return privateKey;

    } catch (error) {
      console.error('❌ Error importando clave privada:', error);
      throw new Error(`Error importando clave privada: ${error.message}`);
    }
  }

  /**
   * Corregir conteo usando Service Account
   */
  async corregirConteo(conteo, nuevaCantidad, usuario) {
    try {
      console.log('📝 Corrección usando Service Account...');
      
      // Generar token de acceso
      const accessToken = await this.generateAccessToken();
      
      // Obtener todos los datos para encontrar la fila
      const allData = await this.obtenerTodosLosDatos(accessToken);
      const rowIndex = this.encontrarFilaPorNumero(allData, conteo.numero);
      
      if (rowIndex === -1) {
        throw new Error(`No se encontró la fila con número ${conteo.numero}`);
      }

      // Actualizar la fila específica
      const resultado = await this.actualizarFila(accessToken, rowIndex, conteo, nuevaCantidad, usuario);
      
      console.log('✅ Corrección vía Service Account exitosa');
      return {
        success: true,
        method: 'Service Account',
        rowUpdated: rowIndex,
        data: resultado
      };

    } catch (error) {
      console.error('❌ Error en corrección vía Service Account:', error);
      return {
        success: false,
        method: 'Service Account',
        error: error.message
      };
    }
  }

  /**
   * Obtener todos los datos de la hoja
   */
  async obtenerTodosLosDatos(accessToken) {
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${this.spreadsheetId}/values/${this.sheetName}`;
    
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    if (!data.values || data.values.length === 0) {
      throw new Error('No hay datos en la hoja');
    }
    
    return data.values;
  }

  /**
   * Encontrar el índice de una fila por número
   */
  encontrarFilaPorNumero(data, numero) {
    for (let i = 1; i < data.length; i++) { // Empezar desde la fila 2 (índice 1)
      if (data[i][0] === numero) {
        return i + 1; // +1 porque las filas en Google Sheets empiezan en 1
      }
    }
    return -1;
  }

  /**
   * Actualizar una fila específica
   */
  async actualizarFila(accessToken, rowIndex, conteo, nuevaCantidad, usuario) {
    const range = `${this.sheetName}!A${rowIndex}:J${rowIndex}`;
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${this.spreadsheetId}/values/${range}?valueInputOption=USER_ENTERED`;
    
    const rowData = [
      conteo.numero || '',
      conteo.almacen || '',
      conteo.area || '',
      conteo.lote || '',
      conteo.ean || '',
      conteo.descripcion || '',
      nuevaCantidad,
      usuario,
      new Date().toLocaleString(),
      'Corregido' // Estado claramente definido como "Corregido"
    ];
    
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [rowData]
      })
    });
    
    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${response.statusText}`);
    }
    
    const result = await response.json();
    console.log(`✅ Fila ${rowIndex} actualizada exitosamente`);
    
    return result;
  }

  /**
   * Verificar que la corrección se aplicó
   */
  async verificarCorreccion(conteo, nuevaCantidad) {
    try {
      console.log('🔍 Verificando corrección con Service Account...');
      
      const accessToken = await this.generateAccessToken();
      const data = await this.obtenerTodosLosDatos(accessToken);
      const rowIndex = this.encontrarFilaPorNumero(data, conteo.numero);
      
      if (rowIndex === -1) {
        return {
          success: false,
          mensaje: 'No se encontró la fila en la base de datos'
        };
      }
      
      const cantidadEnBase = parseInt(data[rowIndex - 1][6]); // Columna CANTIDAD
      const cantidadEsperada = parseInt(nuevaCantidad);
      
      if (cantidadEnBase === cantidadEsperada) {
        console.log('✅ Verificación exitosa: La base de datos se actualizó correctamente');
        return {
          success: true,
          cantidadEnBase: cantidadEnBase,
          cantidadEsperada: cantidadEsperada,
          mensaje: 'La corrección se aplicó correctamente en la base de datos'
        };
      } else {
        console.log(`❌ Verificación falló: Base=${cantidadEnBase}, Esperada=${cantidadEsperada}`);
        return {
          success: false,
          cantidadEnBase: cantidadEnBase,
          cantidadEsperada: cantidadEsperada,
          mensaje: 'La corrección no se aplicó en la base de datos'
        };
      }
      
    } catch (error) {
      console.error('❌ Error verificando corrección:', error);
      return {
        success: false,
        error: error.message,
        mensaje: 'No se pudo verificar la corrección'
      };
    }
  }
}

export default ServiceAccountCorreccionService;
