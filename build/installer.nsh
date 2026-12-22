; ============================================================================
; Asuna • Command Deck — Personalización del Instalador NSIS
; Estética inspirada en la pantalla de ingreso de SAO (terminal oscura,
; acentos cian, telemetría de sistema) usando los recursos de build/:
;   - installerSidebar.bmp / uninstallerSidebar.bmp (164x314)
;   - installerHeader.bmp (150x57)
; ============================================================================

; Paleta oscura de Asuna
!define MUI_BGCOLOR "0B111D"
!define MUI_TEXTCOLOR "E6F1FF"
!define MUI_INSTFILESPAGE_COLORS "D7E6F7 08101C"
!define MUI_INSTFILESPAGE_PROGRESSBAR "colored"

; Página de bienvenida estilo "System Initialization"
!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "ASUNA  •  COMMAND DECK"
  !define MUI_WELCOMEPAGE_TEXT "Inicializando enlace con el sistema...$\r$\n$\r$\nBienvenido al asistente de instalacion de Asuna 2.0.$\r$\n$\r$\n  - Calendario, eventos y lienzos interactivos$\r$\n  - Notas rapidas flotantes Always-on-Top$\r$\n  - Sincronizacion Offline-First con Firebase$\r$\n  - Actualizaciones automaticas desde GitHub Releases$\r$\n$\r$\nPulsa Siguiente para comenzar la instalacion en tu equipo."
  !insertmacro MUI_PAGE_WELCOME
!macroend
