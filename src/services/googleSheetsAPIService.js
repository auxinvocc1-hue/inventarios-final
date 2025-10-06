// Servicio de corrección usando Google Sheets API directamente
class GoogleSheetsAPIService {
  constructor() {
    this.spreadsheetId = '1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I';
    this.sheetName = 'Inventario';
    this.apiKey = null; // Se configurará dinámicamente
  }

  /**
   * Método 1: Corrección usando API Key (más simple)
   */
  async corregirConApiKey(conteo, nuevaCantidad, usuario) {
    try {
      console.log('📝 Método API: Corrección usando Google Sheets API...');
      
      // Intentar obtener API Key desde variables de entorno o configuración
      const apiKey = this.getApiKey();
      if (!apiKey) {
        throw new Error('API Key no configurada');
      }

      // Paso 1: Obtener todos los datos para encontrar la fila
      const allData = await this.obtenerTodosLosDatos(apiKey);
      const rowIndex = this.encontrarFilaPorNumero(allData, conteo.numero);
      
      if (rowIndex === -1) {
        throw new Error(`No se encontró la fila con número ${conteo.numero}`);
      }

      // Paso 2: Actualizar la fila específica
      const resultado = await this.actualizarFila(apiKey, rowIndex, conteo, nuevaCantidad, usuario);
      
      console.log('✅ Corrección vía API exitosa');
      return {
        success: true,
        method: 'Google Sheets API',
        rowUpdated: rowIndex,
        data: resultado
      };

    } catch (error) {
      console.error('❌ Error en corrección vía API:', error);
      return {
        success: false,
        method: 'Google Sheets API',
        error: error.message
      };
    }
  }

  /**
   * Método 2: Corrección usando OAuth2 (más seguro)
   */
  async corregirConOAuth2(conteo, nuevaCantidad, usuario) {
    try {
      console.log('📝 Método OAuth2: Corrección usando autenticación OAuth2...');
      
      // Para OAuth2 necesitaríamos implementar el flujo completo
      // Por ahora lo marcamos como no disponible
      throw new Error('OAuth2 no implementado - usar API Key');
      
    } catch (error) {
      console.log('⚠️ Método OAuth2 no disponible:', error.message);
      return {
        success: false,
        method: 'OAuth2',
        error: error.message
      };
    }
  }

  /**
   * Método 3: Corrección usando Service Account (para servidor)
   */
  async corregirConServiceAccount(conteo, nuevaCantidad, usuario) {
    try {
      console.log('📝 Método Service Account: Corrección usando Service Account...');
      
      // Service Account no funciona en browser
      throw new Error('Service Account no disponible en browser');
      
    } catch (error) {
      console.log('⚠️ Método Service Account no disponible:', error.message);
      return {
        success: false,
        method: 'Service Account',
        error: error.message
      };
    }
  }

  /**
   * Método principal: Intenta múltiples estrategias de API
   */
  async corregirConteo(conteo, nuevaCantidad, usuario) {
    console.log('🚀 Iniciando corrección con Google Sheets API...');
    
    // Intentar método 1: API Key
    let resultado = await this.corregirConApiKey(conteo, nuevaCantidad, usuario);
    if (resultado.success) {
      return resultado;
    }
    
    // Intentar método 2: OAuth2
    resultado = await this.corregirConOAuth2(conteo, nuevaCantidad, usuario);
    if (resultado.success) {
      return resultado;
    }
    
    // Intentar método 3: Service Account
    resultado = await this.corregirConServiceAccount(conteo, nuevaCantidad, usuario);
    if (resultado.success) {
      return resultado;
    }
    
    // Si todos fallan
    console.error('❌ Todos los métodos de API fallaron');
    return {
      success: false,
      error: 'No se pudo actualizar usando ningún método de API',
      mensaje: 'Configura una API Key de Google Sheets para habilitar correcciones automáticas'
    };
  }

  /**
   * Obtener API Key desde configuración
   */
  getApiKey() {
    // Intentar desde variables de entorno
    if (import.meta.env.VITE_GOOGLE_API_KEY) {
      return import.meta.env.VITE_GOOGLE_API_KEY;
    }
    
    // Intentar desde localStorage (para configuración manual)
    const storedApiKey = localStorage.getItem('google_sheets_api_key');
    if (storedApiKey) {
      return storedApiKey;
    }
    
    return null;
  }

  /**
   * Configurar API Key manualmente
   */
  configurarApiKey(apiKey) {
    localStorage.setItem('google_sheets_api_key', apiKey);
    this.apiKey = apiKey;
    console.log('✅ API Key configurada');
  }

  /**
   * Obtener todos los datos de la hoja
   */
  async obtenerTodosLosDatos(apiKey) {
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${this.spreadsheetId}/values/${this.sheetName}?key=${apiKey}`;
    
    const response = await fetch(url);
    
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
  async actualizarFila(apiKey, rowIndex, conteo, nuevaCantidad, usuario) {
    const range = `${this.sheetName}!A${rowIndex}:J${rowIndex}`;
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${this.spreadsheetId}/values/${range}?valueInputOption=USER_ENTERED&key=${apiKey}`;
    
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
      'Corregido'
    ];
    
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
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
      console.log('🔍 Verificando corrección con API...');
      
      const apiKey = this.getApiKey();
      if (!apiKey) {
        throw new Error('API Key no configurada para verificación');
      }
      
      const data = await this.obtenerTodosLosDatos(apiKey);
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

export default GoogleSheetsAPIService;


