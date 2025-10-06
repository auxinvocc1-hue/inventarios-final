import React, { useState } from 'react';

const ApiKeyConfig = ({ onApiKeyConfigured, onClose }) => {
  const [apiKey, setApiKey] = useState('');
  const [isConfiguring, setIsConfiguring] = useState(false);
  const [message, setMessage] = useState('');

  const handleConfigure = async () => {
    if (!apiKey.trim()) {
      setMessage('Por favor ingresa una API Key válida');
      return;
    }

    setIsConfiguring(true);
    setMessage('');

    try {
      // Guardar API Key en localStorage
      localStorage.setItem('google_sheets_api_key', apiKey);
      
      // Probar la API Key
      const testUrl = `https://sheets.googleapis.com/v4/spreadsheets/1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I/values/Inventario?key=${apiKey}`;
      const response = await fetch(testUrl);
      
      if (response.ok) {
        setMessage('✅ API Key configurada y funcionando correctamente');
        setTimeout(() => {
          onApiKeyConfigured(apiKey);
          onClose();
        }, 1500);
      } else {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      setMessage(`❌ Error configurando API Key: ${error.message}`);
    } finally {
      setIsConfiguring(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        backgroundColor: '#2d3748',
        padding: '30px',
        borderRadius: '10px',
        maxWidth: '600px',
        width: '90%',
        border: '1px solid #4a5568'
      }}>
        <h3 style={{ color: '#e2e8f0', marginBottom: '20px', textAlign: 'center' }}>
          🔑 Configurar Google Sheets API Key
        </h3>
        
        <div style={{ marginBottom: '20px' }}>
          <p style={{ color: '#a0aec0', marginBottom: '15px' }}>
            Para habilitar correcciones automáticas, necesitas configurar una API Key de Google Sheets:
          </p>
          
          <ol style={{ color: '#e2e8f0', marginLeft: '20px', marginBottom: '20px' }}>
            <li style={{ marginBottom: '8px' }}>
              Ve a <a href="https://console.cloud.google.com/" target="_blank" rel="noopener noreferrer" style={{ color: '#63b3ed' }}>Google Cloud Console</a>
            </li>
            <li style={{ marginBottom: '8px' }}>Crea un proyecto o selecciona uno existente</li>
            <li style={{ marginBottom: '8px' }}>Habilita la Google Sheets API</li>
            <li style={{ marginBottom: '8px' }}>Ve a "Credenciales" → "Crear credenciales" → "Clave de API"</li>
            <li style={{ marginBottom: '8px' }}>Copia la API Key generada</li>
          </ol>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label style={{ 
            display: 'block', 
            color: '#e2e8f0', 
            marginBottom: '8px',
            fontWeight: 'bold'
          }}>
            API Key:
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Ingresa tu API Key de Google Sheets"
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '5px',
              border: '1px solid #4a5568',
              backgroundColor: '#1a202c',
              color: '#e2e8f0',
              fontSize: '14px'
            }}
          />
        </div>

        {message && (
          <div style={{
            padding: '10px',
            borderRadius: '5px',
            marginBottom: '20px',
            backgroundColor: message.includes('✅') ? '#22543d' : '#742a2a',
            color: '#e2e8f0',
            textAlign: 'center'
          }}>
            {message}
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            disabled={isConfiguring}
            style={{
              padding: '10px 20px',
              borderRadius: '5px',
              border: '1px solid #4a5568',
              backgroundColor: '#4a5568',
              color: '#e2e8f0',
              cursor: isConfiguring ? 'not-allowed' : 'pointer',
              opacity: isConfiguring ? 0.6 : 1
            }}
          >
            Cancelar
          </button>
          <button
            onClick={handleConfigure}
            disabled={isConfiguring || !apiKey.trim()}
            style={{
              padding: '10px 20px',
              borderRadius: '5px',
              border: 'none',
              backgroundColor: '#3182ce',
              color: 'white',
              cursor: isConfiguring || !apiKey.trim() ? 'not-allowed' : 'pointer',
              opacity: isConfiguring || !apiKey.trim() ? 0.6 : 1
            }}
          >
            {isConfiguring ? 'Configurando...' : 'Configurar API Key'}
          </button>
        </div>

        <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#1a202c', borderRadius: '5px' }}>
          <p style={{ color: '#a0aec0', fontSize: '12px', margin: 0 }}>
            <strong>Nota:</strong> La API Key se guarda localmente en tu navegador. 
            No se envía a ningún servidor externo.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ApiKeyConfig;


