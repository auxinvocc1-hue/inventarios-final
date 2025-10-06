// Configuración de Hoja de Cálculo
export const SPREADSHEET_CONFIG = {
  // ID de tu hoja de cálculo específica
  SPREADSHEET_ID: '1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I',
  
  // Rangos por defecto para diferentes hojas
  RANGES: {
    DEFAULT: 'A:I', // Rango por defecto (columnas A a I)
    INVENTARIO: 'Inventario!A:I',
    CONTEOS: 'Conteos!A:I',
    DATOS: 'Datos!A:I'
  },
  
  // Headers esperados
  HEADERS: [
    'NUMERO',
    'ALMACEN', 
    'AREA',
    'LOTE',
    'EAN',
    'DESCRIPCION',
    'CANTIDAD',
    'USUARIO',
    'FECHAHORA'
  ]
};

// Configuración de autenticación (usando variables de entorno o valores por defecto)
export const AUTH_CONFIG = {
  // Service Account (recomendado para producción)
  USE_SERVICE_ACCOUNT: false,
  
  // API Key (más simple para desarrollo)
  USE_API_KEY: false,
  
  // Script Proxy (más fácil de configurar)
  USE_PROXY: true,
  
  // ID del script que actuará como proxy
  PROXY_SCRIPT_ID: 'AKfycbzhK5GiiIOIDGhigpehB754v1rLP_1OVRJDGTJd0UkdrVg9ALlcjEYHY3RwzYm_isMt'
};
