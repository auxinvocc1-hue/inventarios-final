// Servicio para Google Sheets usando fetch directamente (sin googleapis)
class GoogleSheetsFetchService {
  constructor() {
    // Temporalmente hardcodeado para probar conexión
    this.spreadsheetId = '1fMIzOTRqZlN_qUWPVNwkZnaoNwrNv6gpbxmghd50n-I';
    this.baseUrl = 'https://sheets.googleapis.com/v4/spreadsheets';
    this.accessToken = null;
  }

  // Obtener token de acceso usando Service Account
  async getAccessToken() {
    try {
      console.log('🔑 Iniciando proceso de autenticación...');
      
      console.log('🔍 DEBUG - Usando credenciales hardcodeadas para prueba');
      
      // Credenciales hardcodeadas temporalmente para probar conexión
      const credentials = {
        type: 'service_account',
        project_id: 'atlantean-theme-443114-n6',
        private_key_id: '70e4e11b377969812a3e3458038b625d098aa863',
        private_key: `-----BEGIN PRIVATE KEY-----
MIIEuwIBADANBgkqhkiG9w0BAQEFAASCBKUwggShAgEAAoIBAQC/GNwzBk6ps0Kd
0t6GvaWzkpnSWsgCzPHQiLSkmHBEvzazjBlbfxOJyOKjOWfaWCHptZHAH8lWQUlx
ujqPRJ7plhwupyYvUj78piQrVvvjKJ9zsH1mKyPmIgABIoNJxJ5qfPQkzUP0jpcM
o7g0rS1YdaRbpSG7f3zP5pd7jotNoMNXm9PjmyzrrJArH3cuTC8/ruh1XOcaCivq
zc4DSVmWkiLTl8Hbq3Druc4/wJMtfYN6yKTMAvTywcfl4Ea3raG2cbBMxoLyK2RG
MaLhSo2Rr4FLc10wR9XK0+suZ3JGqmNoyYAuFFsWcT+/csozP6eg/W4t+MtE+BND
vQfaY0FdAgMBAAECgf8QB623g8IEzbXndpttkou6yhfnX++gu9FN/ZVOwph7zxQA
MYI88gi549TrL72yDofjtUA9RIOYoYLF0p0VFBGg+2xf7MjKAQqTo0I3Fkm7Ihm/
7TBynATa1xO0Jg6u7nG0hl0SN2ElrNQaumW6SENbxuMBtsbOxjHQtYCsDdM7ob2g
gbXyKhH4oPmcIuYG4LFET9bbEJGfAbT3PCx8HsMDwmyjsNK2GlpoAaJqOpSZKr6g
4CvrhrfQOCQCWe+lYDUvE5aF8X39SBaZsAPL3+xLfcscuwysYjyhb+RfmDseHdb0
rt8ir90NIULLwV0f2R24C9SFWDuSpvHlZ8CyfjECgYEA+h4Hc2NUNnJvyiwMTz+2
MZ+/KuX4oqpWqqaGW2myTIb4LINdM17fCZi3lSIgNeZu6LtGPP68DK4CGlHicMUW
Lb+LnVVAk7HRSAiPqpg3dsQDUNFV07pMsbTYIVmZTu5aK/GjuuoxvZ6cMcQyhvEk
KZG2Znzj5t+hL7ykSA4bP7ECgYEAw5d3jxC7j9TO15+su6XA24z3gKXqi01TxKEv
to33R7/q8JCYYo/+YrjupZoYUgj6MIQGXcxNFFYU7RFjQU/tCE8T0CA5xsMHE39+
u/btuHrmcIxmrUnFRVh0zSuQS6ksUISnjBTtjg8VXEQNVgMRwgW9p71WXzlnWWKz
X66/E20CgYBr1UyDC/z/qGDX+huogyBqzqOdvB5xCx1oX3knqi8r3TjcABrLjgh8
27Gyg079zgZdIniKzYyHrvHLJSiKU/5W5PEteNbplk1TUBWYiB+C+ckwK8BkEzsD
lqNj5Xw6Unrf3UMoz9V4GgzfS+Y41Xgwz9ii4Q9kt1+H9D2jrylCUQKBgE9RUHHb
FkToxwzYOwNJ36DpVMF+B1SAglT+DMxaXApjwNHXwYRO4pmEZ3sOt4glDdi44aAO
Jr/1fLz6zSaCVByHfQBs4SFCm88DaBCvvY2PgX3o4gaqIO7TRWKipPyZ2Ve5w/xh
zEhMw5vMGSBlVEE7dMLeXHV3YPr1tMo7ok8tAoGBAMatsWPC3YZ8zJsgPYj2Jbk7
Ij0EGiNVTygOKGtEx7TdMmogID1+qZ8MBWeGq1jHqQ3ksj+qZuj6dFTFanG9tpk1
kO3pA1/i64cN76Kr+dKkS+PnmybEZOOMKwLuS8Z2Wo3S9cp3Ph81fhurYNHQ2tux
tZESL6xc56l1dLPvvhzO
-----END PRIVATE KEY-----`,
        client_email: 'inventarios-service@atlantean-theme-443114-n6.iam.gserviceaccount.com',
        client_id: '117368737621758046537',
        auth_uri: 'https://accounts.google.com/o/oauth2/auth',
        token_uri: 'https://oauth2.googleapis.com/token',
        auth_provider_x509_cert_url: 'https://www.googleapis.com/oauth2/v1/certs',
        client_x509_cert_url: 'https://www.googleapis.com/robot/v1/metadata/x509/inventarios-service%40atlantean-theme-443114-n6.iam.gserviceaccount.com',
        universe_domain: 'googleapis.com'
      };

      // Crear JWT para obtener access token
      const now = Math.floor(Date.now() / 1000);
      const header = {
        alg: 'RS256',
        typ: 'JWT'
      };

      const payload = {
        iss: credentials.client_email,
        scope: 'https://www.googleapis.com/auth/spreadsheets',
        aud: credentials.token_uri,
        iat: now,
        exp: now + 3600
      };

      // Crear JWT usando Web Crypto API
      console.log('🔐 Creando JWT...');
      const jwt = await this.createJWT(header, payload, credentials.private_key);
      console.log('✅ JWT creado exitosamente');
      
      console.log('🌐 Enviando solicitud a Google OAuth...');
      const response = await fetch(credentials.token_uri, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
          assertion: jwt
        })
      });

      console.log('📡 Respuesta de Google OAuth:', response.status, response.statusText);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Error en respuesta OAuth:', errorText);
        throw new Error(`OAuth Error ${response.status}: ${errorText}`);
      }

      const tokenData = await response.json();
      console.log('✅ Token de acceso obtenido');
      
      if (!tokenData.access_token) {
        console.error('❌ No se recibió access_token:', tokenData);
        throw new Error('No se recibió access_token en la respuesta');
      }
      
      this.accessToken = tokenData.access_token;
      return this.accessToken;

    } catch (error) {
      console.error('Error obteniendo access token:', error);
      throw error;
    }
  }

  // Crear JWT usando Web Crypto API
  async createJWT(header, payload, privateKeyPem) {
    try {
      // Codificar header y payload
      const encodedHeader = btoa(JSON.stringify(header));
      const encodedPayload = btoa(JSON.stringify(payload));
      
      // Crear el mensaje a firmar
      const message = `${encodedHeader}.${encodedPayload}`;
      
      // Convertir la clave privada PEM a formato Web Crypto
      const privateKey = await this.pemToWebCryptoKey(privateKeyPem);
      
      // Firmar el mensaje
      const signature = await crypto.subtle.sign(
        'RSASSA-PKCS1-v1_5',
        privateKey,
        new TextEncoder().encode(message)
      );
      
      // Convertir la firma a base64url
      const encodedSignature = btoa(String.fromCharCode(...new Uint8Array(signature)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
      
      return `${message}.${encodedSignature}`;
    } catch (error) {
      console.error('Error creando JWT:', error);
      throw error;
    }
  }

  // Convertir clave privada PEM a Web Crypto Key
  async pemToWebCryptoKey(pemKey) {
    try {
      // Remover headers y footers del PEM
      const pemContents = pemKey
        .replace(/-----BEGIN PRIVATE KEY-----/, '')
        .replace(/-----END PRIVATE KEY-----/, '')
        .replace(/\s/g, '');
      
      // Decodificar base64
      const binaryDer = atob(pemContents);
      const keyData = new Uint8Array(binaryDer.length);
      for (let i = 0; i < binaryDer.length; i++) {
        keyData[i] = binaryDer.charCodeAt(i);
      }
      
      // Importar la clave
      return await crypto.subtle.importKey(
        'pkcs8',
        keyData,
        {
          name: 'RSASSA-PKCS1-v1_5',
          hash: 'SHA-256'
        },
        false,
        ['sign']
      );
    } catch (error) {
      console.error('Error convirtiendo clave PEM:', error);
      throw error;
    }
  }

  // Obtener datos del Google Sheet
  async getSheetData(range = 'Inventario!A:I') {
    try {
      if (!this.accessToken) {
        await this.getAccessToken();
      }

      const url = `${this.baseUrl}/${this.spreadsheetId}/values/${range}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return this.parseSheetData(data.values || []);

    } catch (error) {
      console.error('Error obteniendo datos del Google Sheet:', error);
      throw error;
    }
  }

  // Convertir datos del sheet a objetos
  parseSheetData(rows) {
    if (!rows || rows.length === 0) return [];

    const headers = rows[0];
    const dataRows = rows.slice(1);

    return dataRows.map((row, index) => {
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

  // Escribir corrección en Google Sheet
  async escribirCorreccion(conteoOriginal, nuevaCantidad, usuarioCorreccion) {
    try {
      if (!this.accessToken) {
        await this.getAccessToken();
      }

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

      const url = `${this.baseUrl}/${this.spreadsheetId}/values/Inventario!A:I:append?valueInputOption=RAW`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          values: values
        })
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      return {
        success: true,
        correccion: correccion,
        mensaje: `Corrección aplicada: ${conteoOriginal.descripcion} - Cantidad: ${conteoOriginal.cantidad} → ${nuevaCantidad}`
      };

    } catch (error) {
      console.error('Error escribiendo corrección:', error);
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
      console.log('📋 Obteniendo información del sheet...');
      console.log('🆔 Sheet ID:', this.spreadsheetId);
      
      if (!this.accessToken) {
        console.log('🔑 Obteniendo token de acceso...');
        await this.getAccessToken();
      }

      const url = `${this.baseUrl}/${this.spreadsheetId}`;
      console.log('🌐 URL:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('📡 Respuesta del Sheet:', response.status, response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Error obteniendo info del sheet:', errorText);
        throw new Error(`Sheet Error ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Información del sheet obtenida:', data);
      
      return {
        title: data.properties?.title || 'Sin título',
        sheets: data.sheets?.map(sheet => ({
          title: sheet.properties?.title || 'Sin nombre',
          sheetId: sheet.properties?.sheetId || 0,
          rowCount: sheet.properties?.gridProperties?.rowCount || 0,
          columnCount: sheet.properties?.gridProperties?.columnCount || 0
        })) || []
      };

    } catch (error) {
      console.error('Error obteniendo información del sheet:', error);
      return null;
    }
  }

  // Probar conexión con Google Sheets
  async testConnection() {
    try {
      console.log('🔍 Probando conexión con Google Sheets...');
      
      // Obtener información del sheet
      const sheetInfo = await this.getSheetInfo();
      if (!sheetInfo) {
        throw new Error('No se pudo obtener información del sheet');
      }

      console.log('✅ Conexión exitosa!');
      console.log(`📋 Título del Sheet: ${sheetInfo.title}`);
      console.log(`📄 Hojas disponibles: ${sheetInfo.sheets.map(s => s.title).join(', ')}`);

      // Probar obtener datos
      const data = await this.getSheetData();
      console.log(`📊 Datos obtenidos: ${data.length} filas`);

      return {
        success: true,
        sheetInfo,
        dataCount: data.length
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

export default new GoogleSheetsFetchService();
