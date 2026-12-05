; Added to Tauri's installer (bundle.windows.nsis.installerHooks).
;
; The app adds Netherstone to Open with, the folder menu and the PATH when
; they're turned on in Settings (integrations.rs). The installer adds none of
; them; the uninstaller takes back whatever the app added. Keep the names here
; in step with integrations.rs.

!include LogicLib.nsh

; The header image sits on the right, as nsis-header.bmp is drawn for.
!define MUI_HEADERIMAGE_RIGHT

; The installer grows with the display scale, and NSIS resizes images by
; dropping or repeating pixels. So the images are drawn once per scale
; (scripts/installer-images.mjs), and once the window is up the ones for the
; screen replace the 1x ones Tauri set, before the first page shows.
!define MUI_CUSTOMFUNCTION_GUIINIT Netherstone.GUIInit
!define MUI_CUSTOMFUNCTION_UNGUIINIT un.Netherstone.GUIInit
!define NETHERSTONE_IMAGES "${__FILEDIR__}\.."
; The header's control in Modern UI's dialog.
!define NETHERSTONE_HEADER_IMAGE_ID 1046

!define NETHERSTONE_CLASSES "Software\Classes"
!define NETHERSTONE_PROGID "Netherstone.Import"
!define NETHERSTONE_FOLDER_VERB "Netherstone"
!define NETHERSTONE_ENV_KEY "Environment"
!define /ifndef HWND_BROADCAST 0xffff
!define /ifndef WM_SETTINGCHANGE 0x001A

; Tauri's installer already declares StrLoc; the uninstaller needs its own.
${UnStrRep}

; The display scale in percent: the window's on Windows 10 and later, the
; system's before.
!macro NETHERSTONE_SCALE OUT
  System::Call 'user32::GetDpiForWindow(p $HWNDPARENT) i .r0'
  ${If} $0 == "error"
  ${OrIf} $0 == 0
    System::Call 'user32::GetDC(p 0) p .r1'
    ; LOGPIXELSX
    System::Call 'gdi32::GetDeviceCaps(p r1, i 88) i .r0'
    System::Call 'user32::ReleaseDC(p 0, p r1)'
  ${EndIf}
  ; 96 dpi is 100%.
  IntOp $0 $0 * 100
  IntOp ${OUT} $0 / 96
!macroend

; Puts the images drawn for SCALE where Modern UI loads them from, and shows
; the header again. The largest scale not above the screen's is used.
!macro NETHERSTONE_SCALED_IMAGES SCALE SIDEBAR
  ${If} ${SCALE} >= 150
    !insertmacro NETHERSTONE_USE_IMAGES "-150" ${SIDEBAR}
  ${ElseIf} ${SCALE} >= 125
    !insertmacro NETHERSTONE_USE_IMAGES "-125" ${SIDEBAR}
  ${EndIf}
!macroend

!macro NETHERSTONE_USE_IMAGES SUFFIX SIDEBAR
  !if ${SIDEBAR} == 1
    File "/oname=$PLUGINSDIR\modern-wizard.bmp" "${NETHERSTONE_IMAGES}\nsis-sidebar${SUFFIX}.bmp"
  !endif
  File "/oname=$PLUGINSDIR\modern-header.bmp" "${NETHERSTONE_IMAGES}\nsis-header${SUFFIX}.bmp"
  SetBrandingImage /IMGID=${NETHERSTONE_HEADER_IMAGE_ID} /RESIZETOFIT "$PLUGINSDIR\modern-header.bmp"
!macroend

Function Netherstone.GUIInit
  Push $0
  Push $1
  Push $2
  !insertmacro NETHERSTONE_SCALE $2
  !insertmacro NETHERSTONE_SCALED_IMAGES $2 1
  Pop $2
  Pop $1
  Pop $0
FunctionEnd

; The uninstaller has no welcome or finish page, so only the header.
Function un.Netherstone.GUIInit
  Push $0
  Push $1
  Push $2
  !insertmacro NETHERSTONE_SCALE $2
  !insertmacro NETHERSTONE_SCALED_IMAGES $2 0
  Pop $2
  Pop $1
  Pop $0
FunctionEnd

!macro NETHERSTONE_NO_OPEN_WITH EXT
  DeleteRegValue HKCU "${NETHERSTONE_CLASSES}\.${EXT}\OpenWithProgids" "${NETHERSTONE_PROGID}"
!macroend

; NSIS strings hold NSIS_MAX_STRLEN characters, so a PATH that doesn't fit is
; left alone rather than written back cut short.
!macro NETHERSTONE_REMOVE_FROM_PATH
  ReadRegStr $R0 HKCU "${NETHERSTONE_ENV_KEY}" "Path"
  StrLen $R1 ";$R0;"
  ${If} $R1 < ${NSIS_MAX_STRLEN}
    ${UnStrRep} $R2 ";$R0;" ";$INSTDIR\bin;" ";"
    ${If} $R2 != ";$R0;"
      ; Without the semicolons added around it.
      StrCpy $R2 $R2 "" 1
      StrCpy $R2 $R2 -1
      WriteRegExpandStr HKCU "${NETHERSTONE_ENV_KEY}" "Path" $R2
      SendMessage ${HWND_BROADCAST} ${WM_SETTINGCHANGE} 0 "STR:Environment" /TIMEOUT=500
    ${EndIf}
  ${EndIf}
!macroend

; An AI app that runs as administrator starts Netherstone's MCP server as
; administrator too, and the installer isn't allowed to close it. So the
; installer asks the servers to quit themselves (mcp/quit_signal.rs; keep the
; event's name in step), and if one still holds the app, says what to close.
!define NETHERSTONE_QUIT_MCP_EVENT "Local\Netherstone.QuitMcpServers"
; SYNCHRONIZE | EVENT_MODIFY_STATE
!define NETHERSTONE_EVENT_ACCESS 0x00100002
!define NETHERSTONE_QUIT_POLL_MS 100
!define NETHERSTONE_QUIT_POLLS 50
!define NETHERSTONE_HELD_BY_ADMIN "Netherstone can't update while it's running as administrator, most likely through an AI app. Close that app, or the administrator copy of Netherstone, then try again."

; Sets $0 to 1 when a process the installer can't close has the app open.
!macro NETHERSTONE_HELD_BY_ADMIN_CHECK
  StrCpy $0 0
  !insertmacro RestartManager_StartSession $4
  ${If} $4 != ""
    !insertmacro RestartManager_RegisterFile $4 "$INSTDIR\${MAINBINARYNAME}.exe"
    ${If} $0 = 0
      System::Call 'RSTRTMGR::RmGetList(i r4, *i .r1, *i .r2, p 0, *i .r3) i .r0'
      ${If} $0 = ${ERROR_MORE_DATA}
        IntOp $0 $3 & ${RmRebootReasonPermissionDenied}
        ${IfThen} $0 <> 0 ${|} StrCpy $0 1 ${|}
      ${Else}
        StrCpy $0 0
      ${EndIf}
    ${Else}
      StrCpy $0 0
    ${EndIf}
    !insertmacro RestartManager_EndSession $4
  ${EndIf}
!macroend

!macro NSIS_HOOK_PREINSTALL
  Push $0
  Push $1
  Push $2
  Push $3
  Push $4
  Push $5
  System::Call 'kernel32::OpenEventW(i ${NETHERSTONE_EVENT_ACCESS}, i 0, w "${NETHERSTONE_QUIT_MCP_EVENT}") p .r5'
  ${If} $5 P<> 0
    System::Call 'kernel32::SetEvent(p r5)'
    StrCpy $1 0
    ${Do}
      Push $1
      !insertmacro NETHERSTONE_HELD_BY_ADMIN_CHECK
      Pop $1
      ${If} $0 = 0
        ${Break}
      ${EndIf}
      IntOp $1 $1 + 1
      ${If} $1 >= ${NETHERSTONE_QUIT_POLLS}
        ${Break}
      ${EndIf}
      Sleep ${NETHERSTONE_QUIT_POLL_MS}
    ${Loop}
    ; New servers started after the update mustn't quit.
    System::Call 'kernel32::ResetEvent(p r5)'
    System::Call 'kernel32::CloseHandle(p r5)'
  ${EndIf}
  !insertmacro NETHERSTONE_HELD_BY_ADMIN_CHECK
  StrCpy $1 $0
  Pop $5
  Pop $4
  Pop $3
  Pop $2
  ${If} $1 = 1
    Pop $1
    Pop $0
    IfSilent 0 +2
    Abort
    Abort "${NETHERSTONE_HELD_BY_ADMIN}"
  ${EndIf}
  Pop $1
  Pop $0
!macroend

; This file is read before Tauri defines MAINBINARYNAME, so only the macro,
; filled in later, uses it.
!macro NSIS_HOOK_POSTUNINSTALL
  !insertmacro NETHERSTONE_NO_OPEN_WITH "md"
  !insertmacro NETHERSTONE_NO_OPEN_WITH "txt"
  !insertmacro NETHERSTONE_NO_OPEN_WITH "pdf"
  !insertmacro NETHERSTONE_NO_OPEN_WITH "docx"
  !insertmacro NETHERSTONE_NO_OPEN_WITH "html"
  DeleteRegKey HKCU "${NETHERSTONE_CLASSES}\${NETHERSTONE_PROGID}"
  DeleteRegKey HKCU "${NETHERSTONE_CLASSES}\Applications\${MAINBINARYNAME}.exe"
  DeleteRegKey HKCU "${NETHERSTONE_CLASSES}\Directory\shell\${NETHERSTONE_FOLDER_VERB}"
  DeleteRegKey HKCU "${NETHERSTONE_CLASSES}\Directory\Background\shell\${NETHERSTONE_FOLDER_VERB}"
  !insertmacro NETHERSTONE_REMOVE_FROM_PATH
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
