// Servicio de corrección directa - Método alternativo más simple
class CorreccionDirectaService {
  constructor() {
    this.spreadsheetId = '1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I';
    this.sheetName = 'Inventario';
  }

  /**
   * Método 1: Corrección vía Google Apps Script (más confiable)
   */
  async corregirViaScript(conteo, nuevaCantidad, usuario) {
    try {
      console.log('📝 Método 1: Corrección vía Google Apps Script...');
      
      const correccionData = {
        numero: conteo.numero,
        almacen: conteo.almacen || '',
        area: conteo.area || '',
        lote: conteo.lote || '',
        ean: conteo.ean || '',
        descripcion: conteo.descripcion || '',
        cantidad: parseInt(nuevaCantidad),
        usuario: usuario,
        fechaHora: new Date().toLocaleString(),
        estado: 'Corregido'
      };

      // Usar el script que ya tienes funcionando
      const scriptUrl = 'https://script.google.com/macros/s/AKfycbzhK5GiiIOIDGhigpehB754v1rLP_1OVRJDGTJd0UkdrVg9ALlcjEYHY3RwzYm_isMt/exec';
      
      const response = await fetch(scriptUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'updateCorrection',
          data: correccionData
        })
      });

      if (!response.ok) {
        throw new Error(`Error HTTP: ${response.status}`);
      }

      const result = await response.json();
      console.log('✅ Respuesta del script:', result);
      
      // Verificar que la respuesta indica éxito real
      if (result.success && result.rowUpdated) {
        console.log('✅ Corrección vía script exitosa - Base de datos actualizada');
        return {
          success: true,
          method: 'Google Apps Script',
          data: correccionData,
          result: result,
          rowUpdated: result.rowUpdated
        };
      } else {
        throw new Error(`Script no actualizó la base de datos: ${result.message || 'Error desconocido'}`);
      }

    } catch (error) {
      console.error('❌ Error en corrección vía script:', error);
      return {
        success: false,
        method: 'Google Apps Script',
        error: error.message
      };
    }
  }

  /**
   * Método 2: Corrección vía API de Google Sheets (directo)
   */
  async corregirViaAPI(conteo, nuevaCantidad, usuario) {
    try {
      console.log('📝 Método 2: Corrección vía API directa...');
      
      // Este método requiere API Key, por ahora lo marcamos como no disponible
      throw new Error('API Key no configurada - usando método alternativo');
      
    } catch (error) {
      console.log('⚠️ Método API no disponible:', error.message);
      return {
        success: false,
        method: 'Google Sheets API',
        error: error.message
      };
    }
  }

  /**
   * Método 3: Corrección simulada + actualización local (fallback)
   */
  async corregirSimulada(conteo, nuevaCantidad, usuario) {
    try {
      console.log('📝 Método 3: Corrección simulada (para testing)...');
      
      const correccionData = {
        ...conteo,
        cantidad: parseInt(nuevaCantidad),
        usuario: usuario,
        fechaHora: new Date().toLocaleString(),
        estado: 'Corregido (Simulado)',
        cantidadAnterior: conteo.cantidad,
        usuarioOriginal: conteo.usuario
      };

      // Simular delay de red
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      console.log('✅ Corrección simulada exitosa');
      
      return {
        success: true,
        method: 'Simulado',
        data: correccionData,
        warning: 'Esta es una corrección simulada para testing'
      };

    } catch (error) {
      console.error('❌ Error en corrección simulada:', error);
      return {
        success: false,
        method: 'Simulado',
        error: error.message
      };
    }
  }

  /**
   * Método principal: SOLO actualiza si la base de datos cambió realmente
   */
  async corregirConteo(conteo, nuevaCantidad, usuario) {
    console.log('🚀 Iniciando corrección - SOLO si se actualiza la base de datos...');
    
    // Intentar método 1: Google Apps Script (REAL)
    let resultado = await this.corregirViaScript(conteo, nuevaCantidad, usuario);
    if (resultado.success) {
      console.log('✅ Base de datos actualizada exitosamente via Google Apps Script');
      return resultado;
    }
    
    // Intentar método 2: API directa (REAL)
    resultado = await this.corregirViaAPI(conteo, nuevaCantidad, usuario);
    if (resultado.success) {
      console.log('✅ Base de datos actualizada exitosamente via API');
      return resultado;
    }
    
    // NO usar método simulado - si no se puede actualizar la base, NO actualizar nada
    console.error('❌ NO SE PUDO ACTUALIZAR LA BASE DE DATOS - No se actualizará la interfaz');
    return {
      success: false,
      error: 'No se pudo actualizar la base de datos',
      mensaje: 'La corrección no se aplicó porque no se pudo actualizar Google Sheets'
    };
  }

  /**
   * Verificar que la corrección se aplicó realmente en la base de datos
   */
  async verificarCorreccion(conteo, nuevaCantidad) {
    try {
      console.log('🔍 Verificando que la corrección se aplicó en la base de datos...');
      
      // Obtener datos frescos de la hoja
      const response = await fetch(`https://docs.google.com/spreadsheets/d/${this.spreadsheetId}/export?format=csv&gid=0`);
      const csvText = await response.text();
      
      // Parsear CSV
      const lines = csvText.split('\n').filter(line => line.trim().length > 0);
      const rows = lines.map(line => {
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
      
      // Buscar la fila específica
      for (let i = 1; i < rows.length; i++) {
        if (rows[i][0] === conteo.numero) {
          const cantidadEnBase = parseInt(rows[i][6]); // Columna CANTIDAD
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
        }
      }
      
      console.log('❌ No se encontró la fila en la base de datos');
      return {
        success: false,
        mensaje: 'No se encontró la fila en la base de datos'
      };
      
    } catch (error) {
      console.error('❌ Error verificando corrección:', error);
      return {
        success: false,
        error: error.message,
        mensaje: 'No se pudo verificar la corrección'
      };
    }
  }

  /**
   * Método de corrección manual (para casos especiales)
   */
  async corregirManual(conteo, nuevaCantidad, usuario) {
    console.log('📝 Método manual: Creando instrucciones para corrección...');
    
    const instrucciones = {
      success: false,
      method: 'Manual',
      instrucciones: [
        `1. Abre tu hoja de Google Sheets: https://docs.google.com/spreadsheets/d/${this.spreadsheetId}/edit`,
        `2. Busca la fila con número: ${conteo.numero}`,
        `3. Cambia la cantidad de ${conteo.cantidad} a ${nuevaCantidad}`,
        `4. Cambia el usuario a: ${usuario}`,
        `5. Cambia el estado a: Corregido`,
        `6. Guarda los cambios`
      ],
      datos: {
        numero: conteo.numero,
        cantidadAnterior: conteo.cantidad,
        cantidadNueva: nuevaCantidad,
        usuario: usuario,
        fechaHora: new Date().toLocaleString()
      }
    };
    
    return instrucciones;
  }
}

export default CorreccionDirectaService;
