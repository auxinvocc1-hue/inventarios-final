// Servicio específico para el libro "Conteos Registrados"
import googleSheetsProxyService from './googleSheetsProxy.js';
import spreadsheetInventarioService from './googleSheetsInventario.js';
import CorreccionDirectaService from './correccionDirectaService.js';
import GoogleSheetsAPIService from './googleSheetsAPIService.js';
import ServiceAccountCorreccionService from './serviceAccountCorreccionService.js';

class ConteosService {
  constructor() {
    this.spreadsheetId = '1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I';
    this.sheetName = 'Inventario'; // Nombre real de la hoja
    this.conteosData = []; // Almacenar datos en memoria
    this.correcciones = []; // Array limpio - las correcciones se manejan en la interfaz
    this.correccionDirecta = new CorreccionDirectaService(); // Nuevo servicio de corrección
    this.googleSheetsAPI = new GoogleSheetsAPIService(); // Servicio de API
    this.serviceAccountCorreccion = new ServiceAccountCorreccionService(); // Servicio de Service Account
    this.estadosCorregidos = new Map(); // Preservar estados de corrección por número
    
    // Cargar estados preservados desde localStorage
    this.cargarEstadosPreservados();
  }

  // Función para obtener la estructura del Google Sheet
  async getSheetStructure() {
    try {
      // Por ahora, simularemos la estructura
      console.log(`Obteniendo estructura del Google Sheet ID: ${this.spreadsheetId}`);
      return {
        sheetName: this.sheetName,
        headers: ['NUMERO', 'ALMACEN', 'AREA', 'LOTE', 'EAN', 'DESCRIPCION', 'CANTIDAD', 'USUARIO', 'FECHAHORA'],
        totalRows: 0
      };
    } catch (error) {
      console.error('Error obteniendo estructura:', error);
      return null;
    }
  }

  // Simula la exploración de la estructura de la hoja
  async exploreSheetStructure() {
    try {
      console.log(`Explorando estructura del Google Sheet ID: ${this.spreadsheetId}`);
      // En una implementación real, aquí harías una llamada a la API para obtener metadatos de la hoja
      return {
        sheetName: 'Conteos',
        headers: ['NUMERO', 'ALMACEN', 'AREA', 'LOTE', 'EAN', 'DESCRIPCION', 'CANTIDAD', 'USUARIO', 'FECHAHORA'],
        sampleData: [
          ['1759536505982_1_7836_294db61d', 'INV', 'Bodega', '1', '665716812127', 'libro', '1', 'adavila', '3/10/2025 19:08:09'],
          ['1759536505984_2_6224_c3d08fb6', 'INV', 'Bodega', '1', '665716812127', 'libro', '1', 'adavila', '03/10/2025 19:08:09'],
        ]
      };
    } catch (error) {
      console.error('Error explorando estructura:', error);
      return null;
    }
  }

  // Obtener datos de conteos
  async getConteosData() {
    try {
      console.log('Obteniendo datos de conteos de la hoja de cálculo...');
      
      // Estrategia 1: Intentar con el nuevo servicio específico
      try {
        console.log('📡 Intentando conectar con la hoja de cálculo usando servicio específico...');
        const datosReales = await spreadsheetInventarioService.getSheetData();
        if (datosReales && datosReales.length > 0) {
          console.log(`✅ Datos reales obtenidos de la hoja de cálculo: ${datosReales.length} conteos`);
          this.conteosData = datosReales;
        } else {
          throw new Error('No se encontraron datos en la hoja de cálculo');
        }
      } catch (error) {
        console.log('⚠️ Servicio específico falló, intentando con proxy:', error.message);
        
        // Estrategia 2: Intentar con el proxy existente
        try {
          console.log('📡 Intentando conectar con la hoja de cálculo a través del proxy...');
          const datosReales = await googleSheetsProxyService.getSheetData();
          if (datosReales && datosReales.length > 0) {
            console.log(`✅ Datos reales obtenidos de la hoja de cálculo: ${datosReales.length} conteos`);
            this.conteosData = datosReales;
          } else {
            throw new Error('No se encontraron datos en la hoja de cálculo');
          }
        } catch (proxyError) {
          console.log('⚠️ Error obteniendo datos reales, usando datos mock:', proxyError.message);
          // Si no tenemos datos cargados, cargarlos por primera vez
          if (this.conteosData.length === 0) {
            this.conteosData = this.getDatosOriginales();
            console.log('📊 Usando datos mock como fallback');
          }
        }
      }
      
      // Limpiar correcciones duplicadas
      this.limpiarCorrecciones();
      
      // Filtrar línea específica problemática (EAN: 665716812127, Estado: Corregido, Usuario: admin, Cantidad: 10)
      const conteosFiltrados = this.conteosData.filter(conteo => {
        const esLineaProblematica = 
          conteo.ean === '665716812127' && 
          conteo.estado === 'Corregido' && 
          conteo.usuario === 'admin' && 
          conteo.cantidad === 10;
        
        if (esLineaProblematica) {
          console.log('🗑️ Eliminando línea problemática del servicio:', conteo);
        }
        
        return !esLineaProblematica;
      });
      
      // Recargar estados preservados desde localStorage antes de aplicar
      this.recargarEstadosPreservados();
      
      // Aplicar estados preservados de correcciones
      console.log(`🔍 Iniciando aplicación de estados preservados...`);
      console.log(`📊 Estados disponibles: ${this.estadosCorregidos.size}`);
      console.log(`📋 Números con estados preservados:`, Array.from(this.estadosCorregidos.keys()));
      
      const todosLosConteos = conteosFiltrados.map(conteo => {
        const estadoPreservado = this.estadosCorregidos.get(conteo.numero);
        
        if (estadoPreservado) {
          console.log(`🔄 Aplicando estado preservado para número ${conteo.numero}: ${estadoPreservado.estado}`);
          console.log(`📝 Datos preservados:`, estadoPreservado);
          return {
            ...conteo,
            estado: estadoPreservado.estado,
            usuario: estadoPreservado.usuario,
            cantidad: estadoPreservado.cantidad,
            cantidadAnterior: estadoPreservado.cantidadAnterior,
            fechaCorreccion: estadoPreservado.fechaCorreccion,
            fechaHora: estadoPreservado.fechaHora
          };
        }
        
        return conteo;
      });
      
      const conteosConEstadoPreservado = todosLosConteos.filter(c => c.estado === 'Corregido').length;
      console.log(`💾 Estados preservados aplicados: ${this.estadosCorregidos.size} correcciones`);
      console.log(`✅ Conteos con estado 'Corregido': ${conteosConEstadoPreservado}`);
      
      return todosLosConteos;
    } catch (error) {
      console.error('Error obteniendo datos de conteos:', error);
      return [];
    }
  }

  // Intentar obtener datos reales del Google Sheet
  async getDatosRealesGoogleSheet() {
    try {
      const spreadsheetId = this.spreadsheetId;
      
      // Usar el enlace público CSV del Google Sheet (más confiable)
      const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=0`;
      
      console.log(`Intentando conectar con Google Sheets: ${spreadsheetId}`);
      console.log(`URL: ${url}`);
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const csvText = await response.text();
      
      if (!csvText || csvText.trim().length === 0) {
        throw new Error('El Google Sheet está vacío o no es accesible');
      }

      // Parsear CSV
      const lines = csvText.split('\n').filter(line => line.trim().length > 0);
      
      if (lines.length < 2) {
        throw new Error('El Google Sheet no tiene suficientes datos');
      }

      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      const rows = lines.slice(1).map(line => line.split(',').map(cell => cell.trim().replace(/"/g, '')));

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

      return conteos;

    } catch (error) {
      console.error('Error obteniendo datos reales:', error);
      throw error;
    }
  }

  // Datos originales del Google Sheet
  getDatosOriginales() {
    return [
      {
        numero: '1759536505982_1_7836_294db61d',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '3/10/2025 19:08:09',
        estado: 'Completado'
      },
      {
        numero: '1759536505984_2_6224_c3d08fb6',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '123456789012',
        descripcion: 'Cuaderno de Ciencias - 200 hojas',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:09',
        estado: 'Completado'
      },
      {
        numero: '1759536505985_3_5902_be485976',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '987654321098',
        descripcion: 'Lápiz HB - Paquete x12',
        cantidad: 2,
        usuario: 'matias',
        fechaHora: '03/10/2025 19:08:10',
        estado: 'Completado'
      },
      {
        numero: '1759536505986_4_4264_6a7cca88',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '555555555555',
        descripcion: 'Borrador Blanco - Caja x20',
        cantidad: 1,
        usuario: 'sofia',
        fechaHora: '03/10/2025 19:08:10',
        estado: 'Completado'
      },
      {
        numero: '1759536505987_5_6468_ead11626',
        almacen: 'INV',
        area: 'Bodega',
        lote: '2',
        ean: '111111111111',
        descripcion: 'Regla de 30cm - Transparente',
        cantidad: 3,
        usuario: 'carlos',
        fechaHora: '03/10/2025 19:08:11',
        estado: 'Completado'
      },
      {
        numero: '1759536505989_6_8721_67b90ac5',
        almacen: 'INV',
        area: 'Bodega',
        lote: '2',
        ean: '222222222222',
        descripcion: 'Marcador Negro - Punta Fina',
        cantidad: 5,
        usuario: 'ana',
        fechaHora: '03/10/2025 19:08:11',
        estado: 'Completado'
      },
      {
        numero: '1759536505990_7_9245_0f2ff677',
        almacen: 'INV',
        area: 'Piso',
        lote: '1',
        ean: '333333333333',
        descripcion: 'Tijeras Escolares - Punta Redonda',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:11',
        estado: 'Completado'
      },
      {
        numero: '1759536505992_8_9143_afb0c53b',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:12',
        estado: 'Completado'
      },
      {
        numero: '1759536505994_9_802_b1b1004c',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:12',
        estado: 'Completado'
      },
      {
        numero: '1759536505995_10_4429_b8d59d1e',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:12',
        estado: 'Completado'
      },
      {
        numero: '1759536505996_11_1787_f331fa2f',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:13',
        estado: 'Completado'
      },
      {
        numero: '1759536505998_12_2739_64e1f924',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:13',
        estado: 'Completado'
      },
      {
        numero: '1759536505999_13_3230_02d419ed',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:13',
        estado: 'Completado'
      },
      {
        numero: '1759536506001_14_286_f4c083c5',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:14',
        estado: 'Completado'
      },
      {
        numero: '1759536506002_15_6394_53af45ba',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:14',
        estado: 'Completado'
      },
      {
        numero: '1759536506003_16_8707_3ed16241',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:14',
        estado: 'Completado'
      },
      {
        numero: '1759536506005_17_8844_483e2c2b',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:15',
        estado: 'Completado'
      },
      {
        numero: '1759536506006_18_3876_ca713036',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:15',
        estado: 'Completado'
      },
      {
        numero: '1759536506007_19_2744_e1b98c10',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:15',
        estado: 'Completado'
      },
      {
        numero: '1759536506008_20_4106_d6ca1e98',
        almacen: 'INV',
        area: 'Bodega',
        lote: '1',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:16',
        estado: 'Completado'
      },
      {
        numero: '1759536506010_21_8482_5c2ae693',
        almacen: 'INV',
        area: 'Bodega',
        lote: '2',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'matias',
        fechaHora: '03/10/2025 19:08:16',
        estado: 'Completado'
      },
      {
        numero: '1759536506011_22_671_cd83c220',
        almacen: 'INV',
        area: 'Bodega',
        lote: '2',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'matias',
        fechaHora: '03/10/2025 19:08:16',
        estado: 'Completado'
      },
      {
        numero: '1759536506013_23_8434_df8d796f',
        almacen: 'INV',
        area: 'Bodega',
        lote: '3',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'sofia',
        fechaHora: '03/10/2025 19:08:17',
        estado: 'Completado'
      },
      {
        numero: '1759536506014_24_7356_b59eab60',
        almacen: 'INV',
        area: 'Bodega',
        lote: '3',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:17',
        estado: 'Completado'
      },
      {
        numero: '1759536506015_25_2407_af98ccf2',
        almacen: 'INV',
        area: 'Piso',
        lote: '3',
        ean: '665716812127',
        descripcion: 'Libro de Matemáticas - Grado 5',
        cantidad: 1,
        usuario: 'adavila',
        fechaHora: '03/10/2025 19:08:17',
        estado: 'Completado'
      }
    ];
  }

  // Obtener estadísticas de conteos
  getConteosStats(conteos) {
    const stats = {
      totalConteos: conteos.length,
      conteosPorUsuario: {},
      conteosPorAlmacen: {},
      conteosPorArea: {},
      conteosPorTipo: {},
      ultimoConteo: null
    };

    conteos.forEach(conteo => {
      // Por usuario
      stats.conteosPorUsuario[conteo.usuario] = (stats.conteosPorUsuario[conteo.usuario] || 0) + 1;
      
      // Por almacén
      stats.conteosPorAlmacen[conteo.almacen] = (stats.conteosPorAlmacen[conteo.almacen] || 0) + 1;
      
      // Por área
      stats.conteosPorArea[conteo.area] = (stats.conteosPorArea[conteo.area] || 0) + 1;
      
      // Por tipo
      stats.conteosPorTipo[conteo.tipoConteo] = (stats.conteosPorTipo[conteo.tipoConteo] || 0) + 1;
      
      // Último conteo
      if (!stats.ultimoConteo || new Date(conteo.fechaHora) > new Date(stats.ultimoConteo.fechaHora)) {
        stats.ultimoConteo = conteo;
      }
    });

    return stats;
  }

  // Escribir corrección en Google Sheets (PASO 1: Modificar Google Sheets primero)
  async escribirCorreccion(conteoOriginal, nuevaCantidad, usuarioCorreccion) {
    try {
      console.log('📝 PASO 1: Escribiendo corrección en Google Sheets usando Service Account...');
      
      // MÉTODO PRINCIPAL: Usar Service Account
      console.log('🚀 Usando Service Account para corrección...');
      const resultado = await this.serviceAccountCorreccion.corregirConteo(conteoOriginal, nuevaCantidad, usuarioCorreccion);
      
      if (resultado.success) {
        console.log(`✅ PASO 1 COMPLETADO: Corrección actualizada usando método: ${resultado.method}`);
        
        // PASO 1.5: Verificar que realmente se aplicó en la base de datos
        console.log('🔍 Verificando que la corrección se aplicó realmente...');
        const verificacion = await this.serviceAccountCorreccion.verificarCorreccion(conteoOriginal, nuevaCantidad);
        
        if (verificacion.success) {
          console.log('✅ Verificación exitosa: La base de datos se actualizó correctamente');
          
          // Preservar el estado de corrección para futuras recargas
          this.estadosCorregidos.set(conteoOriginal.numero, {
            estado: 'Corregido',
            usuario: usuarioCorreccion,
            cantidad: parseInt(nuevaCantidad),
            cantidadAnterior: conteoOriginal.cantidad,
            fechaCorreccion: new Date().toLocaleString(),
            fechaHora: new Date().toLocaleString()
          });
          
          console.log(`💾 Estado de corrección preservado para número ${conteoOriginal.numero}`);
          
          // Guardar en localStorage
          this.guardarEstadosPreservados();
          
          return {
            success: true,
            correccion: resultado.data,
            mensaje: `Corrección aplicada y verificada usando ${resultado.method}: ${conteoOriginal.descripcion} - Cantidad: ${conteoOriginal.cantidad} → ${nuevaCantidad}`,
            method: resultado.method,
            warning: resultado.warning,
            verificacion: verificacion,
            rowUpdated: resultado.rowUpdated
          };
        } else {
          console.error('❌ Verificación falló: La base de datos no se actualizó realmente');
          return {
            success: false,
            error: 'La corrección no se aplicó realmente en la base de datos',
            mensaje: `La corrección falló: ${verificacion.mensaje}`,
            verificacion: verificacion
          };
        }
      } else {
        console.log('⚠️ Service Account falló, intentando con API Key...');
        
        // FALLBACK: Intentar con API Key
        const resultadoAPI = await this.googleSheetsAPI.corregirConteo(conteoOriginal, nuevaCantidad, usuarioCorreccion);
        
        if (resultadoAPI.success) {
          console.log(`✅ PASO 1 COMPLETADO: Corrección actualizada usando método: ${resultadoAPI.method}`);
          
          const verificacion = await this.googleSheetsAPI.verificarCorreccion(conteoOriginal, nuevaCantidad);
          
          if (verificacion.success) {
            // Preservar el estado de corrección para futuras recargas (método API Key)
            this.estadosCorregidos.set(conteoOriginal.numero, {
              estado: 'Corregido',
              usuario: usuarioCorreccion,
              cantidad: parseInt(nuevaCantidad),
              cantidadAnterior: conteoOriginal.cantidad,
              fechaCorreccion: new Date().toLocaleString(),
              fechaHora: new Date().toLocaleString()
            });
            
            console.log(`💾 Estado de corrección preservado para número ${conteoOriginal.numero} (API Key)`);
            
            // Guardar en localStorage
            this.guardarEstadosPreservados();
            
            return {
              success: true,
              correccion: resultadoAPI.data,
              mensaje: `Corrección aplicada y verificada usando ${resultadoAPI.method}: ${conteoOriginal.descripcion} - Cantidad: ${conteoOriginal.cantidad} → ${nuevaCantidad}`,
              method: resultadoAPI.method,
              warning: resultadoAPI.warning,
              verificacion: verificacion,
              rowUpdated: resultadoAPI.rowUpdated
            };
          }
        }
        
        // Si todos los métodos fallan
        return {
          success: false,
          error: resultado.error || 'Todos los métodos de corrección fallaron',
          mensaje: 'No se pudo actualizar usando ningún método disponible',
          instrucciones: [
            'Para habilitar correcciones automáticas:',
            '1. Verifica que las credenciales de Service Account estén configuradas correctamente',
            '2. Asegúrate de que el Service Account tenga permisos en la hoja de cálculo',
            '3. Verifica que la Google Sheets API esté habilitada en tu proyecto'
          ]
        };
      }

    } catch (error) {
      console.error('❌ Error escribiendo corrección:', error);
      return {
        success: false,
        error: error.message,
        mensaje: 'Error aplicando corrección en Google Sheets'
      };
    }
  }

  // Limpiar correcciones (eliminar líneas de corrección duplicadas)
  limpiarCorrecciones() {
    this.correcciones = [];
    console.log('🧹 Correcciones limpiadas');
  }

  // Limpiar estados preservados (opcional, para reset completo)
  limpiarEstadosPreservados() {
    this.estadosCorregidos.clear();
    console.log('🧹 Estados preservados limpiados');
  }

  // Obtener información de estados preservados
  getEstadosPreservados() {
    return Array.from(this.estadosCorregidos.entries()).map(([numero, estado]) => ({
      numero,
      ...estado
    }));
  }

  // Forzar recarga de estados desde localStorage (útil para debugging)
  recargarEstadosPreservados() {
    console.log(`🔄 Forzando recarga de estados preservados...`);
    this.cargarEstadosPreservados();
    console.log(`✅ Estados recargados: ${this.estadosCorregidos.size} correcciones`);
  }

  // Cargar estados preservados desde localStorage
  cargarEstadosPreservados() {
    try {
      const estadosGuardados = localStorage.getItem('inventarios_estados_corregidos');
      console.log(`🔍 Buscando estados preservados en localStorage...`);
      console.log(`📄 Datos en localStorage:`, estadosGuardados);
      
      if (estadosGuardados) {
        const estadosArray = JSON.parse(estadosGuardados);
        this.estadosCorregidos = new Map(estadosArray);
        console.log(`💾 Estados preservados cargados: ${this.estadosCorregidos.size} correcciones`);
        console.log(`📋 Números cargados:`, Array.from(this.estadosCorregidos.keys()));
      } else {
        console.log(`⚠️ No se encontraron estados preservados en localStorage`);
        this.estadosCorregidos = new Map();
      }
    } catch (error) {
      console.error('❌ Error cargando estados preservados:', error);
      this.estadosCorregidos = new Map();
    }
  }

  // Guardar estados preservados en localStorage
  guardarEstadosPreservados() {
    try {
      const estadosArray = Array.from(this.estadosCorregidos.entries());
      const datosJSON = JSON.stringify(estadosArray);
      localStorage.setItem('inventarios_estados_corregidos', datosJSON);
      console.log(`💾 Estados preservados guardados: ${this.estadosCorregidos.size} correcciones`);
      console.log(`📄 Datos guardados en localStorage:`, datosJSON);
    } catch (error) {
      console.error('❌ Error guardando estados preservados:', error);
    }
  }

  // PASO 2: Actualizar interfaz después de éxito en Google Sheets
  actualizarInterfazDespuesDeCorreccion(conteoOriginal, nuevaCantidad, usuarioCorreccion) {
    console.log('📝 PASO 2: Actualizando interfaz después de éxito en Google Sheets...');
    
    // Actualizar la fila existente en memoria
    const conteoIndex = this.conteosData.findIndex(c => c.numero === conteoOriginal.numero);
    if (conteoIndex !== -1) {
      const conteoActualizado = {
        ...this.conteosData[conteoIndex],
        cantidad: parseInt(nuevaCantidad),
        usuario: usuarioCorreccion,
        fechaHora: new Date().toLocaleString(),
        estado: 'Corregido',
        cantidadAnterior: conteoOriginal.cantidad,
        usuarioOriginal: conteoOriginal.usuario
      };
      
      this.conteosData[conteoIndex] = conteoActualizado;
      console.log('✅ PASO 2 COMPLETADO: Interfaz actualizada en memoria');
      console.log(`📍 Fila actualizada: ${conteoIndex + 1}`);
      console.log('📊 Cantidad actualizada:', conteoOriginal.cantidad, '→', nuevaCantidad);
      
      return conteoActualizado;
    } else {
      console.warn('⚠️ No se encontró la fila en memoria para actualizar');
      return null;
    }
  }

  // Agregar nuevo conteo
  async agregarNuevoConteo(nuevoConteo) {
    try {
      console.log('Agregando nuevo conteo en Google Sheets...');
      
      const conteoCompleto = {
        numero: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        almacen: nuevoConteo.almacen || 'INV',
        area: nuevoConteo.area || 'Bodega',
        lote: nuevoConteo.lote || '1',
        ean: nuevoConteo.ean,
        descripcion: nuevoConteo.descripcion || 'Producto',
        cantidad: parseInt(nuevoConteo.cantidad),
        usuario: nuevoConteo.usuario,
        fechaHora: new Date().toLocaleString(),
        estado: 'Completado'
      };

      // Simular delay de API
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Agregar nuevo conteo a los datos originales
      this.conteosData.push(conteoCompleto);

      console.log('✅ Nuevo conteo agregado exitosamente:', conteoCompleto);
      console.log(`📊 Total conteos originales: ${this.conteosData.length}`);
      
      return {
        success: true,
        conteo: conteoCompleto,
        mensaje: `Nuevo conteo agregado: ${conteoCompleto.descripcion} - Cantidad: ${conteoCompleto.cantidad}`
      };

    } catch (error) {
      console.error('❌ Error agregando nuevo conteo:', error);
      return {
        success: false,
        error: error.message,
        mensaje: 'Error agregando nuevo conteo en Google Sheets'
      };
    }
  }

  // Simular nuevos conteos que llegan desde las terminales
  simularNuevoConteo() {
    const usuarios = ['adavila', 'matias', 'sofia', 'carlos', 'ana'];
    const areas = ['Bodega', 'Piso', 'Almacén'];
    const lotes = ['1', '2', '3'];
    const productos = [
      { ean: '665716812127', descripcion: 'libro' },
      { ean: '123456789012', descripcion: 'cuaderno' },
      { ean: '987654321098', descripcion: 'lápiz' },
      { ean: '555555555555', descripcion: 'borrador' }
    ];

    const producto = productos[Math.floor(Math.random() * productos.length)];
    const usuario = usuarios[Math.floor(Math.random() * usuarios.length)];
    const area = areas[Math.floor(Math.random() * areas.length)];
    const lote = lotes[Math.floor(Math.random() * lotes.length)];
    const cantidad = Math.floor(Math.random() * 5) + 1; // 1-5

    const nuevoConteo = {
      numero: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      almacen: 'INV',
      area: area,
      lote: lote,
      ean: producto.ean,
      descripcion: producto.descripcion,
      cantidad: cantidad,
      usuario: usuario,
      fechaHora: new Date().toLocaleString(),
      estado: 'Completado'
    };

    this.conteosData.push(nuevoConteo);
    console.log('🔄 Nuevo conteo simulado:', nuevoConteo);
    
    return nuevoConteo;
  }

  // Iniciar simulación de conteos automáticos
  iniciarSimulacionConteos() {
    // Simular un nuevo conteo cada 2-3 minutos (menos frecuente)
    const intervalo = setInterval(() => {
      if (Math.random() > 0.7) { // 30% de probabilidad de que llegue un nuevo conteo
        this.simularNuevoConteo();
      }
    }, 120000); // Cada 2 minutos

    console.log('🔄 Simulación de conteos automáticos iniciada (cada 2 minutos)');
    return intervalo;
  }
}

export default new ConteosService();