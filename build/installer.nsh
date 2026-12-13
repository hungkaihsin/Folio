!ifndef BUILD_UNINSTALLER
  Var PagelineShortcutCheckbox
  Var PagelineCreateShortcut
!endif

!macro customPageAfterChangeDir
  !undef MUI_PAGE_CUSTOMFUNCTION_PRE
  !define MUI_PAGE_CUSTOMFUNCTION_PRE PagelineInstFilesPre
  Function PagelineInstFilesPre
    ${If} $INSTDIR == $perUserInstallationFolder
    ${OrIf} $INSTDIR == $perMachineInstallationFolder
      Return
    ${EndIf}
    Call instFilesPre
  FunctionEnd
  Page custom PagelineShortcutPage PagelineShortcutLeave
  Function PagelineShortcutPage
    nsDialogs::Create 1018
    Pop $0
    ${If} $0 == error
      Abort
    ${EndIf}
    ${NSD_CreateCheckbox} 0 12u 100% 24u "Create a desktop shortcut / 建立桌面捷徑"
    Pop $PagelineShortcutCheckbox
    ${NSD_Check} $PagelineShortcutCheckbox
    nsDialogs::Show
  FunctionEnd
  Function PagelineShortcutLeave
    ${NSD_GetState} $PagelineShortcutCheckbox $PagelineCreateShortcut
  FunctionEnd
!macroend

!macro customInstall
  ; Register Pageline as a candidate without setting the user's PDF default.
  WriteRegStr SHELL_CONTEXT "Software\Classes\Pageline.PDF" "" "PDF document"
  WriteRegStr SHELL_CONTEXT "Software\Classes\Pageline.PDF\DefaultIcon" "" '$"$INSTDIR\Pageline.exe$",0'
  WriteRegStr SHELL_CONTEXT "Software\Classes\Pageline.PDF\shell\open\command" "" '$"$INSTDIR\Pageline.exe$" $"%1$"'
  WriteRegNone SHELL_CONTEXT "Software\Classes\.pdf\OpenWithProgids" "Pageline.PDF"
  WriteRegStr SHELL_CONTEXT "Software\Pageline\Capabilities" "ApplicationName" "Pageline"
  WriteRegStr SHELL_CONTEXT "Software\Pageline\Capabilities" "ApplicationDescription" "Read and edit PDF documents"
  WriteRegStr SHELL_CONTEXT "Software\Pageline\Capabilities\FileAssociations" ".pdf" "Pageline.PDF"
  WriteRegStr SHELL_CONTEXT "Software\RegisteredApplications" "Pageline" "Software\Pageline\Capabilities"
  System::Call "shell32::SHChangeNotify(i,i,p,p) (0x08000000, 0x1000, 0, 0)"

  ${IfNot} ${Silent}
    ${If} $PagelineCreateShortcut == ${BST_UNCHECKED}
      Delete "$DESKTOP\${SHORTCUT_NAME}.lnk"
    ${Else}
      StrCpy $keepShortcuts "false"
      !insertmacro addDesktopLink "false"
    ${EndIf}
  ${EndIf}
!macroend


!macro customUnInstall
  DeleteRegValue SHELL_CONTEXT "Software\Classes\.pdf\OpenWithProgids" "Pageline.PDF"
  DeleteRegKey SHELL_CONTEXT "Software\Classes\Pageline.PDF"
  DeleteRegKey SHELL_CONTEXT "Software\Pageline\Capabilities"
  DeleteRegKey /ifempty SHELL_CONTEXT "Software\Pageline"
  DeleteRegValue SHELL_CONTEXT "Software\RegisteredApplications" "Pageline"
  System::Call "shell32::SHChangeNotify(i,i,p,p) (0x08000000, 0x1000, 0, 0)"
!macroend
