import React, { useState } from 'react';

const ConnectionHelper = ({ onClose }) => {
  const [currentStep, setCurrentStep] = useState(1);

  const steps = [
    {
      title: "🔓 Paso 1: Hacer el Google Sheet Público",
      content: (
        <div>
          <p><strong>1. Abre tu Google Sheet:</strong></p>
          <div style={{ 
            backgroundColor: '#f8f9fa', 
            padding: '10px', 
            borderRadius: '5px', 
            fontFamily: 'monospace',
            margin: '10px 0'
          }}>
            https://docs.google.com/spreadsheets/d/1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I
          </div>
          
          <p><strong>2. Haz clic en "Compartir"</strong> (botón azul en la esquina superior derecha)</p>
          
          <p><strong>3. Cambia los permisos:</strong></p>
          <ul>
            <li>Haz clic en "Restringido"</li>
            <li>Selecciona <strong>"Cualquier persona con el enlace"</strong></li>
            <li>Cambia el permiso a <strong>"Lector"</strong> (para lectura) o <strong>"Editor"</strong> (para lectura y escritura)</li>
            <li>Haz clic en "Listo"</li>
          </ul>
        </div>
      )
    },
    {
      title: "📊 Paso 2: Verificar Estructura de Datos",
      content: (
        <div>
          <p><strong>Tu Google Sheet debe tener estas columnas en la primera fila:</strong></p>
          <div style={{ 
            backgroundColor: '#e3f2fd', 
            padding: '15px', 
            borderRadius: '5px',
            margin: '10px 0',
            fontFamily: 'monospace'
          }}>
            NUMERO | ALMACEN | AREA | LOTE | EAN | DESCRIPCION | CANTIDAD | USUARIO | FECHAHORA
          </div>
          
          <p><strong>Ejemplo de datos:</strong></p>
          <div style={{ 
            backgroundColor: '#f8f9fa', 
            padding: '10px', 
            borderRadius: '5px',
            margin: '10px 0',
            fontSize: '0.9rem'
          }}>
            <div>1759536505982_1_7836_294db61d | INV | Bodega | 1 | 665716812127 | Libro de Matemáticas | 1 | adavila | 3/10/2025 19:08:09</div>
          </div>
        </div>
      )
    },
    {
      title: "✅ Paso 3: Probar la Conexión",
      content: (
        <div>
          <p><strong>Después de hacer el sheet público:</strong></p>
          <ol>
            <li>Refresca esta página</li>
            <li>Haz clic en "📡 Probar Conexión"</li>
            <li>Deberías ver: <strong>"✅ Conexión exitosa con Google Sheets!"</strong></li>
          </ol>
          
          <div style={{ 
            backgroundColor: '#d4edda', 
            padding: '15px', 
            borderRadius: '5px',
            margin: '10px 0',
            border: '1px solid #c3e6cb'
          }}>
            <strong>🎉 ¡Listo!</strong> Una vez público, tu dashboard mostrará datos reales en lugar de datos mock.
          </div>
        </div>
      )
    }
  ];

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.8)',
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '10px',
        padding: '30px',
        maxWidth: '600px',
        maxHeight: '80vh',
        overflow: 'auto',
        boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          borderBottom: '2px solid #007bff',
          paddingBottom: '10px'
        }}>
          <h2 style={{ margin: 0, color: '#007bff' }}>🔧 Configurar Conexión a Hoja de Cálculo</h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              color: '#6c757d'
            }}
          >
            ×
          </button>
        </div>

        {/* Navegación de pasos */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          marginBottom: '20px'
        }}>
          {steps.map((_, index) => (
            <div key={index} style={{
              display: 'flex',
              alignItems: 'center'
            }}>
              <div style={{
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                backgroundColor: index + 1 <= currentStep ? '#007bff' : '#dee2e6',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                margin: '0 5px'
              }}>
                {index + 1}
              </div>
              {index < steps.length - 1 && (
                <div style={{
                  width: '20px',
                  height: '2px',
                  backgroundColor: index + 1 < currentStep ? '#007bff' : '#dee2e6',
                  margin: '0 5px'
                }} />
              )}
            </div>
          ))}
        </div>

        {/* Contenido del paso actual */}
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ color: '#495057', marginBottom: '15px' }}>
            {steps[currentStep - 1].title}
          </h3>
          <div style={{ lineHeight: '1.6' }}>
            {steps[currentStep - 1].content}
          </div>
        </div>

        {/* Botones de navegación */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <button
            onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
            disabled={currentStep === 1}
            style={{
              padding: '10px 20px',
              backgroundColor: currentStep === 1 ? '#dee2e6' : '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: currentStep === 1 ? 'not-allowed' : 'pointer'
            }}
          >
            ← Anterior
          </button>

          <span style={{ color: '#6c757d', fontSize: '0.9rem' }}>
            Paso {currentStep} de {steps.length}
          </span>

          {currentStep < steps.length ? (
            <button
              onClick={() => setCurrentStep(Math.min(steps.length, currentStep + 1))}
              style={{
                padding: '10px 20px',
                backgroundColor: '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer'
              }}
            >
              Siguiente →
            </button>
          ) : (
            <button
              onClick={onClose}
              style={{
                padding: '10px 20px',
                backgroundColor: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer'
              }}
            >
              ✅ Entendido
            </button>
          )}
        </div>

        {/* Información adicional */}
        <div style={{
          marginTop: '20px',
          padding: '15px',
          backgroundColor: '#fff3cd',
          borderRadius: '5px',
          border: '1px solid #ffeaa7'
        }}>
          <strong>💡 Tip:</strong> Si sigues teniendo problemas, verifica que el Google Sheet tenga al menos 2 filas de datos (header + 1 fila de datos).
        </div>
      </div>
    </div>
  );
};

export default ConnectionHelper;
