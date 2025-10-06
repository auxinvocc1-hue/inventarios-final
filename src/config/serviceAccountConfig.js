// Configuración de Service Account para Google Sheets API
export const SERVICE_ACCOUNT_CONFIG = {
  type: "service_account",
  project_id: import.meta.env.VITE_GOOGLE_PROJECT_ID || "atlantean-theme-443114-n6",
  private_key_id: import.meta.env.VITE_GOOGLE_PRIVATE_KEY_ID || "70e4e11b377969812a3e3458038b625d098aa863",
  private_key: import.meta.env.VITE_GOOGLE_PRIVATE_KEY || `-----BEGIN PRIVATE KEY-----
MIIEuwIBADANBgkqhkiG9w0BAQEFAASCBKUwggShAgEAAoIBAQC/GNwzBk6ps0Kd
0t6GvaWzkpnSWsgCzPHQiLSkmHBEvzazjBlbfxOJyOKjOWfaWCHptZHAH8lWQUlx
ujqPRJ7plhwupyYvUj78piQrVvvjKJ9zsH1mKyPmIgABIoNJxJ5qfPQkzUP0jpcM
o7g0rS1YdaRbpSG7f3zP5pd7jotNoMNXm9PjmyzrrJArH3cuTC8/ruh1XOcaCivq
zc4DSVmWkiLTl8Hbq3Druc4/wJMtfYN6yKTMAvTywcfl4Ea3raG2cbBMxoLyK2RG
MaLhSo2Rr4FLc10wR9XK0+suZ3JGqmNoyYAuFFsWcT+/csozP6eg/W4t+MtE+BND
vQfaY0FdAgMBAAECgf8QB623g8IEzbXndpttkou6yhfnX++gu9FN/ZVOwph7zxQA
MYI88gi549TrL72yDofjtUA9RIOYoYLF0p0VFBGg+2xf7MjKAQqTo0I3Fkm7Ihm/
7TBynATa1xO0Jg6u7nG0hl0SN2ElrNQaumW6SENbxuMBtsbOxjHQtYCsDdM7ob2g
gbXyKhH4oPmcIuYG4LFET9bbEJGfAbT3PCx8HsMDwmyjsNK2GlpoAaJqOpSZKr6g
4CvrhrfQOCQCWe+lYDUvE5aF8X39SBaZsAPL3+xLfcscuwysYjyhb+RfmDseHdb0
rt8ir90NIULLwV0f2R24C9SFWDuSpvHlZ8CyfjECgYEA+h4Hc2NUNnJvyiwMTz+2
MZ+/KuX4oqpWqqaGW2myTIb4LINdM17fCZi3lSIgNeZu6LtGPP68DK4CGlHicMUW
Lb+LnVVAk7HRSAiPqpg7dsQDUNFV07pMsbTYIVmZTu5aK/GjuuoxvZ6cMcQyhvEk
KZG2Znzj5t+hL7ykSA4bP7ECgYEAw5d3jxC7j9TO15+su6XA24z3gKXqi01TxKEv
to33R7/q8JCYYo/+YrjupZoYUgj6MIQGXcxNFFYU7RFjQU/tCE8T0CA5xsMHE39+
u/btuHrmcIxmrUnFRVh0zSuQS6ksUISnjBTtjg8VXEQNVgMRwgW9p71WXzlnWWKz
X66/E20CgYBr1UyDC/z/qGDX+huogyBqzqOdvB5xCx1oX3knqi8r3TjcABrLjgh8
27Gyg079zgZdIniKzYyHrvHLJSiKU/5W5PEteNbplk1TUBWYiB+C+ckwK8BkEzsD
lqNj5Xw6Unrf3UMoz9V4GgzfS+Y41Xgwz9ii4Q9kt1+H9D2jrylCUQKBgE9RUHHb
FkToxwzYOwNJ36DpVMF+B1SAglT+DMxaXApjwNHXwYRO4pmEZ3sOt4glDdi44aAO
Jr/1fLz6zSaCVByHfQBs4SFCm88DaBCvvY2PgX3o4gaqIO7TRWKipPyZ2Ve5w/xh
zEhMw5vMGSBlVEE7dMLeXHV3YPr1tMo7ok8tAoGBAMatsWPC3YZ8zJsgPYj2Jbk7
Ij0EGiNVTygOKGtEx7TdMmogID1+qZ8MBWeGq1jHqQ3ksj+qZuj6dFTFanG9tpk1
kO3pA1/i64cN76Kr+dKkS+PnmybEZOOMKwLuS8Z2Wo3S9cp3Ph81fhurYNHQ2tux
tZESL6xc56l1dLPvvhzO
-----END PRIVATE KEY-----`,
  client_email: "inventarios-service@atlantean-theme-443114-n6.iam.gserviceaccount.com",
  client_id: "117368737621758046537",
  auth_uri: "https://accounts.google.com/o/oauth2/auth",
  token_uri: "https://oauth2.googleapis.com/token",
  auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
  client_x509_cert_url: "https://www.googleapis.com/robot/v1/metadata/x509/inventarios-service%40atlantean-theme-443114-n6.iam.gserviceaccount.com",
  universe_domain: "googleapis.com"
};

// Configuración de la hoja de cálculo
export const SPREADSHEET_CONFIG = {
  SPREADSHEET_ID: import.meta.env.VITE_GOOGLE_SHEET_ID || '1fMIzOTRqZlN_qUWPVnWKZnaoNwrNv6gpbxmghd50n-I',
  SHEET_NAME: 'Inventario'
};
