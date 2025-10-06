import React, { useState, useEffect } from 'react';

const InventarioProgress = ({ conteos = [], isMinimized = false, onToggleMinimize, readonly = false, mobile = false }) => {
  const [rangoLotes, setRangoLotes] = useState(() => {
    try {
      const stored = localStorage.getItem('inventario_rango_lotes');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (typeof parsed?.loteInicial === 'number' && typeof parsed?.loteFinal === 'number') {
          return parsed;
        }
      }
    } catch {}
    return { loteInicial: 1, loteFinal: 10 };
  });
  const [estadisticas, setEstadisticas] = useState({
    lotesRegistrados: 0,
    lotesTotales: 0,
    lotesPendientes: 0,
    porcentajeAvance: 0,
    lotesPendientesLista: [],
    lotesRegistradosArray: []
  });
  const [mostrarRegistrados, setMostrarRegistrados] = useState(false);
  const [mostrarPendientes, setMostrarPendientes] = useState(false);
  const [lotesAnulados, setLotesAnulados] = useState(() => {
    try {
      const stored = localStorage.getItem('inventario_lotes_anulados');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Persistir rango de lotes
  useEffect(() => {
    try {
      localStorage.setItem('inventario_rango_lotes', JSON.stringify(rangoLotes));
    } catch {}
  }, [rangoLotes]);

  // Persistir lotes anulados
  useEffect(() => {
    try {
      localStorage.setItem('inventario_lotes_anulados', JSON.stringify(lotesAnulados));
    } catch {}
  }, [lotesAnulados]);

  // Calcular estadísticas cuando cambien los conteos o el rango
  useEffect(() => {
    calcularEstadisticas();
  }, [conteos, rangoLotes]);

  const calcularEstadisticas = () => {
    const { loteInicial, loteFinal } = rangoLotes;
    const lotesTotales = loteFinal - loteInicial + 1;
    
    // Obtener lotes únicos registrados en el rango
    const lotesRegistrados = new Set();
    conteos.forEach(conteo => {
      const numeroLote = parseInt(conteo.lote);
      if (numeroLote >= loteInicial && numeroLote <= loteFinal) {
        lotesRegistrados.add(numeroLote);
      }
    });

    const lotesRegistradosArray = Array.from(lotesRegistrados).sort((a, b) => a - b);
    // Lotes anulados dentro del rango
    const anuladosEnRango = lotesAnulados
      .map(n => parseInt(n))
      .filter(n => !isNaN(n) && n >= loteInicial && n <= loteFinal);

    const setAnulados = new Set(anuladosEnRango);
    const lotesRegistradosCount = lotesRegistradosArray.length;
    const lotesAnuladosCount = setAnulados.size;
    // Avance = registrados + anulados (porque no se contarán)
    const avanceConsiderado = lotesRegistradosCount + lotesAnuladosCount;
    const lotesPendientes = Math.max(0, lotesTotales - avanceConsiderado);
    const porcentajeAvance = lotesTotales > 0 ? Math.round((avanceConsiderado / lotesTotales) * 100) : 0;

    // Calcular lotes pendientes
    const lotesPendientesLista = [];
    for (let i = loteInicial; i <= loteFinal; i++) {
      if (!lotesRegistrados.has(i) && !setAnulados.has(i)) {
        lotesPendientesLista.push(i);
      }
    }

    setEstadisticas({
      lotesRegistrados: lotesRegistradosCount,
      lotesTotales,
      lotesPendientes,
      porcentajeAvance,
      lotesPendientesLista: lotesPendientesLista.sort((a, b) => a - b),
      lotesRegistradosArray
    });
  };

  const agregarLoteAnulado = () => {
    const valor = prompt('Digite el número de lote a anular:');
    const num = parseInt(valor);
    if (isNaN(num)) return;
    if (lotesAnulados.includes(num)) return;
    setLotesAnulados(prev => [...prev, num].sort((a, b) => a - b));
  };

  const eliminarLoteAnulado = (num) => {
    setLotesAnulados(prev => prev.filter(n => n !== num));
  };

  const handleRangoChange = (campo, valor) => {
    const nuevoValor = parseInt(valor) || 1;
    setRangoLotes(prev => ({
      ...prev,
      [campo]: Math.max(1, nuevoValor) // Mínimo 1
    }));
  };

  const getColorPorcentaje = (porcentaje) => {
    if (porcentaje >= 90) return '#28a745'; // Verde
    if (porcentaje >= 70) return '#ffc107'; // Amarillo
    if (porcentaje >= 50) return '#fd7e14'; // Naranja
    return '#dc3545'; // Rojo
  };

  const getColorFondo = (porcentaje) => {
    if (porcentaje >= 90) return '#d4edda';
    if (porcentaje >= 70) return '#fff3cd';
    if (porcentaje >= 50) return '#ffeaa7';
    return '#f8d7da';
  };

  return (
    <div style={{
      backgroundColor: mobile ? 'rgba(255,255,255,0.1)' : 'white',
      padding: mobile ? '15px' : '20px',
      borderRadius: mobile ? '15px' : '8px',
      marginBottom: mobile ? '0' : '20px',
      boxShadow: mobile ? '0 8px 32px rgba(0,0,0,0.3)' : '0 2px 4px rgba(0,0,0,0.1)',
      border: mobile ? '1px solid rgba(255,255,255,0.2)' : '1px solid #dee2e6',
      backdropFilter: mobile ? 'blur(10px)' : 'none',
      color: mobile ? 'white' : 'inherit'
    }}>
      <h3 
        onClick={mobile ? undefined : onToggleMinimize}
        style={{ 
          marginTop: 0, 
          marginBottom: mobile ? '15px' : '20px', 
          color: mobile ? 'white' : '#495057',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          cursor: mobile ? 'default' : 'pointer',
          userSelect: 'none',
          fontSize: mobile ? '1.2rem' : '1.1rem',
          textAlign: mobile ? 'center' : 'left'
        }}
      >
        📊 Sistema de Avance del Inventario {!mobile && (isMinimized ? '▼' : '▲')}
      </h3>

      {!isMinimized && (
        <>
          {/* Configuración de rango de lotes */}
      <div style={{ 
        backgroundColor: mobile ? 'rgba(255,255,255,0.05)' : '#f8f9fa', 
        padding: mobile ? '12px' : '15px', 
        borderRadius: mobile ? '10px' : '6px', 
        marginBottom: mobile ? '15px' : '20px',
        border: mobile ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e9ecef'
      }}>
        <h4 style={{ 
          margin: '0 0 15px 0', 
          color: mobile ? 'white' : '#495057', 
          fontSize: mobile ? '1rem' : '1.1rem',
          textAlign: mobile ? 'center' : 'left'
        }}>
          🎯 Configuración de Rango de Lotes
        </h4>
        <div style={{ 
          display: 'flex', 
          gap: mobile ? '10px' : '20px', 
          alignItems: 'center', 
          flexWrap: 'wrap',
          justifyContent: mobile ? 'center' : 'flex-start'
        }}>
          <div>
            <label style={{ 
              display: 'block', 
              marginBottom: '5px', 
              fontWeight: 'bold', 
              fontSize: mobile ? '0.8rem' : '0.9rem',
              color: mobile ? 'white' : '#495057',
              textAlign: mobile ? 'center' : 'left'
            }}>
              Lote Inicial:
            </label>
            <input
              type="number"
              min="1"
              value={rangoLotes.loteInicial}
              onChange={(e) => handleRangoChange('loteInicial', e.target.value)}
              disabled={readonly}
              style={{
                width: mobile ? '80px' : '100px',
                padding: mobile ? '6px' : '8px',
                border: mobile ? '1px solid rgba(255,255,255,0.3)' : '1px solid #ced4da',
                borderRadius: mobile ? '8px' : '4px',
                fontSize: mobile ? '0.9rem' : '1rem',
                textAlign: 'center',
                backgroundColor: mobile ? 'rgba(255,255,255,0.1)' : 'white',
                color: mobile ? 'white' : 'black'
              }}
            />
          </div>
          
          <div>
            <label style={{ 
              display: 'block', 
              marginBottom: '5px', 
              fontWeight: 'bold', 
              fontSize: '0.9rem',
              color: '#495057'
            }}>
              Lote Final:
            </label>
            <input
              type="number"
              min="1"
              value={rangoLotes.loteFinal}
              onChange={(e) => handleRangoChange('loteFinal', e.target.value)}
              disabled={readonly}
              style={{
                width: '100px',
                padding: '8px',
                border: '1px solid #ced4da',
                borderRadius: '4px',
                fontSize: '1rem',
                textAlign: 'center'
              }}
            />
          </div>

          <div style={{ 
            padding: '8px 15px', 
            backgroundColor: '#007bff', 
            color: 'white', 
            borderRadius: '4px',
            fontSize: '0.9rem',
            fontWeight: 'bold'
          }}>
            Total: {estadisticas.lotesTotales} lotes
          </div>

          {!readonly && (
          <button 
            onClick={agregarLoteAnulado}
            style={{
              padding: '8px 12px',
              backgroundColor: '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: 'bold'
            }}
          >
            🛑 Anular Lote
          </button>
          )}
        </div>
      </div>

      {/* Estadísticas principales */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: '15px',
        marginBottom: '20px'
      }}>
        {/* Lotes Registrados */}
        <div onClick={() => setMostrarRegistrados(prev => !prev)} style={{
          backgroundColor: '#d4edda',
          padding: '15px',
          borderRadius: '8px',
          textAlign: 'center',
          border: '2px solid #28a745',
          cursor: 'pointer',
          userSelect: 'none'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#155724' }}>
            {estadisticas.lotesRegistrados}
          </div>
          <div style={{ fontSize: '0.9rem', color: '#155724', fontWeight: 'bold' }}>
            Lotes Registrados {mostrarRegistrados ? '▲' : '▼'}
          </div>
        </div>

        {/* Porcentaje de Avance */}
        <div style={{
          backgroundColor: getColorFondo(estadisticas.porcentajeAvance),
          padding: '15px',
          borderRadius: '8px',
          textAlign: 'center',
          border: `2px solid ${getColorPorcentaje(estadisticas.porcentajeAvance)}`
        }}>
          <div style={{ 
            fontSize: '2rem', 
            fontWeight: 'bold', 
            color: getColorPorcentaje(estadisticas.porcentajeAvance)
          }}>
            {estadisticas.porcentajeAvance}%
          </div>
          <div style={{ 
            fontSize: '0.9rem', 
            color: getColorPorcentaje(estadisticas.porcentajeAvance),
            fontWeight: 'bold'
          }}>
            Avance del Inventario
          </div>
        </div>

        {/* Lotes Pendientes */}
        <div onClick={() => setMostrarPendientes(prev => !prev)} style={{
          backgroundColor: '#f8d7da',
          padding: '15px',
          borderRadius: '8px',
          textAlign: 'center',
          border: '2px solid #dc3545',
          cursor: 'pointer',
          userSelect: 'none'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#721c24' }}>
            {estadisticas.lotesPendientes}
          </div>
          <div style={{ fontSize: '0.9rem', color: '#721c24', fontWeight: 'bold' }}>
            Lotes Pendientes {mostrarPendientes ? '▲' : '▼'}
          </div>
        </div>
      </div>


      {/* Barra de progreso */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          marginBottom: '5px',
          fontSize: '0.9rem',
          fontWeight: 'bold',
          color: '#495057'
        }}>
          <span>Progreso del Inventario</span>
          <span>{estadisticas.lotesRegistrados} / {estadisticas.lotesTotales}</span>
        </div>
        <div style={{
          width: '100%',
          height: '20px',
          backgroundColor: '#e9ecef',
          borderRadius: '10px',
          overflow: 'hidden',
          border: '1px solid #ced4da'
        }}>
          <div style={{
            width: `${estadisticas.porcentajeAvance}%`,
            height: '100%',
            backgroundColor: getColorPorcentaje(estadisticas.porcentajeAvance),
            transition: 'width 0.3s ease-in-out',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '0.8rem',
            fontWeight: 'bold'
          }}>
            {estadisticas.porcentajeAvance}%
          </div>
        </div>
      </div>

      {/* Lista de lotes pendientes */}
      {mostrarPendientes && estadisticas.lotesPendientesLista.length > 0 && (
        <div style={{ 
          backgroundColor: '#fff3cd', 
          padding: '15px', 
          borderRadius: '6px',
          border: '1px solid #ffeaa7'
        }}>
          <h4 style={{ 
            margin: '0 0 10px 0', 
            color: '#856404', 
            fontSize: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            ⚠️ Lotes Pendientes por Registrar ({estadisticas.lotesPendientesLista.length})
          </h4>
          <div style={{ 
            display: 'flex', 
            flexWrap: 'wrap', 
            gap: '5px',
            maxHeight: '120px',
            overflowY: 'auto'
          }}>
            {estadisticas.lotesPendientesLista.map(lote => (
              <span
                key={lote}
                style={{
                  backgroundColor: '#dc3545',
                  color: 'white',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  fontSize: '0.8rem',
                  fontWeight: 'bold'
                }}
              >
                Lote {lote}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Lista de lotes registrados */}
      {mostrarRegistrados && estadisticas.lotesRegistradosArray.length > 0 && (
        <div style={{ 
          backgroundColor: '#d4edda', 
          padding: '15px', 
          borderRadius: '6px',
          border: '1px solid #c3e6cb',
          marginTop: '15px'
        }}>
          <h4 style={{ 
            margin: '0 0 10px 0', 
            color: '#155724', 
            fontSize: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            ✅ Lotes Registrados ({estadisticas.lotesRegistradosArray.length})
          </h4>
          <div style={{ 
            display: 'flex', 
            flexWrap: 'wrap', 
            gap: '5px',
            maxHeight: '120px',
            overflowY: 'auto'
          }}>
            {estadisticas.lotesRegistradosArray.map(lote => (
              <span
                key={lote}
                style={{
                  backgroundColor: '#28a745',
                  color: 'white',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  fontSize: '0.8rem',
                  fontWeight: 'bold'
                }}
              >
                Lote {lote}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Resumen final */}
      <div style={{ 
        marginTop: '15px', 
        padding: '10px', 
        backgroundColor: '#e9ecef', 
        borderRadius: '4px',
        fontSize: '0.9rem',
        color: '#495057'
      }}>
        <strong>📋 Resumen:</strong> Se han registrado {estadisticas.lotesRegistrados} de {estadisticas.lotesTotales} lotes 
        ({estadisticas.porcentajeAvance}% completado). 
        {lotesAnulados.length > 0 && ` Lotes anulados: ${lotesAnulados.length}.`}
        {estadisticas.lotesPendientes > 0 ? 
          ` Faltan ${estadisticas.lotesPendientes} lotes por registrar.` : 
          ' ¡Inventario completado! 🎉'
        }
      </div>
        </>
      )}
    </div>
  );
};

export default InventarioProgress;
