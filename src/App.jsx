import React, { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import conteosService from './services/conteosService';
import googleSheetsProxyService from './services/googleSheetsProxy.js';
import googleSheetsInventarioService from './services/googleSheetsInventario.js';
import ConnectionHelper from './components/ConnectionHelper.jsx';
import ApiKeyConfig from './components/ApiKeyConfig.jsx';
import InventarioProgress from './components/InventarioProgress.jsx';

function App() {
  const [conteos, setConteos] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtros, setFiltros] = useState({
    usuario: '',
    almacen: '',
    area: '',
    lote: '',
    estado: '',
    fechaDesde: '',
    fechaHasta: '',
    mostrarSoloConDiferencias: false
  });
  const [operacionesEnProgreso, setOperacionesEnProgreso] = useState(new Set());
  const [showConnectionHelper, setShowConnectionHelper] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState({
    isOnline: true, // Por defecto asumimos que está en línea
    lastCheck: null,
    isChecking: false,
    hasInternetConnection: true
  });
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showApiKeyConfig, setShowApiKeyConfig] = useState(false);
  const [minimizedModules, setMinimizedModules] = useState({
    inventarioProgress: false,
    panelFiltros: false,
    conteosRegistrados: false
  });

  // Verificar si hay conexión a internet
  const checkInternetConnection = async () => {
    try {
      // Intentar hacer una petición simple a un servicio público
      const response = await fetch('https://www.google.com/favicon.ico', {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-cache'
      });
      return true;
    } catch (error) {
      // Si falla, intentar con otro servicio
      try {
        await fetch('https://httpbin.org/status/200', {
          method: 'HEAD',
          mode: 'no-cors',
          cache: 'no-cache'
        });
        return true;
      } catch (secondError) {
        console.log('❌ Sin conexión a internet');
        return false;
      }
    }
  };

  // Verificar estado de conexión (solo si hay internet)
  const checkConnectionStatus = async (forceCheck = false) => {
    // Verificar internet primero
    const hasInternet = await checkInternetConnection();
    setConnectionStatus(prev => ({ 
      ...prev, 
      hasInternetConnection: hasInternet 
    }));

    // Si no hay internet, marcar como sin conexión
    if (!hasInternet) {
      setConnectionStatus(prev => ({
        ...prev,
        isOnline: false,
        lastCheck: new Date(),
        isChecking: false
      }));
      return false;
    }

    // Si hay internet y no estamos forzando verificación, mantener en línea
    if (!forceCheck && connectionStatus.isOnline) {
      console.log('🟢 Manteniendo estado en línea (hay internet)');
      return true;
    }

    // Solo verificar conexión específica si es necesario
    setConnectionStatus(prev => ({ ...prev, isChecking: true }));
    
    try {
      const resultado = await googleSheetsInventarioService.testConnection();
      const isConnected = resultado.success;
      
      setConnectionStatus({
        isOnline: isConnected,
        lastCheck: new Date(),
        isChecking: false,
        hasInternetConnection: true
      });
      
      console.log(`🔍 Estado verificado: ${isConnected ? '🟢 En línea' : '🔴 Sin conexión específica'}`);
      
      return isConnected;
    } catch (error) {
      console.log('❌ Error verificando conexión específica:', error.message);
      setConnectionStatus({
        isOnline: false,
        lastCheck: new Date(),
        isChecking: false,
        hasInternetConnection: true
      });
      return false;
    }
  };

  const handleApiKeyConfigured = (apiKey) => {
    console.log('✅ API Key configurada:', apiKey);
    setShowApiKeyConfig(false);
    // Recargar datos para probar la nueva API Key
    loadData();
  };

  // Toggle para minimizar/mostrar módulos
  const toggleModule = (moduleName) => {
    setMinimizedModules(prev => ({
      ...prev,
      [moduleName]: !prev[moduleName]
    }));
  };

  // Cargar datos
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await conteosService.getConteosData();
      setConteos(data);
      setStats(conteosService.getConteosStats(data));
      setLastUpdated(new Date());
      
      // Solo actualizar estado de conexión si no está ya en línea
      const hasRealData = data.length > 0 && data.some(item => item.numero && !item.numero.includes('mock'));
      if (!connectionStatus.isOnline) {
        setConnectionStatus(prev => ({
          ...prev,
          isOnline: hasRealData,
          lastCheck: new Date()
        }));
      }
      
      console.log(`✅ Datos cargados: ${data.length} conteos`);
    } catch (err) {
      setError(err.message);
      console.error('Error cargando datos:', err);
      
      // Solo actualizar a sin conexión si hay un error real (no internet)
      if (!connectionStatus.hasInternetConnection) {
        setConnectionStatus(prev => ({
          ...prev,
          isOnline: false,
          lastCheck: new Date()
        }));
      }
      
      // Fallback a datos mock
      const fallbackData = conteosService.getDatosOriginales();
      setConteos(fallbackData);
      setStats(conteosService.getConteosStats(fallbackData));
      setLastUpdated(new Date());
    } finally {
      setLoading(false);
    }
  };

  // Efecto para cargar datos iniciales y verificar conexión
  useEffect(() => {
    const initializeApp = async () => {
      // Verificar conexión primero
      await checkConnectionStatus();
      // Luego cargar datos
      loadData();
    };
    
    initializeApp();
  }, []); // Array vacío para ejecutar solo una vez

  // Auto-actualización cada 30 segundos y verificación de conexión
  useEffect(() => {
    const interval = setInterval(async () => {
      // Solo verificar conexión si no está verificando actualmente
      await checkConnectionStatus();
      loadData();
    }, 30000);

    return () => clearInterval(interval);
  }, []); // Sin dependencias para evitar recargas constantes

  // Iniciar simulación de conteos automáticos
  useEffect(() => {
    const intervalo = conteosService.iniciarSimulacionConteos();
    return () => clearInterval(intervalo);
  }, []);

  // Actualizar reloj cada segundo cuando está en línea
  useEffect(() => {
    let clockInterval;
    
    if (connectionStatus.isOnline) {
      clockInterval = setInterval(() => {
        setCurrentTime(new Date());
      }, 1000); // Actualizar cada segundo
    }

    return () => {
      if (clockInterval) {
        clearInterval(clockInterval);
      }
    };
  }, [connectionStatus.isOnline]);

  // Filtrar conteos
  const filterConteos = (conteos) => {
    return conteos.filter(conteo => {
      // Filtro de búsqueda general
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const matchesSearch = 
          conteo.ean?.toLowerCase().includes(searchLower) ||
          conteo.descripcion?.toLowerCase().includes(searchLower) ||
          conteo.numero?.toLowerCase().includes(searchLower) ||
          conteo.usuario?.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Filtros específicos
      if (filtros.usuario && conteo.usuario !== filtros.usuario) return false;
      if (filtros.almacen && conteo.almacen !== filtros.almacen) return false;
      if (filtros.area && conteo.area !== filtros.area) return false;
      if (filtros.lote && conteo.lote !== filtros.lote) return false;
      if (filtros.estado && conteo.estado !== filtros.estado) return false;

      // Filtros de fecha
      if (filtros.fechaDesde) {
        const fechaConteo = new Date(conteo.fechaHora);
        const fechaDesde = new Date(filtros.fechaDesde);
        if (fechaConteo < fechaDesde) return false;
      }

      if (filtros.fechaHasta) {
        const fechaConteo = new Date(conteo.fechaHora);
        const fechaHasta = new Date(filtros.fechaHasta);
        fechaHasta.setHours(23, 59, 59, 999); // Incluir todo el día
        if (fechaConteo > fechaHasta) return false;
      }

      // Filtro de diferencias (placeholder - implementar lógica según necesidades)
      if (filtros.mostrarSoloConDiferencias) {
        // Por ahora mostrar todos, pero aquí puedes agregar lógica para detectar diferencias
      }

      return true;
    });
  };

  const conteosFiltrados = filterConteos(conteos);

  // Limpiar filtros
  const limpiarFiltros = () => {
    setSearchTerm('');
    setFiltros({
      usuario: '',
      almacen: '',
      area: '',
      lote: '',
      estado: '',
      fechaDesde: '',
      fechaHasta: '',
      mostrarSoloConDiferencias: false
    });
  };

  // Obtener valores únicos para filtros
  const getValoresUnicos = (campo) => {
    const valores = [...new Set(conteos.map(c => c[campo]).filter(Boolean))];

    // Detectar si todos los valores son numéricos (o campo conocido numérico)
    const campoEsNumerico = campo === 'lote' || campo === 'cantidad' || valores.every(v => !isNaN(parseFloat(v)));

    if (campoEsNumerico) {
      return valores
        .map(v => ({ original: v, num: parseFloat(v) }))
        .sort((a, b) => a.num - b.num)
        .map(v => String(v.original));
    }

    // Orden alfabético insensible a mayúsculas/acentos
    return valores.sort((a, b) => String(a).localeCompare(String(b), 'es', { sensitivity: 'base' }));
  };

  // Corregir conteo
  const corregirConteo = async (conteo) => {
    const nuevaCantidad = prompt(`Corregir cantidad para "${conteo.descripcion}" (EAN: ${conteo.ean}):`, conteo.cantidad);
    if (nuevaCantidad === null) return;

    const usuarioCorreccion = prompt('Usuario que realiza la corrección:', 'admin');
    if (usuarioCorreccion === null) return;

    const operationId = `${conteo.numero}_${Date.now()}`;
    setOperacionesEnProgreso(prev => new Set(prev).add(operationId));

    try {
      console.log('📝 Iniciando corrección: primero Google Sheets, luego interfaz');
      
      // PASO 1: Intentar modificar primero en Google Sheets
      const resultado = await conteosService.escribirCorreccion(conteo, nuevaCantidad, usuarioCorreccion);
      
      if (resultado.success) {
        console.log('✅ Base de datos actualizada exitosamente, actualizando interfaz...');
        
        // PASO 2: SOLO actualizar la interfaz si la base de datos se actualizó realmente
        const filaActualizada = {
          ...conteo,
          cantidad: parseInt(nuevaCantidad),
          usuario: usuarioCorreccion,
          fechaHora: new Date().toLocaleString(),
          estado: 'Corregido', // Estado claramente definido como "Corregido"
          cantidadAnterior: conteo.cantidad,
          usuarioOriginal: conteo.usuario,
          fechaCorreccion: new Date().toLocaleString() // Marcar cuándo se hizo la corrección
        };
        
        // Actualizar la fila específica en la interfaz de forma inmediata
        setConteos(prevConteos => {
          const datosActualizados = prevConteos.map(c => {
            if (c.numero === conteo.numero) {
              console.log(`🔄 Actualizando fila ${c.numero} en interfaz (base de datos confirmada) - Estado: CORREGIDO`);
              return filaActualizada;
            }
            return c;
          });
          
          // Actualizar estadísticas inmediatamente
          setStats(conteosService.getConteosStats(datosActualizados));
          
          return datosActualizados;
        });
        
        // Mostrar mensaje de éxito con confirmación de estado
        let mensajeDetallado = `✅ CORRECCIÓN APLICADA EXITOSAMENTE!\n\n📝 Producto: ${conteo.descripcion}\n🆔 EAN: ${conteo.ean}\n📊 Cantidad: ${conteo.cantidad} → ${nuevaCantidad}\n👤 Corregido por: ${usuarioCorreccion}\n🕐 Fecha: ${new Date().toLocaleString()}\n🔧 Método: ${resultado.method}\n📍 Fila actualizada: ${resultado.rowUpdated || 'N/A'}\n\n🎯 ESTADO ACTUALIZADO A: "CORREGIDO"\n🔄 La interfaz se ha actualizado inmediatamente\n\n${resultado.mensaje}`;
        
        if (resultado.warning) {
          mensajeDetallado += `\n\n⚠️ ${resultado.warning}`;
        }
        
        alert(mensajeDetallado);
        
      } else {
        // Manejar diferentes tipos de fallos
        console.error('❌ Falló la corrección automática');
        
        if (resultado.instrucciones) {
          // Mostrar opción de configurar API Key
          const instruccionesTexto = resultado.instrucciones.join('\n');
          const configurarAPI = confirm(`❌ No se pudo actualizar automáticamente\n\n${instruccionesTexto}\n\n¿Quieres configurar una API Key para habilitar correcciones automáticas?`);
          
          if (configurarAPI) {
            setShowApiKeyConfig(true);
          }
        } else {
          // Error genérico
          alert(`❌ Error al actualizar: ${resultado.mensaje}\n\n🔧 Intenta recargar la página y volver a intentar.`);
        }
      }
      
    } catch (error) {
      console.error('❌ Error en el proceso de corrección:', error);
      alert(`❌ Error aplicando corrección: ${error.message}\n\nVerifica la conexión y vuelve a intentar.`);
    } finally {
      setOperacionesEnProgreso(prev => {
        const newSet = new Set(prev);
        newSet.delete(operationId);
        return newSet;
      });
    }
  };

  // Agregar nuevo conteo
  const agregarConteo = async () => {
    const ean = prompt('EAN del producto:');
    if (!ean) return;

    const descripcion = prompt('Descripción:');
    if (!descripcion) return;

    const cantidad = prompt('Cantidad:', '1');
    if (!cantidad) return;

    const usuario = prompt('Usuario:', 'admin');
    if (!usuario) return;

    try {
      const resultado = await conteosService.agregarNuevoConteo({
        ean,
        descripcion,
        cantidad: parseInt(cantidad),
        usuario
      });

      if (resultado.success) {
        alert(resultado.mensaje);
        await loadData();
      } else {
        alert(`Error: ${resultado.mensaje}`);
      }
    } catch (error) {
      alert(`Error agregando conteo: ${error.message}`);
    }
  };

  // Exportar a CSV
  const exportarCSV = () => {
    if (conteosFiltrados.length === 0) {
      alert('No hay datos para exportar');
      return;
    }

    const headers = ['NUMERO', 'ALMACEN', 'AREA', 'LOTE', 'EAN', 'DESCRIPCION', 'CANTIDAD', 'USUARIO', 'FECHAHORA', 'ESTADO'];
    const csvContent = [
      headers.join(','),
      ...conteosFiltrados.map(conteo => [
        conteo.numero || '',
        conteo.almacen || '',
        conteo.area || '',
        conteo.lote || '',
        conteo.ean || '',
        `"${conteo.descripcion || ''}"`,
        conteo.cantidad || 0,
        conteo.usuario || '',
        `"${conteo.fechaHora || ''}"`,
        conteo.estado || ''
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `conteos_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Exportar a PDF
  const exportarPDF = () => {
    console.log('🖨️ Iniciando exportación PDF...');
    console.log('📊 Conteos filtrados:', conteosFiltrados.length);
    
    if (conteosFiltrados.length === 0) {
      alert('No hay datos para exportar');
      return;
    }

    try {
      console.log('📄 Creando PDF con jsPDF...');
      const pdf = new jsPDF('landscape', 'mm', 'letter');
      
      // Configurar fuente
      pdf.setFont('helvetica');
      
      // Diseño como en la imagen
      // Fondo blanco limpio
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, pdf.internal.pageSize.width, pdf.internal.pageSize.height, 'F');
      
      // Título principal como en la imagen
      pdf.setTextColor(0, 0, 0);
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Sistema de Control de Inventarios', 20, 25);
      
      // Subtítulo
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.text('REPORTE DE CONTEOS DE INVENTARIO', 20, 35);
      
      // Información de fecha como en la imagen
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(0, 0, 0);
      pdf.text(`${new Date().toLocaleDateString('es-ES')} - ${new Date().toLocaleTimeString('es-ES')}`, pdf.internal.pageSize.width - 80, 25);
      
      // Información de datos como en la imagen
      pdf.setFontSize(11);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Registros mostrados: ${conteosFiltrados.length}`, 20, 50);
      pdf.text(`Total en sistema: ${conteos.length}`, 20, 57);
      
      // Mostrar filtros activos como en la imagen
      const filtrosActivos = [];
      if (searchTerm) filtrosActivos.push(`Búsqueda: "${searchTerm}"`);
      if (filtros.usuario) filtrosActivos.push(`Usuario: ${filtros.usuario}`);
      if (filtros.almacen) filtrosActivos.push(`Almacén: ${filtros.almacen}`);
      if (filtros.area) filtrosActivos.push(`Área: ${filtros.area}`);
      if (filtros.lote) filtrosActivos.push(`Lote: ${filtros.lote}`);
      if (filtros.estado) filtrosActivos.push(`Estado: ${filtros.estado}`);
      if (filtros.fechaDesde) filtrosActivos.push(`Desde: ${filtros.fechaDesde}`);
      if (filtros.fechaHasta) filtrosActivos.push(`Hasta: ${filtros.fechaHasta}`);
      if (filtros.mostrarSoloConDiferencias) filtrosActivos.push('Solo con diferencias');
      
      if (filtrosActivos.length > 0) {
        pdf.setFontSize(10);
        pdf.text('Filtros aplicados: ' + filtrosActivos.join(' | '), 20, 64);
      }
      
      // Tabla en formato horizontal - ajustada para hoja Carta con columna Item
      let yPosition = 75;
      const pageHeight = 190;
      const rowHeight = 10;
      const colWidths = [15, 25, 25, 25, 20, 35, 75, 30];
      const colPositions = [15, 30, 55, 80, 100, 120, 155, 230];
      // Extremo derecho dinámico hasta el final de la última columna (CANTIDAD VERIFICAR)
      const lastColIndex = 7; // índice de CANTIDAD VERIFICAR
      const endX = 20 + (colPositions[lastColIndex] + colWidths[lastColIndex] - colPositions[0]);
      
      // Función para renderizar encabezado de tabla (reutilizable en cada página)
      const renderTableHeader = () => {
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(0, 0, 0);
        const headers = ['ITEM', 'USUARIO', 'ALMACÉN', 'ÁREA', 'LOTE', 'EAN', 'DESCRIPCIÓN', 'CANTIDAD VERIFICAR'];
        headers.forEach((header, index) => {
          pdf.text(header, colPositions[index], yPosition);
        });
        pdf.setDrawColor(0, 0, 0);
        pdf.setLineWidth(0.5);
        pdf.line(20, yPosition + 3, endX, yPosition + 3);
        yPosition += 8;
      };

      // Dibujar encabezado inicial
      renderTableHeader();
      
      // Datos como en la imagen - solo líneas horizontales
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(0, 0, 0);
      
      conteosFiltrados.forEach((conteo, index) => {
        // Verificar si necesitamos una nueva página
        if (yPosition > pageHeight) {
          pdf.addPage();
          yPosition = 20;
          renderTableHeader();
        }
        
        // Solo línea horizontal entre filas
        if (index > 0) {
          pdf.setDrawColor(0, 0, 0);
          pdf.setLineWidth(0.3);
          pdf.line(20, yPosition - 5, endX, yPosition - 5);
        }
        
        // Datos de la fila - 8 columnas incluyendo Item
        const rowData = [
          String(index + 1), // Número de item (1, 2, 3, 4...)
          String(conteo.usuario || 'N/A'),
          String(conteo.almacen || 'N/A'),
          String(conteo.area || 'N/A'),
          String(conteo.lote || 'N/A'),
          String(conteo.ean || 'N/A'),
          String(conteo.descripcion || 'Sin descripción'),
          String(conteo.cantidad || 0) // Esta será la columna "CANTIDAD VERIFICAR"
        ];
        
        rowData.forEach((data, colIndex) => {
          // Estilos específicos por columna
          if (colIndex === 7) { // Columna CANTIDAD VERIFICAR - en rojo (ahora es la columna 8)
            pdf.setTextColor(255, 0, 0);
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(10);
          } else {
            pdf.setTextColor(0, 0, 0);
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(10);
          }
          
          // Solución definitiva: usar splitTextToSize para controlar el desbordamiento
          if (colIndex === 6) { // Columna DESCRIPCIÓN (ahora es la columna 7)
            // Dividir el texto para que quepa exactamente en el ancho de la columna
            const maxWidth = colWidths[colIndex];
            const lines = pdf.splitTextToSize(data, maxWidth);
            // Solo mostrar la primera línea para evitar que se desborde verticalmente
            const displayText = lines[0];
            // Si el texto se cortó, agregar puntos suspensivos
            const finalText = displayText.length < data.length ? displayText + '...' : displayText;
            pdf.text(finalText, colPositions[colIndex], yPosition + 2);
          } else {
            // Para las demás columnas, usar el texto normal
            pdf.text(data, colPositions[colIndex], yPosition + 2);
          }
        });
        
        yPosition += rowHeight;
      });
      
      // Línea final como en la imagen
      pdf.setDrawColor(0, 0, 0);
      pdf.setLineWidth(0.5);
      pdf.line(20, yPosition - 2, endX, yPosition - 2);
      
      // Fila de total
      yPosition += 5;
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(0, 0, 0);
      
      // Calcular el total de la cantidad
      const totalCantidad = conteosFiltrados.reduce((total, conteo) => total + (parseInt(conteo.cantidad) || 0), 0);
      
      // Datos de la fila de total
      const totalRowData = [
        '-', // Item
        'TOTAL', // Usuario
        '-', // Almacén
        '-', // Área
        '-', // Lote
        '-', // EAN
        '-', // Descripción
        String(totalCantidad) // Cantidad total
      ];
      
      // Dibujar la fila de total
      totalRowData.forEach((data, colIndex) => {
        if (colIndex === 7) { // Columna CANTIDAD - en rojo y destacada
          pdf.setTextColor(255, 0, 0);
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(11);
        } else {
          pdf.setTextColor(0, 0, 0);
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(10);
        }
        
        pdf.text(data, colPositions[colIndex], yPosition + 2);
      });
      
      // Nota informativa como en la imagen
      yPosition += 15;
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(0, 0, 0);
      pdf.text('La columna "VERIFICAR" debe ser completada durante la verificación física del inventario', 20, yPosition);
      
      // Pie de página como en la imagen
      const pageCount = pdf.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        pdf.setPage(i);
        
        pdf.setFontSize(9);
        pdf.setTextColor(0, 0, 0);
        pdf.text(`Página ${i} de ${pageCount}`, 20, pdf.internal.pageSize.height - 10);
        pdf.text(`Generado: ${new Date().toLocaleDateString('es-ES')}, ${new Date().toLocaleTimeString('es-ES')}`, pdf.internal.pageSize.width - 120, pdf.internal.pageSize.height - 10);
      }
      
      console.log('💾 Guardando PDF...');
      const fileName = `conteos_inventario_${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(fileName);
      console.log('✅ PDF generado exitosamente:', fileName);
      
    } catch (error) {
      console.error('❌ Error generando PDF:', error);
      alert(`Error generando PDF: ${error.message}`);
    }
  };

  // Probar conexión
  const probarConexion = async () => {
    try {
      // Probar con el servicio específico primero
      const resultado = await googleSheetsInventarioService.testConnection();
      if (resultado.success) {
        alert(`✅ Conexión exitosa con la hoja de cálculo!\n\n📋 Título: ${resultado.sheetInfo?.title || 'Hoja de Inventarios'}\n📄 Hojas: ${resultado.sheetInfo?.sheets?.map(s => s.title).join(', ') || 'Inventario, Conteos'}\n📊 Datos: ${resultado.dataCount} filas\n📝 ID: 1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I\n\n🎉 La aplicación está conectada correctamente con tu hoja de cálculo específica.`);
      } else {
        // Fallback al proxy si el servicio específico falla
        const resultadoProxy = await googleSheetsProxyService.testConnection();
        if (resultadoProxy.success) {
          alert(`✅ Conexión exitosa con la hoja de cálculo (via Proxy)!\n\n📊 Datos obtenidos correctamente\n📝 ID: 1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I\n\n🎉 La aplicación está conectada correctamente.`);
        } else {
          // Mostrar helper de conexión en lugar de alert
          setShowConnectionHelper(true);
        }
      }
    } catch (error) {
      // Mostrar helper de conexión en lugar de alert
      setShowConnectionHelper(true);
    }
  };

  // Detectar modo de visualización móvil
  const searchParams = new URLSearchParams(window.location.search);
  const viewMode = searchParams.get('view');
  const isMobileView = viewMode === 'mobile';
  const isAvanceOnly = viewMode === 'avance';

  return (
    <>
      <style>
        {`
          @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.5; }
            100% { opacity: 1; }
          }
          
          @keyframes pulseCorrected {
            0% { 
              background-color: #fff8e1;
              transform: scale(1);
              box-shadow: 0 0 0 0 rgba(255, 152, 0, 0.7);
            }
            50% { 
              background-color: #fff3cd;
              transform: scale(1.02);
              box-shadow: 0 0 0 10px rgba(255, 152, 0, 0);
            }
            100% { 
              background-color: #fff8e1;
              transform: scale(1);
              box-shadow: 0 0 0 0 rgba(255, 152, 0, 0);
            }
          }
          
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          
          .mobile-container {
            animation: fadeIn 0.5s ease-out;
          }
        `}
      </style>
      {isMobileView ? (
        // Vista móvil optimizada para clientes
        <div className="mobile-container" style={{
          minHeight: '100vh',
          backgroundColor: '#1a1a1a',
          color: 'white',
          fontFamily: 'Arial, sans-serif',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          {/* Header móvil */}
          <div style={{
            textAlign: 'center',
            marginBottom: '20px',
            padding: '20px',
            backgroundColor: 'rgba(255,255,255,0.1)',
            borderRadius: '15px',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.2)',
            width: '100%',
            maxWidth: '400px'
          }}>
            <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 'bold', marginBottom: '10px' }}>
              📊 Avance de Inventario
            </h1>
            <p style={{ margin: 0, fontSize: '0.9rem', opacity: 0.8 }}>
              🕐 {currentTime.toLocaleString('es-ES', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
              })}
            </p>
            <div style={{ 
              marginTop: '10px', 
              fontSize: '0.8rem', 
              opacity: 0.7,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '10px'
            }}>
              <span style={{ 
                color: connectionStatus.isOnline ? '#4CAF50' : '#f44336',
                fontWeight: 'bold'
              }}>
                {connectionStatus.isOnline ? '🟢 En línea' : '🔴 Sin conexión'}
              </span>
            </div>
          </div>

          {/* Módulo de avance móvil */}
          <div style={{ width: '100%', maxWidth: '400px' }}>
            <InventarioProgress 
              conteos={conteos} 
              isMinimized={false}
              onToggleMinimize={() => {}}
              readonly={true}
              mobile={true}
            />
          </div>

          {/* Footer móvil */}
          <div style={{
            marginTop: '20px',
            textAlign: 'center',
            fontSize: '0.8rem',
            opacity: 0.6,
            padding: '10px'
          }}>
            <p style={{ margin: 0 }}>
              📱 Vista móvil | Actualización automática cada 30s
            </p>
          </div>
        </div>
      ) : (
        // Vista normal de escritorio
        <div style={{ 
          minHeight: '100vh', 
          backgroundColor: '#f8f9fa',
          fontFamily: 'Arial, sans-serif',
          width: '100vw',
          maxWidth: '100%',
          overflowX: 'hidden'
        }}>
        {/* Header */}
        <header style={{ 
          backgroundColor: '#343a40', 
          color: 'white',
          padding: '15px 20px', 
          textAlign: 'center',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 'bold' }}>
            🏭 Mesa de Control Inventarios
          </h1>
          <p style={{ margin: '8px 0 0 0', opacity: 0.9, fontSize: '1rem' }}>
            📊 Gestión de Conteos en Tiempo Real | 🕐 {currentTime.toLocaleString('es-ES', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit'
            })}
          </p>
          <div style={{ marginTop: '8px', fontSize: '0.8rem', opacity: 0.8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '15px' }}>
            <span>📈 Conteos cargados: {conteos.length}</span>
            <span>📋 Conteos filtrados: {conteosFiltrados.length}</span>
            
            {/* Indicador de estado de conexión */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <button
                onClick={checkConnectionStatus}
                disabled={connectionStatus.isChecking}
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: connectionStatus.isOnline ? '#28a745' : '#dc3545',
                  cursor: connectionStatus.isChecking ? 'not-allowed' : 'pointer',
                  opacity: connectionStatus.isChecking ? 0.6 : 1,
                  animation: connectionStatus.isChecking ? 'pulse 1s infinite' : 'none',
                  boxShadow: connectionStatus.isOnline ? '0 0 8px rgba(40, 167, 69, 0.5)' : '0 0 8px rgba(220, 53, 69, 0.5)'
                }}
                title={connectionStatus.isChecking ? 'Verificando conexión...' : 
                       connectionStatus.isOnline ? 'En línea - Clic para verificar' : 
                       'Sin conexión - Clic para verificar'}
              />
              <span style={{ 
                color: connectionStatus.isOnline ? '#28a745' : '#dc3545',
                fontWeight: 'bold'
              }}>
                {connectionStatus.isChecking ? 'Verificando...' : 
                 connectionStatus.isOnline ? 'En línea' : 'Sin conexión'}
              </span>
            </div>
            
            <span>📡 ID: 1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I</span>
          </div>
        </header>

      <div style={{ 
        display: 'flex', 
        minHeight: 'calc(100vh - 100px)',
        width: '100%',
        maxWidth: '100vw'
      }}>
        {/* Sidebar (oculto en modo solo avance) */}
        {new URLSearchParams(window.location.search).get('view') !== 'avance' && (
        <aside style={{ 
          width: '260px', 
          minWidth: '260px',
          backgroundColor: '#495057', 
          color: 'white', 
          padding: '15px',
          boxShadow: '2px 0 4px rgba(0,0,0,0.1)',
          flexShrink: 0
        }}>
          <h2 style={{ marginTop: 0, marginBottom: '20px', fontSize: '1.3rem' }}>📊 KPIs Principales</h2>
          
          {/* KPIs */}
          <div style={{ marginBottom: '20px' }}>
          <div style={{ 
              backgroundColor: '#28a745', 
              padding: '15px', 
              borderRadius: '8px', 
              marginBottom: '10px',
              textAlign: 'center'
            }}>
              <h3 style={{ margin: 0, fontSize: '1.8rem', fontWeight: 'bold' }}>
                {stats.totalConteos || 0}
              </h3>
              <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem' }}>Total Conteos</p>
          </div>
          
          <div style={{ 
              backgroundColor: '#007bff', 
              padding: '15px', 
              borderRadius: '8px', 
              marginBottom: '10px',
              textAlign: 'center'
            }}>
              <h3 style={{ margin: 0, fontSize: '1.8rem', fontWeight: 'bold' }}>
                {Object.keys(stats.conteosPorUsuario || {}).length}
              </h3>
              <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem' }}>Usuarios Activos</p>
          </div>
          
          <div style={{ 
              backgroundColor: '#ffc107', 
              color: '#212529',
              padding: '15px', 
              borderRadius: '8px', 
              marginBottom: '10px',
              textAlign: 'center'
            }}>
              <h3 style={{ margin: 0, fontSize: '1.8rem', fontWeight: 'bold' }}>
                {Object.keys(stats.conteosPorAlmacen || {}).length}
              </h3>
              <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem' }}>Almacenes</p>
          </div>
          
          <div style={{ 
              backgroundColor: '#17a2b8', 
              padding: '15px', 
              borderRadius: '8px', 
              marginBottom: '10px',
              textAlign: 'center'
            }}>
              <h3 style={{ margin: 0, fontSize: '1.8rem', fontWeight: 'bold' }}>
                {Object.keys(stats.conteosPorArea || {}).length}
              </h3>
              <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem' }}>Áreas</p>
            </div>
          </div>

          {/* Acciones */}
          <div style={{ marginTop: '30px' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '15px' }}>🔧 Acciones</h3>
            <button 
              onClick={loadData}
              disabled={loading}
              style={{ 
                width: '100%', 
                padding: '12px', 
                marginBottom: '10px',
                backgroundColor: '#007bff', 
                color: 'white', 
                border: 'none', 
                borderRadius: '6px', 
                cursor: 'pointer',
                fontSize: '0.9rem',
                fontWeight: 'bold'
              }}
            >
              {loading ? '⏳ Cargando...' : '🔄 Actualizar Datos'}
            </button>

            <button 
              onClick={agregarConteo}
              style={{ 
                width: '100%', 
                padding: '12px', 
                marginBottom: '10px',
                backgroundColor: '#28a745', 
                color: 'white', 
                border: 'none', 
                borderRadius: '6px', 
                cursor: 'pointer',
                fontSize: '0.9rem',
                fontWeight: 'bold'
              }}
            >
              ➕ Agregar Conteo
            </button>

            <button 
              onClick={exportarCSV}
              style={{ 
                width: '100%', 
                padding: '12px', 
                marginBottom: '10px',
                backgroundColor: '#6c757d', 
                color: 'white', 
                border: 'none', 
                borderRadius: '6px', 
                cursor: 'pointer',
                fontSize: '0.9rem',
                fontWeight: 'bold'
              }}
            >
              📄 Exportar CSV
            </button>

            <button 
              onClick={exportarPDF}
              style={{ 
                width: '100%', 
                padding: '12px', 
                marginBottom: '10px',
                backgroundColor: '#dc3545', 
                color: 'white', 
                border: 'none', 
                borderRadius: '6px', 
                cursor: 'pointer',
                fontSize: '0.9rem',
                fontWeight: 'bold'
              }}
            >
              📋 Imprimir PDF
            </button>

            <button 
              onClick={probarConexion}
              style={{ 
                width: '100%', 
                padding: '12px', 
                marginBottom: '10px',
                backgroundColor: '#fd7e14', 
                color: 'white', 
                border: 'none', 
                borderRadius: '6px', 
                cursor: 'pointer',
                fontSize: '0.9rem',
                fontWeight: 'bold'
              }}
            >
              📡 Probar Conexión
            </button>

            <button 
              onClick={() => setShowConnectionHelper(true)}
              style={{ 
                width: '100%', 
                padding: '12px', 
                backgroundColor: '#17a2b8', 
                color: 'white', 
                border: 'none', 
                borderRadius: '6px', 
                cursor: 'pointer',
                fontSize: '0.9rem',
                fontWeight: 'bold'
              }}
            >
              🔧 Ayuda de Conexión
            </button>
        </div>
        </aside>
        )}

        {/* Contenido principal */}
        <main style={{ 
          flex: 1, 
          padding: '20px',
          minWidth: 0,
          overflowX: 'auto'
        }}>
          {/* Sistema de Avance del Inventario (ubicado arriba de búsqueda y filtros) */}
          <InventarioProgress 
            conteos={conteos} 
            isMinimized={minimizedModules.inventarioProgress}
            onToggleMinimize={() => toggleModule('inventarioProgress')}
            readonly={new URLSearchParams(window.location.search).get('view') === 'avance'}
          />
          {/* Panel de Filtros */}
          <div style={{ 
            backgroundColor: 'white', 
            padding: '20px', 
              borderRadius: '8px',
            marginBottom: '20px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 
              onClick={() => toggleModule('panelFiltros')}
              style={{ 
                marginTop: 0, 
                marginBottom: '15px', 
                color: '#495057',
                cursor: 'pointer',
                userSelect: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}
            >
              🔍 Panel de Filtros {minimizedModules.panelFiltros ? '▼' : '▲'}
            </h3>
            
            {!minimizedModules.panelFiltros && (
              <>
                {/* Barra de búsqueda */}
                <div style={{ marginBottom: '20px' }}>
                  <input
                    type="text"
                    placeholder="🔍 Buscar por EAN, descripción, número o usuario..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '2px solid #dee2e6',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      outline: 'none',
                      transition: 'border-color 0.3s'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#007bff'}
                    onBlur={(e) => e.target.style.borderColor = '#dee2e6'}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', marginBottom: '15px' }}>
              {/* Usuario */}
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '0.9rem' }}>Usuario:</label>
                <select
                  value={filtros.usuario}
                  onChange={(e) => setFiltros(prev => ({ ...prev, usuario: e.target.value }))}
                  style={{ width: '100%', padding: '8px', border: '1px solid #ced4da', borderRadius: '4px' }}
                >
                  <option value="">Todos los usuarios</option>
                  {getValoresUnicos('usuario').map(usuario => (
                    <option key={usuario} value={usuario}>{usuario}</option>
                  ))}
                </select>
              </div>

              {/* Almacén */}
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '0.9rem' }}>Almacén:</label>
                <select
                  value={filtros.almacen}
                  onChange={(e) => setFiltros(prev => ({ ...prev, almacen: e.target.value }))}
                  style={{ width: '100%', padding: '8px', border: '1px solid #ced4da', borderRadius: '4px' }}
                >
                  <option value="">Todos los almacenes</option>
                  {getValoresUnicos('almacen').map(almacen => (
                    <option key={almacen} value={almacen}>{almacen}</option>
                  ))}
                </select>
              </div>

              {/* Área */}
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '0.9rem' }}>Área:</label>
                <select
                  value={filtros.area}
                  onChange={(e) => setFiltros(prev => ({ ...prev, area: e.target.value }))}
                  style={{ width: '100%', padding: '8px', border: '1px solid #ced4da', borderRadius: '4px' }}
                >
                  <option value="">Todas las áreas</option>
                  {getValoresUnicos('area').map(area => (
                    <option key={area} value={area}>{area}</option>
                  ))}
                </select>
              </div>

              {/* Lote */}
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '0.9rem' }}>Lote:</label>
                <select
                  value={filtros.lote}
                  onChange={(e) => setFiltros(prev => ({ ...prev, lote: e.target.value }))}
                  style={{ width: '100%', padding: '8px', border: '1px solid #ced4da', borderRadius: '4px' }}
                >
                  <option value="">Todos los lotes</option>
                  {getValoresUnicos('lote').map(lote => (
                    <option key={lote} value={lote}>{lote}</option>
                  ))}
                </select>
              </div>

              {/* Estado */}
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '0.9rem' }}>Estado:</label>
                <select
                  value={filtros.estado}
                  onChange={(e) => setFiltros(prev => ({ ...prev, estado: e.target.value }))}
                  style={{ width: '100%', padding: '8px', border: '1px solid #ced4da', borderRadius: '4px' }}
                >
                  <option value="">Todos los estados</option>
                  {getValoresUnicos('estado').map(estado => (
                    <option key={estado} value={estado}>{estado}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', marginBottom: '15px' }}>
              {/* Fecha Desde */}
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '0.9rem' }}>Fecha Desde:</label>
                <input
                  type="date"
                  value={filtros.fechaDesde}
                  onChange={(e) => setFiltros(prev => ({ ...prev, fechaDesde: e.target.value }))}
                  style={{ width: '100%', padding: '8px', border: '1px solid #ced4da', borderRadius: '4px' }}
                />
              </div>

              {/* Fecha Hasta */}
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '0.9rem' }}>Fecha Hasta:</label>
                <input
                  type="date"
                  value={filtros.fechaHasta}
                  onChange={(e) => setFiltros(prev => ({ ...prev, fechaHasta: e.target.value }))}
                  style={{ width: '100%', padding: '8px', border: '1px solid #ced4da', borderRadius: '4px' }}
                />
              </div>

              {/* Solo con diferencias */}
              <div style={{ display: 'flex', alignItems: 'center', marginTop: '20px' }}>
                <input
                  type="checkbox"
                  id="soloDiferencias"
                  checked={filtros.mostrarSoloConDiferencias}
                  onChange={(e) => setFiltros(prev => ({ ...prev, mostrarSoloConDiferencias: e.target.checked }))}
                  style={{ marginRight: '8px', transform: 'scale(1.2)' }}
                />
                <label htmlFor="soloDiferencias" style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>
                  Solo conteos con diferencias
                </label>
              </div>
            </div>

          <button
              onClick={limpiarFiltros}
            style={{
                padding: '10px 20px', 
                backgroundColor: '#6c757d', 
                color: 'white', 
              border: 'none',
                borderRadius: '6px', 
              cursor: 'pointer',
                fontSize: '0.9rem',
                fontWeight: 'bold'
            }}
          >
              🧹 Limpiar Filtros
          </button>
                {/* Resumen de Filtros Activos */}
                {(searchTerm || Object.values(filtros).some(f => f)) && (
                  <div style={{ 
                    backgroundColor: '#e3f2fd', 
                    padding: '15px', 
                    borderRadius: '8px', 
                    marginTop: '15px',
                    border: '1px solid #2196f3'
                  }}>
                    <h4 style={{ marginTop: 0, marginBottom: '10px', color: '#1976d2' }}>🔍 Filtros Activos:</h4>
                    <div style={{ fontSize: '0.9rem' }}>
                      {searchTerm && <span style={{ backgroundColor: '#bbdefb', padding: '4px 8px', borderRadius: '4px', marginRight: '8px', marginBottom: '4px', display: 'inline-block' }}>
                        🔍 Búsqueda: "{searchTerm}"
                      </span>}
                      {filtros.usuario && <span style={{ backgroundColor: '#bbdefb', padding: '4px 8px', borderRadius: '4px', marginRight: '8px', marginBottom: '4px', display: 'inline-block' }}>
                        👤 Usuario: {filtros.usuario}
                      </span>}
                      {filtros.almacen && <span style={{ backgroundColor: '#bbdefb', padding: '4px 8px', borderRadius: '4px', marginRight: '8px', marginBottom: '4px', display: 'inline-block' }}>
                        🏢 Almacén: {filtros.almacen}
                      </span>}
                      {filtros.area && <span style={{ backgroundColor: '#bbdefb', padding: '4px 8px', borderRadius: '4px', marginRight: '8px', marginBottom: '4px', display: 'inline-block' }}>
                        📍 Área: {filtros.area}
                      </span>}
                      {filtros.lote && <span style={{ backgroundColor: '#bbdefb', padding: '4px 8px', borderRadius: '4px', marginRight: '8px', marginBottom: '4px', display: 'inline-block' }}>
                        📦 Lote: {filtros.lote}
                      </span>}
                      {filtros.estado && <span style={{ backgroundColor: '#bbdefb', padding: '4px 8px', borderRadius: '4px', marginRight: '8px', marginBottom: '4px', display: 'inline-block' }}>
                        ✅ Estado: {filtros.estado}
                      </span>}
                      {filtros.fechaDesde && <span style={{ backgroundColor: '#bbdefb', padding: '4px 8px', borderRadius: '4px', marginRight: '8px', marginBottom: '4px', display: 'inline-block' }}>
                        📅 Desde: {filtros.fechaDesde}
                      </span>}
                      {filtros.fechaHasta && <span style={{ backgroundColor: '#bbdefb', padding: '4px 8px', borderRadius: '4px', marginRight: '8px', marginBottom: '4px', display: 'inline-block' }}>
                        📅 Hasta: {filtros.fechaHasta}
                      </span>}
                      {filtros.mostrarSoloConDiferencias && <span style={{ backgroundColor: '#bbdefb', padding: '4px 8px', borderRadius: '4px', marginRight: '8px', marginBottom: '4px', display: 'inline-block' }}>
                        ⚠️ Solo con diferencias
                      </span>}
                    </div>
                  </div>
                )}
                </>
            )}
        </div>

          {/* Tabla de conteos */}
        <div style={{ 
          backgroundColor: 'white', 
            borderRadius: '8px', 
          overflow: 'hidden',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <div style={{ 
            padding: '20px', 
            backgroundColor: '#f8f9fa',
              borderBottom: '1px solid #dee2e6',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <h3 
                onClick={() => toggleModule('conteosRegistrados')}
                style={{ 
                  margin: 0, 
                  color: '#495057',
                  cursor: 'pointer',
                  userSelect: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}
              >
                📋 Conteos Registrados ({conteosFiltrados.length} de {conteos.length}) {minimizedModules.conteosRegistrados ? '▼' : '▲'}
            </h3>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  onClick={exportarCSV}
                  style={{ 
                    padding: '8px 16px', 
                    backgroundColor: '#28a745', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: '6px', 
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: 'bold'
                  }}
                >
                  📄 Exportar CSV
                </button>
                
                <button 
                  onClick={exportarPDF}
                  style={{ 
                    padding: '8px 16px', 
                    backgroundColor: '#dc3545', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: '6px', 
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: 'bold'
                  }}
                >
                  📋 Imprimir PDF
                </button>
              </div>
          </div>
          
          {!minimizedModules.conteosRegistrados && (
            <>
            {loading ? (
              <div style={{ padding: '40px', textAlign: 'center' }}>
                <div style={{ fontSize: '1.2rem', color: '#6c757d' }}>⏳ Cargando datos...</div>
              </div>
            ) : error ? (
              <div style={{ padding: '40px', textAlign: 'center' }}>
                <div style={{ fontSize: '1.2rem', color: '#dc3545' }}>❌ Error: {error}</div>
              </div>
            ) : conteosFiltrados.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center' }}>
                <div style={{ fontSize: '1.2rem', color: '#6c757d' }}>📭 No se encontraron conteos con los filtros aplicados</div>
              </div>
            ) : (
          <div style={{ overflowX: 'auto', width: '100%' }}>
            <table style={{ 
              width: '100%', 
                  minWidth: '1200px',
              borderCollapse: 'collapse',
                  fontSize: '0.85rem'
                }}>
                  <thead>
                    <tr style={{ backgroundColor: '#007bff', color: 'white' }}>
                      <th style={{ padding: '10px 6px', textAlign: 'center', fontWeight: 'bold', borderRight: '1px solid #0056b3', minWidth: '60px' }}>Item</th>
                      <th style={{ padding: '10px 6px', textAlign: 'left', fontWeight: 'bold', borderRight: '1px solid #0056b3', minWidth: '100px' }}>Usuario</th>
                      <th style={{ padding: '10px 6px', textAlign: 'left', fontWeight: 'bold', borderRight: '1px solid #0056b3', minWidth: '70px' }}>Almacén</th>
                      <th style={{ padding: '10px 6px', textAlign: 'left', fontWeight: 'bold', borderRight: '1px solid #0056b3', minWidth: '80px' }}>Área</th>
                      <th style={{ padding: '10px 6px', textAlign: 'left', fontWeight: 'bold', borderRight: '1px solid #0056b3', minWidth: '60px' }}>Lote</th>
                      <th style={{ padding: '10px 6px', textAlign: 'left', fontWeight: 'bold', borderRight: '1px solid #0056b3', minWidth: '110px' }}>EAN</th>
                      <th style={{ padding: '10px 6px', textAlign: 'left', fontWeight: 'bold', borderRight: '1px solid #0056b3', minWidth: '250px' }}>Descripción</th>
                      <th style={{ padding: '10px 6px', textAlign: 'center', fontWeight: 'bold', borderRight: '1px solid #0056b3', minWidth: '80px' }}>Cantidad</th>
                      <th style={{ padding: '10px 6px', textAlign: 'center', fontWeight: 'bold', borderRight: '1px solid #0056b3', minWidth: '90px' }}>Estado</th>
                      <th style={{ padding: '10px 6px', textAlign: 'left', fontWeight: 'bold', borderRight: '1px solid #0056b3', minWidth: '130px' }}>Fecha</th>
                      <th style={{ padding: '10px 6px', textAlign: 'center', fontWeight: 'bold', minWidth: '100px' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                    {conteosFiltrados.map((conteo, index) => (
                      <tr key={`${conteo.numero}_${index}`} style={{ 
                        backgroundColor: conteo.estado === 'Corregido' ? '#fff8e1' : (index % 2 === 0 ? '#f8f9fa' : 'white'),
                        borderBottom: '1px solid #dee2e6',
                        borderLeft: conteo.estado === 'Corregido' ? '5px solid #ff9800' : 'none',
                        position: 'relative',
                        transition: 'all 0.3s ease-in-out',
                        animation: conteo.estado === 'Corregido' ? 'pulseCorrected 2s ease-in-out' : 'none'
                      }}>
                        <td style={{ padding: '8px 6px', textAlign: 'center', fontWeight: 'bold', color: '#495057', borderRight: '1px solid #dee2e6', fontSize: '0.8rem' }}>
                          {index + 1}
                        </td>
                        <td style={{ padding: '8px 6px', fontWeight: 'bold', color: '#495057', borderRight: '1px solid #dee2e6', fontSize: '0.8rem' }}>
                          {conteo.usuario || 'N/A'}
                        </td>
                        <td style={{ padding: '8px 6px', borderRight: '1px solid #dee2e6', fontSize: '0.8rem', color: '#212529', fontWeight: '500' }}>
                          {conteo.almacen || 'N/A'}
                        </td>
                        <td style={{ padding: '8px 6px', borderRight: '1px solid #dee2e6', fontSize: '0.8rem', color: '#212529', fontWeight: '500' }}>
                          {conteo.area || 'N/A'}
                        </td>
                        <td style={{ padding: '8px 6px', borderRight: '1px solid #dee2e6', fontSize: '0.8rem', color: '#212529', fontWeight: '500' }}>
                          {conteo.lote || 'N/A'}
                        </td>
                        <td style={{ padding: '8px 6px', fontFamily: 'monospace', fontSize: '0.75rem', borderRight: '1px solid #dee2e6', color: '#495057', fontWeight: '500' }}>
                          {conteo.ean || 'N/A'}
                        </td>
                        <td style={{ padding: '8px 6px', borderRight: '1px solid #dee2e6', fontSize: '0.8rem', color: '#212529', fontWeight: '500' }}>
                          {conteo.descripcion || 'Sin descripción'}
                        </td>
                        <td style={{ 
                          padding: '8px 6px', 
                          textAlign: 'center', 
                          fontWeight: 'bold',
                          fontSize: '0.9rem',
                          color: '#dc3545',
                          borderRight: '1px solid #dee2e6'
                        }}>
                          {conteo.cantidad || 0}
                        </td>
                        <td style={{ padding: '8px 6px', textAlign: 'center', borderRight: '1px solid #dee2e6' }}>
                          <span style={{ 
                            padding: '4px 8px', 
                            borderRadius: '12px', 
                            fontSize: conteo.estado === 'Corregido' ? '0.75rem' : '0.7rem',
                            fontWeight: 'bold',
                            backgroundColor: conteo.estado === 'Corregido' ? '#ff9800' : 
                                           conteo.estado === 'Completado' ? '#d4edda' : '#f8d7da',
                            color: conteo.estado === 'Corregido' ? '#ffffff' :
                                   conteo.estado === 'Completado' ? '#155724' : '#721c24',
                            border: conteo.estado === 'Corregido' ? '2px solid #f57c00' : 'none',
                            boxShadow: conteo.estado === 'Corregido' ? '0 2px 4px rgba(255, 152, 0, 0.3)' : 'none',
                            textTransform: conteo.estado === 'Corregido' ? 'uppercase' : 'none',
                            letterSpacing: conteo.estado === 'Corregido' ? '0.5px' : 'normal'
                          }}>
                            {conteo.estado === 'Corregido' ? '✅ CORREGIDO' : (conteo.estado || 'Completado')}
                          </span>
                        </td>
                        <td style={{ padding: '8px 6px', fontSize: '0.75rem', borderRight: '1px solid #dee2e6', color: '#495057', fontWeight: '500' }}>
                          {conteo.estado === 'Corregido' && conteo.cantidadAnterior ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                              <div style={{ fontSize: '0.7rem', color: '#856404', fontWeight: 'bold' }}>
                                {conteo.cantidadAnterior} → {conteo.cantidad}
                              </div>
                              <div style={{ fontSize: '0.65rem', color: '#6c757d' }}>
                                {conteo.fechaHora || 'N/A'}
                              </div>
                            </div>
                          ) : (
                            conteo.fechaHora || 'N/A'
                          )}
                        </td>
                        <td style={{ padding: '8px 6px', textAlign: 'center' }}>
                          <button
                            onClick={() => corregirConteo(conteo)}
                            disabled={operacionesEnProgreso.has(`${conteo.numero}_${Date.now()}`)}
                            style={{
                              padding: '4px 8px', 
                              backgroundColor: operacionesEnProgreso.has(`${conteo.numero}_${Date.now()}`) ? '#6c757d' : '#007bff', 
                              color: 'white',
                              border: 'none',
                              borderRadius: '3px', 
                              cursor: operacionesEnProgreso.has(`${conteo.numero}_${Date.now()}`) ? 'not-allowed' : 'pointer',
                              fontSize: '0.7rem',
                              fontWeight: 'bold'
                            }}
                          >
                            {operacionesEnProgreso.has(`${conteo.numero}_${Date.now()}`) ? '⏳' : '✏️'} Corregir
                          </button>
                        </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ 
                  backgroundColor: '#f8f9fa',
                  borderTop: '2px solid #dee2e6',
                  fontWeight: 'bold'
                }}>
                  <td style={{ padding: '12px 6px', textAlign: 'center', fontSize: '0.9rem', color: '#495057' }}>
                    -
                  </td>
                  <td style={{ padding: '12px 6px', textAlign: 'center', fontSize: '0.9rem', color: '#495057' }}>
                    TOTAL
                  </td>
                  <td style={{ padding: '12px 6px', textAlign: 'center', fontSize: '0.9rem', color: '#495057' }}>
                    -
                  </td>
                  <td style={{ padding: '12px 6px', textAlign: 'center', fontSize: '0.9rem', color: '#495057' }}>
                    -
                  </td>
                  <td style={{ padding: '12px 6px', textAlign: 'center', fontSize: '0.9rem', color: '#495057' }}>
                    -
                  </td>
                  <td style={{ padding: '12px 6px', textAlign: 'center', fontSize: '0.9rem', color: '#495057' }}>
                    -
                  </td>
                  <td style={{ padding: '12px 6px', textAlign: 'center', fontSize: '0.9rem', color: '#495057' }}>
                    -
                  </td>
                  <td style={{ 
                    padding: '12px 6px', 
                    textAlign: 'center', 
                    fontWeight: 'bold',
                    fontSize: '1rem',
                    color: '#dc3545',
                    backgroundColor: '#fff5f5'
                  }}>
                    {conteosFiltrados.reduce((total, conteo) => total + (parseInt(conteo.cantidad) || 0), 0)}
                  </td>
                  <td style={{ padding: '12px 6px', textAlign: 'center', fontSize: '0.9rem', color: '#495057' }}>
                    -
                  </td>
                  <td style={{ padding: '12px 6px', textAlign: 'center', fontSize: '0.9rem', color: '#495057' }}>
                    -
                  </td>
                  <td style={{ padding: '12px 6px', textAlign: 'center', fontSize: '0.9rem', color: '#495057' }}>
                    -
                  </td>
                </tr>
              </tfoot>
            </table>
              </div>
            )}
            </>
          )}
          </div>

          {/* Footer informativo */}
          <div style={{ 
            marginTop: '20px', 
            padding: '15px', 
            backgroundColor: '#e9ecef', 
            borderRadius: '8px',
            fontSize: '0.9rem',
            color: '#6c757d'
          }}>
            <p style={{ margin: 0 }}>
              <strong>📊 Datos:</strong> {conteos.length} conteos totales | {conteosFiltrados.length} conteos filtrados | 
              Última actualización de datos: {lastUpdated ? lastUpdated.toLocaleString() : 'N/A'}
            </p>
          </div>
        </main>
        </div>
        </div>
      )}

      {/* Helper de conexión */}
      {showConnectionHelper && (
        <ConnectionHelper onClose={() => setShowConnectionHelper(false)} />
      )}

      {showApiKeyConfig && (
        <ApiKeyConfig 
          onApiKeyConfigured={handleApiKeyConfigured}
          onClose={() => setShowApiKeyConfig(false)}
        />
      )}
    </>
  );
}

export default App;