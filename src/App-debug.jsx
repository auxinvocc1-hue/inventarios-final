import React, { useState, useEffect } from 'react';
import conteosService from './services/conteosService';
import googleSheetsRealService from './services/googleSheetsRealService';

function App() {
  const [conteos, setConteos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [debugInfo, setDebugInfo] = useState('');

  // Cargar datos al montar el componente
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      setDebugInfo('Iniciando carga de datos...');
      
      console.log('🔍 Iniciando carga de datos...');
      
      // Intentar con Google Sheets real
      try {
        setDebugInfo('Probando conexión con Google Sheets...');
        const datosReales = await googleSheetsRealService.getSheetData();
        
        if (datosReales && datosReales.length > 0) {
          setConteos(datosReales);
          setDebugInfo(`✅ Datos reales obtenidos: ${datosReales.length} conteos`);
          console.log('✅ Datos reales obtenidos:', datosReales);
        } else {
          throw new Error('No hay datos en Google Sheets');
        }
      } catch (error) {
        console.log('⚠️ Error con Google Sheets, usando datos mock:', error.message);
        setDebugInfo(`⚠️ Error con Google Sheets: ${error.message}. Usando datos mock...`);
        
        // Fallback a datos mock
        const datosMock = await conteosService.getConteosData();
        setConteos(datosMock);
        setDebugInfo(`📊 Datos mock cargados: ${datosMock.length} conteos`);
      }
      
    } catch (error) {
      console.error('❌ Error cargando datos:', error);
      setError(error.message);
      setDebugInfo(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const testConnection = async () => {
    try {
      setLoading(true);
      setDebugInfo('Probando conexión...');
      
      const authSuccess = await googleSheetsRealService.initializeAuth();
      if (!authSuccess) {
        throw new Error('Error en autenticación');
      }
      
      const sheetInfo = await googleSheetsRealService.getSheetInfo();
      setDebugInfo(`📋 Sheet: ${sheetInfo?.title}. Hojas: ${sheetInfo?.sheets?.map(s => s.title).join(', ')}`);
      
      const datos = await googleSheetsRealService.getSheetData();
      setDebugInfo(`✅ Conexión exitosa! ${datos.length} conteos encontrados`);
      
    } catch (error) {
      setDebugInfo(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      width: '100%',
      minHeight: '100vh', 
      backgroundColor: '#f8f9fa',
      fontFamily: 'Arial, sans-serif',
      padding: '20px'
    }}>
      <h1 style={{ color: '#333', textAlign: 'center', marginBottom: '30px' }}>
        🔍 Debug Dashboard - Google Sheets
      </h1>
      
      <div style={{
        backgroundColor: 'white',
        padding: '20px',
        borderRadius: '10px',
        marginBottom: '20px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <h3>📊 Estado Actual:</h3>
        <p><strong>Conteos cargados:</strong> {conteos.length}</p>
        <p><strong>Loading:</strong> {loading ? 'Sí' : 'No'}</p>
        <p><strong>Error:</strong> {error || 'Ninguno'}</p>
        <p><strong>Debug Info:</strong> {debugInfo}</p>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <button
          onClick={loadData}
          disabled={loading}
          style={{
            padding: '15px 30px',
            backgroundColor: loading ? '#ccc' : '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '16px',
            marginRight: '10px'
          }}
        >
          {loading ? '⏳ Cargando...' : '🔄 Recargar Datos'}
        </button>
        
        <button
          onClick={testConnection}
          disabled={loading}
          style={{
            padding: '15px 30px',
            backgroundColor: loading ? '#ccc' : '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '16px'
          }}
        >
          📡 Probar Conexión
        </button>
      </div>

      {conteos.length > 0 && (
        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '10px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <h3>📋 Datos Obtenidos ({conteos.length} registros):</h3>
          <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8f9fa' }}>
                  <th style={{ padding: '10px', border: '1px solid #ddd' }}>Número</th>
                  <th style={{ padding: '10px', border: '1px solid #ddd' }}>Almacén</th>
                  <th style={{ padding: '10px', border: '1px solid #ddd' }}>Área</th>
                  <th style={{ padding: '10px', border: '1px solid #ddd' }}>EAN</th>
                  <th style={{ padding: '10px', border: '1px solid #ddd' }}>Descripción</th>
                  <th style={{ padding: '10px', border: '1px solid #ddd' }}>Cantidad</th>
                  <th style={{ padding: '10px', border: '1px solid #ddd' }}>Usuario</th>
                </tr>
              </thead>
              <tbody>
                {conteos.slice(0, 10).map((conteo, index) => (
                  <tr key={index}>
                    <td style={{ padding: '10px', border: '1px solid #ddd', fontSize: '12px' }}>
                      {conteo.numero || 'N/A'}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                      {conteo.almacen || 'N/A'}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                      {conteo.area || 'N/A'}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                      {conteo.ean || 'N/A'}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                      {conteo.descripcion || 'N/A'}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                      {conteo.cantidad || 'N/A'}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                      {conteo.usuario || 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {conteos.length > 10 && (
              <p style={{ textAlign: 'center', marginTop: '10px', color: '#666' }}>
                ... y {conteos.length - 10} registros más
              </p>
            )}
          </div>
        </div>
      )}

      {error && (
        <div style={{
          backgroundColor: '#f8d7da',
          color: '#721c24',
          padding: '15px',
          borderRadius: '8px',
          marginTop: '20px'
        }}>
          <h4>❌ Error:</h4>
          <p>{error}</p>
        </div>
      )}
    </div>
  );
}

export default App;
