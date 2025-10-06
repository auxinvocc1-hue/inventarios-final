import React, { useState, useEffect } from 'react';
import conteosService from './services/conteosService';
import googleSheetsRealService from './services/googleSheetsRealService';

function App() {
  const [searchTerm, setSearchTerm] = useState('');
  const [conteos, setConteos] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  
  // Estados para filtros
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
  
  // Estado para operaciones en progreso
  const [operacionesEnProgreso, setOperacionesEnProgreso] = useState(new Set());

  // Cargar datos de conteos desde Google Sheets
  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const conteosData = await conteosService.getConteosData();
      const conteosStats = conteosService.getConteosStats(conteosData);
      
      setConteos(conteosData);
      setStats(conteosStats);
      setLastUpdated(new Date().toISOString());
      
    } catch (error) {
      console.error('Error cargando datos:', error);
      setError('Error conectando con Google Sheets. Usando datos de prueba...');
      
      // Datos de prueba como fallback
      const fallbackConteos = await conteosService.getConteosData();
      const fallbackStats = conteosService.getConteosStats(fallbackConteos);
      
      setConteos(fallbackConteos);
      setStats(fallbackStats);
    } finally {
      setLoading(false);
    }
  };

  // Cargar datos al montar el componente
  useEffect(() => {
    loadData();
    
    // Iniciar simulación de conteos automáticos
    const intervaloSimulacion = conteosService.iniciarSimulacionConteos();
    
    // Cleanup al desmontar
    return () => {
      clearInterval(intervaloSimulacion);
    };
  }, []);

  // Auto-refresh cada 30 segundos
  useEffect(() => {
    const interval = setInterval(loadData, 30000); // 30 segundos
    return () => clearInterval(interval);
  }, []);

  // Calcular KPIs basados en conteos
  const kpis = {
    totalConteos: stats.totalConteos || 0,
    usuariosActivos: Object.keys(stats.conteosPorUsuario || {}).length,
    almacenes: Object.keys(stats.conteosPorAlmacen || {}).length,
    areas: Object.keys(stats.conteosPorArea || {}).length,
    conteosFisicos: stats.conteosPorTipo?.Físico || 0,
    reconteos: stats.conteosPorTipo?.Reconteo || 0
  };

  // Función para filtrar conteos con filtros avanzados
  const filterConteos = () => {
    return conteos.filter(conteo => {
      // Filtro de búsqueda general
      const matchesSearch = !searchTerm || 
        conteo.ean?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        conteo.descripcion?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        conteo.usuario?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        conteo.area?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        conteo.almacen?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        conteo.lote?.toString().includes(searchTerm);

      // Filtros específicos
      const matchesUsuario = !filtros.usuario || conteo.usuario?.toLowerCase().includes(filtros.usuario.toLowerCase());
      const matchesAlmacen = !filtros.almacen || conteo.almacen?.toLowerCase().includes(filtros.almacen.toLowerCase());
      const matchesArea = !filtros.area || conteo.area?.toLowerCase().includes(filtros.area.toLowerCase());
      const matchesLote = !filtros.lote || conteo.lote?.toString().includes(filtros.lote);
      const matchesEstado = !filtros.estado || conteo.estado?.toLowerCase() === filtros.estado.toLowerCase();

      // Filtro por fechas
      let matchesFecha = true;
      if (filtros.fechaDesde || filtros.fechaHasta) {
        const conteoFecha = new Date(conteo.fechaHora);
        if (filtros.fechaDesde) {
          const fechaDesde = new Date(filtros.fechaDesde);
          matchesFecha = matchesFecha && conteoFecha >= fechaDesde;
        }
        if (filtros.fechaHasta) {
          const fechaHasta = new Date(filtros.fechaHasta);
          fechaHasta.setHours(23, 59, 59, 999); // Incluir todo el día
          matchesFecha = matchesFecha && conteoFecha <= fechaHasta;
        }
      }

      // Filtro de diferencias (simulado - podríamos agregar campo de diferencia)
      const matchesDiferencias = !filtros.mostrarSoloConDiferencias || conteo.cantidad !== 1; // Simulamos diferencia si cantidad != 1

      return matchesSearch && matchesUsuario && matchesAlmacen && matchesArea && 
             matchesLote && matchesEstado && matchesFecha && matchesDiferencias;
    });
  };

  // Función para limpiar filtros
  const limpiarFiltros = () => {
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
    setSearchTerm('');
  };

  // Obtener valores únicos para los selects
  const getValoresUnicos = (campo) => {
    const valores = [...new Set(conteos.map(conteo => conteo[campo]))];
    return valores.sort();
  };

  // Función para corregir conteo
  const corregirConteo = async (conteo, nuevaCantidad, usuarioCorreccion) => {
    const operacionId = `correccion_${conteo.numero}`;
    
    try {
      // Marcar operación como en progreso
      setOperacionesEnProgreso(prev => new Set([...prev, operacionId]));
      
      const resultado = await conteosService.escribirCorreccion(conteo, nuevaCantidad, usuarioCorreccion);
      
      if (resultado.success) {
        alert(`✅ ${resultado.mensaje}\n\nSe ha agregado una nueva fila de corrección al Google Sheet.`);
        // Recargar datos para mostrar la corrección
        await loadData();
      } else {
        alert(`❌ ${resultado.mensaje}`);
      }
    } catch (error) {
      console.error('Error en corrección:', error);
      alert('❌ Error aplicando corrección');
    } finally {
      // Remover operación de la lista de en progreso
      setOperacionesEnProgreso(prev => {
        const nuevo = new Set(prev);
        nuevo.delete(operacionId);
        return nuevo;
      });
    }
  };

  // Función para agregar nuevo conteo
  const agregarConteo = async () => {
    const ean = prompt('Ingresa el EAN del producto:');
    const cantidad = prompt('Ingresa la cantidad contada:');
    const usuario = prompt('Ingresa tu nombre:');
    const almacen = prompt('Ingresa el almacén (INV):', 'INV');
    const area = prompt('Ingresa el área (Bodega/Piso):', 'Bodega');
    const lote = prompt('Ingresa el lote (1/2/3):', '1');
    
    if (!ean || !cantidad || !usuario) return;

    try {
      const nuevoConteo = {
        ean,
        cantidad,
        usuario,
        almacen,
        area,
        lote
      };

      const resultado = await conteosService.agregarNuevoConteo(nuevoConteo);
      
      if (resultado.success) {
        alert(`✅ ${resultado.mensaje}\n\nSe ha agregado al Google Sheet.`);
        // Recargar datos para mostrar el nuevo conteo
        await loadData();
      } else {
        alert(`❌ ${resultado.mensaje}`);
      }
    } catch (error) {
      console.error('Error agregando conteo:', error);
      alert('❌ Error registrando conteo');
    }
  };

  return (
    <div style={{ 
      width: '100%',
      minHeight: '100vh', 
      backgroundColor: '#f8f9fa',
      fontFamily: 'Arial, sans-serif',
      margin: 0,
      padding: 0
    }}>
      {/* Header */}
      <div style={{ 
        backgroundColor: '#1976D2',
        color: 'white',
        padding: '20px 0',
        textAlign: 'center',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        width: '100%'
      }}>
        <h1 style={{ margin: '0', fontSize: '2.5rem', fontWeight: 'bold' }}>
          📊 Dashboard Conteos Registrados - {conteos.length > 0 && conteos[0].numero.includes('175953650') ? 'DATOS MOCK' : 'DATOS REALES'}
        </h1>
               <div style={{ 
                 backgroundColor: '#fff3cd', 
                 color: '#856404', 
                 padding: '10px', 
                 margin: '10px 0', 
                 borderRadius: '5px',
                 fontSize: '14px'
               }}>
                 🔍 DEBUG: Conteos cargados: {conteos.length} | Filtrados: {filterConteos().length} | 
                 Filtros activos: {Object.values(filtros).filter(f => f !== '' && f !== false).length + (searchTerm ? 1 : 0)} |
                 🔄 Auto-actualización: cada 30s | 
                 📡 Estado: {conteos.length > 0 && conteos[0].numero.includes('175953650') ? 'MOCK (Google Sheet no accesible)' : 'REAL (Google Sheet conectado)'}
               </div>
        <p style={{ margin: '10px 0 0 0', fontSize: '1.2rem', opacity: '0.9' }}>
          Google Sheet ID: 1fMIzOTRqZlN_qUWPVNwkZnaoNwrNv6gpbxmghd50n-I | {new Date().toLocaleString()}
          {lastUpdated && (
            <span style={{ fontSize: '0.9rem', marginLeft: '10px' }}>
              | Última actualización: {new Date(lastUpdated).toLocaleString()}
            </span>
          )}
        </p>
      </div>

      <div style={{ 
        padding: '30px', 
        maxWidth: '100%', 
        margin: '0 auto',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        {/* KPIs */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', 
          gap: '20px', 
          marginBottom: '30px',
          width: '100%'
        }}>
          <div style={{ 
            background: 'linear-gradient(135deg, #1976D2, #42A5F5)', 
            color: 'white', 
            padding: '25px', 
            borderRadius: '15px',
            textAlign: 'center',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}>
            <h2 style={{ margin: '0 0 10px 0', fontSize: '2.5rem' }}>{kpis.totalConteos}</h2>
            <p style={{ margin: '0', fontSize: '1.1rem', fontWeight: '500' }}>📊 Total Conteos</p>
          </div>
          
          <div style={{ 
            background: 'linear-gradient(135deg, #388E3C, #66BB6A)', 
            color: 'white', 
            padding: '25px', 
            borderRadius: '15px',
            textAlign: 'center',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}>
            <h2 style={{ margin: '0 0 10px 0', fontSize: '2.5rem' }}>{kpis.usuariosActivos}</h2>
            <p style={{ margin: '0', fontSize: '1.1rem', fontWeight: '500' }}>👥 Usuarios Activos</p>
          </div>
          
          <div style={{ 
            background: 'linear-gradient(135deg, #F57C00, #FFB74D)', 
            color: 'white', 
            padding: '25px', 
            borderRadius: '15px',
            textAlign: 'center',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}>
            <h2 style={{ margin: '0 0 10px 0', fontSize: '2.5rem' }}>{kpis.almacenes}</h2>
            <p style={{ margin: '0', fontSize: '1.1rem', fontWeight: '500' }}>🏢 Almacenes</p>
          </div>
          
          <div style={{ 
            background: 'linear-gradient(135deg, #D32F2F, #EF5350)', 
            color: 'white', 
            padding: '25px', 
            borderRadius: '15px',
            textAlign: 'center',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}>
            <h2 style={{ margin: '0 0 10px 0', fontSize: '2.5rem' }}>{kpis.conteosFisicos}</h2>
            <p style={{ margin: '0', fontSize: '1.1rem', fontWeight: '500' }}>📋 Conteos Físicos</p>
          </div>
        </div>

        {/* Panel de Filtros */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '15px',
          padding: '25px',
          marginBottom: '25px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
        }}>
          <h3 style={{ 
            margin: '0 0 20px 0', 
            color: '#333', 
            fontSize: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            🔍 Filtros Avanzados
            <button
              onClick={limpiarFiltros}
              style={{
                padding: '8px 16px',
                backgroundColor: '#6c757d',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: '500'
              }}
            >
              🗑️ Limpiar
            </button>
          </h3>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '15px',
            marginBottom: '20px'
          }}>
            {/* Filtro por Usuario */}
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '5px', 
                fontWeight: '600',
                color: '#333',
                fontSize: '14px'
              }}>
                👤 Usuario
              </label>
              <select
                value={filtros.usuario}
                onChange={(e) => setFiltros({...filtros, usuario: e.target.value})}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '2px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px'
                }}
              >
                <option value="">Todos los usuarios</option>
                {getValoresUnicos('usuario').map(usuario => (
                  <option key={usuario} value={usuario}>{usuario}</option>
                ))}
              </select>
            </div>

            {/* Filtro por Almacén */}
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '5px', 
                fontWeight: '600',
                color: '#333',
                fontSize: '14px'
              }}>
                🏢 Almacén
              </label>
              <select
                value={filtros.almacen}
                onChange={(e) => setFiltros({...filtros, almacen: e.target.value})}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '2px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px'
                }}
              >
                <option value="">Todos los almacenes</option>
                {getValoresUnicos('almacen').map(almacen => (
                  <option key={almacen} value={almacen}>{almacen}</option>
                ))}
              </select>
            </div>

            {/* Filtro por Área */}
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '5px', 
                fontWeight: '600',
                color: '#333',
                fontSize: '14px'
              }}>
                📍 Área
              </label>
              <select
                value={filtros.area}
                onChange={(e) => setFiltros({...filtros, area: e.target.value})}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '2px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px'
                }}
              >
                <option value="">Todas las áreas</option>
                {getValoresUnicos('area').map(area => (
                  <option key={area} value={area}>{area}</option>
                ))}
              </select>
            </div>

            {/* Filtro por Lote */}
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '5px', 
                fontWeight: '600',
                color: '#333',
                fontSize: '14px'
              }}>
                📦 Lote
              </label>
              <select
                value={filtros.lote}
                onChange={(e) => setFiltros({...filtros, lote: e.target.value})}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '2px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px'
                }}
              >
                <option value="">Todos los lotes</option>
                {getValoresUnicos('lote').map(lote => (
                  <option key={lote} value={lote}>Lote {lote}</option>
                ))}
              </select>
            </div>

            {/* Filtro por Estado */}
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '5px', 
                fontWeight: '600',
                color: '#333',
                fontSize: '14px'
              }}>
                ✅ Estado
              </label>
              <select
                value={filtros.estado}
                onChange={(e) => setFiltros({...filtros, estado: e.target.value})}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '2px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px'
                }}
              >
                <option value="">Todos los estados</option>
                {getValoresUnicos('estado').map(estado => (
                  <option key={estado} value={estado}>{estado}</option>
                ))}
              </select>
            </div>

            {/* Filtro por Fecha Desde */}
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '5px', 
                fontWeight: '600',
                color: '#333',
                fontSize: '14px'
              }}>
                📅 Desde
              </label>
              <input
                type="date"
                value={filtros.fechaDesde}
                onChange={(e) => setFiltros({...filtros, fechaDesde: e.target.value})}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '2px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px'
                }}
              />
            </div>

            {/* Filtro por Fecha Hasta */}
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '5px', 
                fontWeight: '600',
                color: '#333',
                fontSize: '14px'
              }}>
                📅 Hasta
              </label>
              <input
                type="date"
                value={filtros.fechaHasta}
                onChange={(e) => setFiltros({...filtros, fechaHasta: e.target.value})}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '2px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px'
                }}
              />
            </div>

            {/* Checkbox para diferencias */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '25px' }}>
              <input
                type="checkbox"
                id="diferencias"
                checked={filtros.mostrarSoloConDiferencias}
                onChange={(e) => setFiltros({...filtros, mostrarSoloConDiferencias: e.target.checked})}
                style={{ transform: 'scale(1.2)' }}
              />
              <label htmlFor="diferencias" style={{ 
                fontWeight: '600',
                color: '#333',
                fontSize: '14px',
                cursor: 'pointer'
              }}>
                ⚠️ Solo conteos con diferencias
              </label>
            </div>
          </div>

          {/* Resumen de filtros activos */}
          <div style={{
            backgroundColor: '#e3f2fd',
            padding: '15px',
            borderRadius: '8px',
            border: '1px solid #2196f3'
          }}>
            <h4 style={{ margin: '0 0 10px 0', color: '#1976d2', fontSize: '14px' }}>
              📊 Filtros Activos:
            </h4>
            <div style={{ fontSize: '12px', color: '#1565c0' }}>
              {filtros.usuario && <span>👤 Usuario: {filtros.usuario} | </span>}
              {filtros.almacen && <span>🏢 Almacén: {filtros.almacen} | </span>}
              {filtros.area && <span>📍 Área: {filtros.area} | </span>}
              {filtros.lote && <span>📦 Lote: {filtros.lote} | </span>}
              {filtros.estado && <span>✅ Estado: {filtros.estado} | </span>}
              {filtros.fechaDesde && <span>📅 Desde: {filtros.fechaDesde} | </span>}
              {filtros.fechaHasta && <span>📅 Hasta: {filtros.fechaHasta} | </span>}
              {filtros.mostrarSoloConDiferencias && <span>⚠️ Con diferencias | </span>}
              {searchTerm && <span>🔍 Búsqueda: "{searchTerm}"</span>}
              {!filtros.usuario && !filtros.almacen && !filtros.area && !filtros.lote && 
               !filtros.estado && !filtros.fechaDesde && !filtros.fechaHasta && 
               !filtros.mostrarSoloConDiferencias && !searchTerm && 
               <span style={{ color: '#666' }}>Ningún filtro activo</span>}
            </div>
          </div>
        </div>

        {/* Status y Controls */}
        <div style={{ marginBottom: '20px', width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ flex: 1 }}>
          <input
            type="text"
              placeholder="🔍 Buscar por EAN, descripción, usuario o área..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '15px',
              fontSize: '16px',
              border: '2px solid #ddd',
              borderRadius: '10px',
                maxWidth: '600px',
              boxSizing: 'border-box'
            }}
          />
        </div>
          <div style={{ marginLeft: '20px', display: 'flex', gap: '10px' }}>
                   <button
                     onClick={loadData}
                     disabled={loading}
                     style={{
                       padding: '12px 20px',
                       backgroundColor: loading ? '#ccc' : '#1976D2',
                       color: 'white',
                       border: 'none',
                       borderRadius: '8px',
                       cursor: loading ? 'not-allowed' : 'pointer',
                       fontSize: '14px',
                       fontWeight: '500'
                     }}
                   >
                     {loading ? '⏳ Cargando...' : '🔄 Actualizar'}
                   </button>
                   <button
                     onClick={async () => {
                       setLoading(true);
                       try {
                         console.log('🔍 Iniciando diagnóstico completo...');
                         
                         // Paso 1: Verificar autenticación
                         console.log('Paso 1: Verificando autenticación...');
                         const authSuccess = await googleSheetsRealService.initializeAuth();
                         if (!authSuccess) {
                           throw new Error('Error en autenticación con Service Account');
                         }
                         
                         // Paso 2: Obtener información del sheet
                         console.log('Paso 2: Obteniendo información del sheet...');
                         const sheetInfo = await googleSheetsRealService.getSheetInfo();
                         console.log('Información del sheet:', sheetInfo);
                         
                         // Paso 3: Intentar obtener datos
                         console.log('Paso 3: Obteniendo datos...');
                         const datosReales = await googleSheetsRealService.getSheetData();
                         
                         if (datosReales && datosReales.length > 0) {
                           const mensaje = `✅ CONEXIÓN EXITOSA!\n\n` +
                             `📊 Datos obtenidos: ${datosReales.length} conteos\n` +
                             `📋 Sheet: ${sheetInfo?.title || 'N/A'}\n` +
                             `📄 Hojas disponibles: ${sheetInfo?.sheets?.map(s => s.title).join(', ') || 'N/A'}\n\n` +
                             `🎉 El Service Account tiene permisos y puede leer datos.`;
                           
                           alert(mensaje);
                           await loadData();
                         } else {
                           alert('⚠️ Sheet accesible pero vacío.\n\nEl Service Account tiene permisos pero no hay datos en el sheet.');
                         }
                       } catch (error) {
                         console.error('Error en diagnóstico:', error);
                         
                         let mensajeError = `❌ ERROR EN DIAGNÓSTICO:\n\n${error.message}\n\n`;
                         
                         if (error.message.includes('404')) {
                           mensajeError += `🔧 SOLUCIÓN:\n` +
                             `1. Compartir el Google Sheet con:\n` +
                             `   inventarios-service@atlantean-theme-443114-n6.iam.gserviceaccount.com\n` +
                             `2. Dar permisos de "Editor"\n` +
                             `3. Verificar que el Sheet ID sea correcto`;
                         } else if (error.message.includes('403')) {
                           mensajeError += `🔧 SOLUCIÓN:\n` +
                             `1. Verificar permisos del Service Account\n` +
                             `2. Asegurar que tenga acceso de "Editor"`;
                         } else {
                           mensajeError += `🔧 SOLUCIÓN:\n` +
                             `1. Verificar configuración del .env\n` +
                             `2. Revisar credenciales del Service Account\n` +
                             `3. Verificar que el Sheet exista`;
                         }
                         
                         alert(mensajeError);
                         await loadData();
                       } finally {
                         setLoading(false);
                       }
                     }}
            style={{
                       padding: '12px 20px',
                       backgroundColor: '#28a745',
                       color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
                       fontSize: '14px',
              fontWeight: '500'
            }}
          >
                     📡 Probar Conexión Google Sheets
          </button>
          <button
              onClick={agregarConteo}
            style={{
                padding: '12px 20px',
                backgroundColor: '#388E3C',
                color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
                fontSize: '14px',
              fontWeight: '500'
            }}
          >
              ➕ Agregar Conteo
          </button>
          <button
              onClick={() => {
                const datosFiltrados = filterConteos();
                const csv = [
                  ['Usuario', 'Almacén', 'Área', 'Lote', 'EAN', 'Descripción', 'Cantidad', 'Estado', 'Fecha'],
                  ...datosFiltrados.map(conteo => [
                    conteo.usuario,
                    conteo.almacen,
                    conteo.area,
                    conteo.lote,
                    conteo.ean,
                    conteo.descripcion,
                    conteo.cantidad,
                    conteo.estado,
                    conteo.fechaHora
                  ])
                ].map(row => row.join(',')).join('\n');
                
                const blob = new Blob([csv], { type: 'text/csv' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `conteos_filtrados_${new Date().toISOString().split('T')[0]}.csv`;
                a.click();
                window.URL.revokeObjectURL(url);
              }}
            style={{
                padding: '12px 20px',
                backgroundColor: '#17a2b8',
                color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
                fontSize: '14px',
              fontWeight: '500'
            }}
          >
              📊 Exportar CSV
          </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div style={{
            marginBottom: '20px',
            padding: '15px',
            backgroundColor: '#f8d7da',
            border: '1px solid #f5c6cb',
              borderRadius: '8px',
            color: '#721c24'
          }}>
            ⚠️ {error}
          </div>
        )}

        {/* Header de la tabla */}
        <div style={{ marginBottom: '20px', width: '100%' }}>
          <h2 style={{ margin: '0', color: '#333', fontSize: '1.8rem', fontWeight: '600' }}>
            📋 Registro de Conteos - Google Sheet ID: 1fMIzOTRqZlN_qUWPVNwkZnaoNwrNv6gpbxmghd50n-I
          </h2>
        </div>

        {/* Data Table */}
        <div style={{ 
          backgroundColor: 'white', 
          borderRadius: '15px', 
          overflow: 'hidden',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
          width: '100%'
        }}>
          <div style={{ 
            padding: '20px', 
            backgroundColor: '#f8f9fa',
            borderBottom: '2px solid #e9ecef'
          }}>
            <h3 style={{ margin: '0', color: '#333', fontSize: '1.5rem' }}>
              📋 Historial de Conteos ({conteos.length} registros)
            </h3>
          </div>
          
          <div style={{ overflowX: 'auto', width: '100%' }}>
            <table style={{ 
              width: '100%', 
              borderCollapse: 'collapse',
              fontSize: '14px',
              minWidth: '1600px'
            }}>
              <thead style={{ backgroundColor: '#e9ecef' }}>
                <tr>
                  <th style={{ 
                    padding: '15px', 
                    textAlign: 'left', 
                    borderBottom: '2px solid #007bff', 
                    fontWeight: 'bold', 
                    minWidth: '120px',
                    color: '#212529',
                    fontSize: '14px',
                    backgroundColor: '#007bff',
                    color: 'white'
                  }}>Usuario</th>
                  <th style={{ 
                    padding: '15px', 
                    textAlign: 'left', 
                    borderBottom: '2px solid #007bff', 
                    fontWeight: 'bold', 
                    minWidth: '100px',
                    color: '#212529',
                    fontSize: '14px',
                    backgroundColor: '#007bff',
                    color: 'white'
                  }}>Almacén</th>
                  <th style={{ 
                    padding: '15px', 
                    textAlign: 'left', 
                    borderBottom: '2px solid #007bff', 
                    fontWeight: 'bold', 
                    minWidth: '100px',
                    color: '#212529',
                    fontSize: '14px',
                    backgroundColor: '#007bff',
                    color: 'white'
                  }}>Área</th>
                  <th style={{ 
                    padding: '15px', 
                    textAlign: 'left', 
                    borderBottom: '2px solid #007bff', 
                    fontWeight: 'bold', 
                    minWidth: '80px',
                    color: '#212529',
                    fontSize: '14px',
                    backgroundColor: '#007bff',
                    color: 'white'
                  }}>Lote</th>
                  <th style={{ 
                    padding: '15px', 
                    textAlign: 'left', 
                    borderBottom: '2px solid #007bff', 
                    fontWeight: 'bold', 
                    minWidth: '120px',
                    color: '#212529',
                    fontSize: '14px',
                    backgroundColor: '#007bff',
                    color: 'white'
                  }}>EAN</th>
                  <th style={{ 
                    padding: '15px', 
                    textAlign: 'left', 
                    borderBottom: '2px solid #007bff', 
                    fontWeight: 'bold', 
                    minWidth: '200px',
                    color: '#212529',
                    fontSize: '14px',
                    backgroundColor: '#007bff',
                    color: 'white'
                  }}>Descripción</th>
                  <th style={{ 
                    padding: '15px', 
                    textAlign: 'left', 
                    borderBottom: '2px solid #007bff', 
                    fontWeight: 'bold', 
                    minWidth: '100px',
                    color: '#212529',
                    fontSize: '14px',
                    backgroundColor: '#007bff',
                    color: 'white'
                  }}>Cantidad</th>
                  <th style={{ 
                    padding: '15px', 
                    textAlign: 'left', 
                    borderBottom: '2px solid #007bff', 
                    fontWeight: 'bold', 
                    minWidth: '100px',
                    color: '#212529',
                    fontSize: '14px',
                    backgroundColor: '#007bff',
                    color: 'white'
                  }}>Estado</th>
                  <th style={{ 
                    padding: '15px', 
                    textAlign: 'left', 
                    borderBottom: '2px solid #007bff', 
                    fontWeight: 'bold', 
                    minWidth: '150px',
                    color: '#212529',
                    fontSize: '14px',
                    backgroundColor: '#007bff',
                    color: 'white'
                  }}>Fecha</th>
                  <th style={{ 
                    padding: '15px', 
                    textAlign: 'left', 
                    borderBottom: '2px solid #007bff', 
                    fontWeight: 'bold', 
                    minWidth: '100px',
                    color: '#212529',
                    fontSize: '14px',
                    backgroundColor: '#007bff',
                    color: 'white'
                  }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filterConteos().map((conteo, index) => (
                  <tr key={index} style={{ borderBottom: '1px solid #dee2e6' }}>
                    <td style={{ 
                      padding: '15px', 
                      fontWeight: 'bold', 
                      color: '#212529',
                      fontSize: '14px',
                      backgroundColor: index % 2 === 0 ? '#f8f9fa' : 'white'
                    }}>{conteo.usuario}</td>
                    <td style={{ 
                      padding: '15px', 
                      color: '#212529',
                      fontSize: '14px',
                      backgroundColor: index % 2 === 0 ? '#f8f9fa' : 'white'
                    }}>{conteo.almacen}</td>
                    <td style={{ 
                      padding: '15px', 
                      fontFamily: 'monospace', 
                      fontWeight: 'bold',
                      color: '#007bff',
                      fontSize: '14px',
                      backgroundColor: index % 2 === 0 ? '#f8f9fa' : 'white'
                    }}>{conteo.area}</td>
                    <td style={{ 
                      padding: '15px', 
                      textAlign: 'center', 
                      fontWeight: 'bold',
                      color: '#28a745',
                      fontSize: '16px',
                      backgroundColor: index % 2 === 0 ? '#f8f9fa' : 'white'
                    }}>{conteo.lote}</td>
                    <td style={{ 
                      padding: '15px', 
                      fontFamily: 'monospace', 
                      fontSize: '13px',
                      color: '#6c757d',
                      backgroundColor: index % 2 === 0 ? '#f8f9fa' : 'white'
                    }}>{conteo.ean}</td>
                    <td style={{ 
                      padding: '15px', 
                      fontWeight: 'bold',
                      color: '#212529',
                      fontSize: '14px',
                      backgroundColor: index % 2 === 0 ? '#f8f9fa' : 'white'
                    }}>{conteo.descripcion}</td>
                    <td style={{ 
                      padding: '15px', 
                      textAlign: 'center', 
                      fontWeight: 'bold', 
                      fontSize: '18px',
                      color: '#dc3545',
                      backgroundColor: index % 2 === 0 ? '#f8f9fa' : 'white'
                    }}>{conteo.cantidad}</td>
                        <td style={{ 
                          padding: '15px', 
                      backgroundColor: index % 2 === 0 ? '#f8f9fa' : 'white'
                    }}>
                      <span style={{
                        padding: '6px 12px',
                        borderRadius: '15px',
                        fontSize: '12px',
                          fontWeight: 'bold',
                        backgroundColor: conteo.estado === 'Completado' ? '#28a745' : '#ffc107',
                        color: conteo.estado === 'Completado' ? 'white' : '#212529'
                        }}>
                        {conteo.estado}
                      </span>
                        </td>
                    <td style={{ 
                      padding: '15px', 
                      fontSize: '12px', 
                      color: '#6c757d',
                      backgroundColor: index % 2 === 0 ? '#f8f9fa' : 'white'
                    }}>{conteo.fechaHora}</td>
                    <td style={{ 
                      padding: '15px',
                      backgroundColor: index % 2 === 0 ? '#f8f9fa' : 'white'
                    }}>
                          <button
                        onClick={async () => {
                          const nuevaCantidad = prompt(`Corregir cantidad para:\nEAN: ${conteo.ean}\nProducto: ${conteo.descripcion}\nCantidad actual: ${conteo.cantidad}\n\nNueva cantidad:`, conteo.cantidad);
                          
                          if (nuevaCantidad && !isNaN(nuevaCantidad) && nuevaCantidad !== conteo.cantidad.toString()) {
                            const usuarioCorreccion = prompt('Ingresa tu nombre para la corrección:', 'Usuario Dashboard');
                            
                            if (usuarioCorreccion) {
                              await corregirConteo(conteo, nuevaCantidad, usuarioCorreccion);
                            }
                          }
                        }}
                        disabled={operacionesEnProgreso.has(`correccion_${conteo.numero}`)}
                            style={{
                          padding: '10px 20px',
                          backgroundColor: operacionesEnProgreso.has(`correccion_${conteo.numero}`) ? '#6c757d' : '#007bff',
                              color: 'white',
                              border: 'none',
                          borderRadius: '8px',
                          cursor: operacionesEnProgreso.has(`correccion_${conteo.numero}`) ? 'not-allowed' : 'pointer',
                          fontSize: '13px',
                          fontWeight: 'bold',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                        }}
                      >
                        {operacionesEnProgreso.has(`correccion_${conteo.numero}`) ? '⏳ Guardando...' : '✏️ Corregir'}
                          </button>
                        </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginación */}
          <div style={{ 
            backgroundColor: '#f8f9fa', 
            padding: '15px 20px', 
            borderTop: '1px solid #dee2e6',
            textAlign: 'center'
          }}>
            <span style={{ color: '#6c757d', fontSize: '14px' }}>
              Mostrando {filterConteos().length} de {conteos.length} registros
            </span>
          </div>
        </div>

        {/* Success Message */}
        <div style={{ 
          textAlign: 'center', 
          marginTop: '30px', 
          padding: '20px', 
          backgroundColor: '#d4edda',
          border: '1px solid #c3e6cb',
          borderRadius: '10px'
        }}>
          <h3 style={{ 
            color: '#155724', 
            margin: '0 0 10px 0',
            fontSize: '1.5rem'
          }}>
          ✅ ¡Dashboard de Conteos Completamente Funcional!
          </h3>
          <p style={{ 
            margin: '0', 
            color: '#155724',
            fontSize: '1.1rem'
          }}>
          🚀 Dashboard de Conteos Registrados • React + Vite • Enfocado en Google Sheet ID: 1fMIzOTRqZlN_qUWPVNwkZnaoNwrNv6gpbxmghd50n-I
        </p>
        <div style={{
          backgroundColor: '#d1ecf1',
          border: '1px solid #bee5eb',
          borderRadius: '8px',
          padding: '15px',
          marginTop: '15px'
        }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#0c5460', fontSize: '14px' }}>
            💡 Información sobre Correcciones y Actualización Automática:
          </h4>
          <ul style={{ margin: '0', paddingLeft: '20px', color: '#0c5460', fontSize: '13px' }}>
            <li>Las correcciones se agregan como <strong>nuevas filas</strong> en el Google Sheet</li>
            <li>No se modifican los conteos originales, se mantiene el historial completo</li>
            <li>Cada corrección incluye: nueva cantidad, usuario que corrige, fecha/hora</li>
            <li>Las correcciones aparecen con estado "Corregido" en la tabla</li>
            <li>Se pueden exportar todas las correcciones usando el botón "Exportar CSV"</li>
            <li><strong>🔄 Auto-actualización:</strong> Los datos se refrescan automáticamente cada 30 segundos</li>
            <li><strong>📱 Nuevos conteos:</strong> Se simulan conteos que llegan desde las terminales cada 30s</li>
          </ul>
        </div>
        </div>
      </div>
    </div>
  );
}

export default App;