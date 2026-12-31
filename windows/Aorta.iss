; Aorta installer for Windows x64.
;
; Inno Setup 6.3+ definition.
;
; Build with windows\Build-Release.ps1, or directly (defaults expect
; ..\dist\windows-x64\Aorta.exe from Build-Release.ps1):
;   iscc Aorta.iss
;
; Override the local binary, version, name, or output directory with ISCC /D values:
;   iscc /DAppVersion=0.2.0 /DAppNumericVersion=0.2.0.0 ^
;     /DSourceExe=C:\path\to\Aorta.exe /DOutputDir=C:\path\to\out Aorta.iss
;
; The default paths below are relative to this script's directory.
; Authenticode signing is optional: without /DSignUninstaller this produces an unsigned setup.
; Build-Release.ps1 defines SignUninstaller and the aortasign sign tool (via ISCC /Saortasign=...)
; when AORTA_SIGN_THUMBPRINT is set, which also signs the generated uninstaller.

#ifndef AppName
  #define AppName "Aorta"
#endif

#ifndef AppPublisher
  #define AppPublisher "Aorta"
#endif

#ifndef AppVersion
  #define AppVersion "0.1.7"
#endif

; Must contain four numeric components for VersionInfoVersion.
#ifndef AppNumericVersion
  #define AppNumericVersion "0.1.7.0"
#endif

#ifndef SourceExe
  #define SourceExe "..\dist\windows-x64\Aorta.exe"
#endif

#ifndef ExeName
  #define ExeName "Aorta.exe"
#endif

#ifndef IconSource
  #define IconSource "..\brand\aorta.ico"
#endif

#ifndef OutputDir
  #define OutputDir "..\dist\installer"
#endif

[Setup]
; Stable identity: upgrades and uninstalls must keep this value unchanged.
AppId={{4C0D7A52-6E1B-4A95-9B2E-2F7C1D8E6A30}
AppName={#AppName}
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher={#AppPublisher}
VersionInfoVersion={#AppNumericVersion}
VersionInfoProductVersion={#AppNumericVersion}
VersionInfoTextVersion={#AppVersion}
VersionInfoProductTextVersion={#AppVersion}
VersionInfoProductName={#AppName}
VersionInfoDescription={#AppName} Setup

; Windows x64 only. The bundled Aorta.exe is a native 64-bit executable.
ArchitecturesAllowed=x64compatible and not arm64
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0

; Default to a per-user installation. The wizard or /ALLUSERS can select machine scope.
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog commandline
DefaultDirName={autopf}\{#AppName}
DisableDirPage=auto
DisableProgramGroupPage=yes
UsePreviousAppDir=yes

; Start Menu entry, optional desktop shortcut, and a per-user Installed Apps entry.
AllowNoIcons=yes
Uninstallable=yes
UninstallDisplayName={#AppName}
UninstallDisplayIcon={app}\Aorta.ico
CreateUninstallRegKey=yes
SetupIconFile={#IconSource}

; Optional Authenticode signing of Setup and the generated uninstaller. Build-Release.ps1 passes
; /DSignUninstaller=yes and /Saortasign=... only when signing is enabled with AORTA_SIGN_THUMBPRINT.
#ifdef SignUninstaller
SignedUninstaller=yes
SignTool=aortasign
#endif

; Upgrades: replace the executable, keep the existing directory, prompt to close
; a running Aorta.exe through Restart Manager, and never relaunch it.
CloseApplications=yes
CloseApplicationsFilter={#ExeName}
RestartApplications=no

ChangesAssociations=yes
ChangesEnvironment=yes

OutputDir={#OutputDir}
OutputBaseFilename={#AppName}-Setup-{#AppVersion}-x64
; LZMA1 at max level with the 8 MiB dictionary and longest match search compresses the
; payload smaller than lzma2/max on this solid stream; ultra64 also compresses Inno's own
; Setup program harder. Measured ~11.7 KiB smaller setup than lzma2/max (no extra files).
Compression=lzma/max
LZMANumFastBytes=273
InternalCompressLevel=ultra64
SolidCompression=yes
WizardStyle=modern
SetupLogging=yes

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked
Name: "openwith"; Description: "Add Open with Aorta to the classic Explorer menu and register Aorta in Default Apps"; GroupDescription: "Explorer integration:"; Flags: unchecked
Name: "addtopath"; Description: "Add Aorta to PATH (start it from any terminal with 'Aorta')"; GroupDescription: "Shell integration:"

[Files]
; Start the solid stream with the executable, then its icon and the text files together.
Source: "{#SourceExe}"; DestDir: "{app}"; DestName: "{#ExeName}"; Flags: ignoreversion
Source: "{#IconSource}"; DestDir: "{app}"; DestName: "Aorta.ico"; Flags: ignoreversion
Source: "..\THIRD-PARTY-NOTICES.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\README.md"; DestDir: "{app}"; DestName: "README.md"; Flags: ignoreversion
Source: "..\CODE-OSS-NOTICES.md"; DestDir: "{app}"; DestName: "CODE-OSS-NOTICES.md"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\{#AppName}"; Filename: "{app}\{#ExeName}"; IconFilename: "{app}\Aorta.ico"; WorkingDir: "{app}"; Comment: "{#AppName}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#ExeName}"; IconFilename: "{app}\Aorta.ico"; WorkingDir: "{app}"; Comment: "{#AppName}"; Tasks: desktopicon

[Registry]
Root: HKA; Subkey: "Software\Classes\*\shell\Aorta"; ValueType: string; ValueName: ""; ValueData: "Open with Aorta"; Flags: uninsdeletekey; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\*\shell\Aorta"; ValueType: string; ValueName: "Icon"; ValueData: "{app}\Aorta.ico"; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\*\shell\Aorta\command"; ValueType: string; ValueName: ""; ValueData: """{app}\{#ExeName}"" ""%1"""; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\Directory\shell\Aorta"; ValueType: string; ValueName: ""; ValueData: "Open with Aorta"; Flags: uninsdeletekey; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\Directory\shell\Aorta"; ValueType: string; ValueName: "Icon"; ValueData: "{app}\Aorta.ico"; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\Directory\shell\Aorta\command"; ValueType: string; ValueName: ""; ValueData: """{app}\{#ExeName}"" ""%1"""; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\Applications\{#ExeName}"; ValueType: string; ValueName: ""; ValueData: "Aorta"; Flags: uninsdeletekey; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\Applications\{#ExeName}"; ValueType: string; ValueName: "FriendlyAppName"; ValueData: "Aorta"; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\Applications\{#ExeName}\DefaultIcon"; ValueType: string; ValueName: ""; ValueData: "{app}\Aorta.ico"; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\Applications\{#ExeName}\shell\open\command"; ValueType: string; ValueName: ""; ValueData: """{app}\{#ExeName}"" ""%1"""; Tasks: openwith

Root: HKA; Subkey: "Software\Classes\.txt\OpenWithProgids"; ValueType: string; ValueName: "Aorta.Text"; ValueData: ""; Flags: uninsdeletevalue; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\.md\OpenWithProgids"; ValueType: string; ValueName: "Aorta.Text"; ValueData: ""; Flags: uninsdeletevalue; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\.json\OpenWithProgids"; ValueType: string; ValueName: "Aorta.Text"; ValueData: ""; Flags: uninsdeletevalue; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\.log\OpenWithProgids"; ValueType: string; ValueName: "Aorta.Text"; ValueData: ""; Flags: uninsdeletevalue; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\.xml\OpenWithProgids"; ValueType: string; ValueName: "Aorta.Text"; ValueData: ""; Flags: uninsdeletevalue; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\Aorta.Text"; ValueType: string; ValueName: ""; ValueData: "Text document"; Flags: uninsdeletekey; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\Aorta.Text\DefaultIcon"; ValueType: string; ValueName: ""; ValueData: "{app}\Aorta.ico"; Tasks: openwith
Root: HKA; Subkey: "Software\Classes\Aorta.Text\shell\open\command"; ValueType: string; ValueName: ""; ValueData: """{app}\{#ExeName}"" ""%1"""; Tasks: openwith
Root: HKA; Subkey: "Software\Aorta\Capabilities"; ValueType: string; ValueName: "ApplicationName"; ValueData: "Aorta"; Flags: uninsdeletekey; Tasks: openwith
Root: HKA; Subkey: "Software\Aorta\Capabilities"; ValueType: string; ValueName: "ApplicationDescription"; ValueData: "Aorta text and code editor"; Tasks: openwith
Root: HKA; Subkey: "Software\Aorta\Capabilities"; ValueType: string; ValueName: "ApplicationIcon"; ValueData: "{app}\Aorta.ico,0"; Tasks: openwith
Root: HKA; Subkey: "Software\Aorta\Capabilities\FileAssociations"; ValueType: string; ValueName: ".txt"; ValueData: "Aorta.Text"; Tasks: openwith
Root: HKA; Subkey: "Software\Aorta\Capabilities\FileAssociations"; ValueType: string; ValueName: ".md"; ValueData: "Aorta.Text"; Tasks: openwith
Root: HKA; Subkey: "Software\Aorta\Capabilities\FileAssociations"; ValueType: string; ValueName: ".json"; ValueData: "Aorta.Text"; Tasks: openwith
Root: HKA; Subkey: "Software\Aorta\Capabilities\FileAssociations"; ValueType: string; ValueName: ".log"; ValueData: "Aorta.Text"; Tasks: openwith
Root: HKA; Subkey: "Software\Aorta\Capabilities\FileAssociations"; ValueType: string; ValueName: ".xml"; ValueData: "Aorta.Text"; Tasks: openwith
Root: HKA; Subkey: "Software\RegisteredApplications"; ValueType: string; ValueName: "Aorta"; ValueData: "Software\Aorta\Capabilities"; Flags: uninsdeletevalue; Tasks: openwith

[Run]
Filename: "{app}\{#ExeName}"; WorkingDir: "{app}"; Description: "{cm:LaunchProgram,{#AppName}}"; Flags: nowait postinstall skipifsilent

[Code]
const
  ReparsePointAttribute = $400;
  PathOwnerKey = 'Software\Aorta\Installer';
  PathOwnerValue = 'PathEntry';

var
  RemoveUserData: Boolean;

function EnvironmentRoot: Integer;
begin
  if IsAdminInstallMode then
    Result := HKLM
  else
    Result := HKCU;
end;

function EnvironmentKey: String;
begin
  if IsAdminInstallMode then
    Result := 'SYSTEM\CurrentControlSet\Control\Session Manager\Environment'
  else
    Result := 'Environment';
end;

function NormalizePathEntry(const Entry: String): String;
var
  S: String;
begin
  S := Trim(Entry);
  if (Length(S) >= 2) and (S[1] = '"') and (S[Length(S)] = '"') then
    S := Copy(S, 2, Length(S) - 2);
  S := Trim(S);
  StringChangeEx(S, '/', '\', True);
  while (Length(S) > 3) and (S[Length(S)] = '\') do
    Delete(S, Length(S), 1);
  Result := LowerCase(S);
end;

function PathContainsEntry(const Path, Entry: String): Boolean;
var
  Wanted, Rest, Part: String;
  P: Integer;
begin
  Result := False;
  Wanted := NormalizePathEntry(Entry);
  if Wanted = '' then
    Exit;
  Rest := Path;
  while Rest <> '' do
  begin
    P := Pos(';', Rest);
    if P = 0 then
    begin
      Part := Rest;
      Rest := '';
    end
    else
    begin
      Part := Copy(Rest, 1, P - 1);
      Rest := Copy(Rest, P + 1, Length(Rest) - P);
    end;
    if NormalizePathEntry(Part) = Wanted then
    begin
      Result := True;
      Exit;
    end;
  end;
end;

function AppendPathEntry(const Path, Entry: String): String;
begin
  if Trim(Path) = '' then
    Result := Entry
  else if Path[Length(Path)] = ';' then
    Result := Path + Entry
  else
    Result := Path + ';' + Entry;
end;

procedure AddAppToPath;
var
  Path, AppDir: String;
begin
  AppDir := ExpandConstant('{app}');
  if Pos(';', AppDir) <> 0 then
  begin
    Log('Cannot add an installation directory containing a semicolon to PATH.');
    Exit;
  end;
  if not RegQueryStringValue(EnvironmentRoot, EnvironmentKey, 'Path', Path) then
    Path := '';
  if not PathContainsEntry(Path, AppDir) then
  begin
    if not RegWriteStringValue(EnvironmentRoot, PathOwnerKey, PathOwnerValue, AppDir) then
      Log('Could not record ownership of the PATH entry.')
    else if not RegWriteExpandStringValue(EnvironmentRoot, EnvironmentKey, 'Path', AppendPathEntry(Path, AppDir)) then
    begin
      RegDeleteValue(EnvironmentRoot, PathOwnerKey, PathOwnerValue);
      Log('Could not update PATH.');
    end;
  end;
end;

procedure RemoveAppFromPath;
var
  Path, OwnedEntry, Part, Updated: String;
  First, Last: Integer;
  Saved: Boolean;
begin
  if not RegQueryStringValue(EnvironmentRoot, PathOwnerKey, PathOwnerValue, OwnedEntry) then
    Exit;
  Saved := True;
  if RegQueryStringValue(EnvironmentRoot, EnvironmentKey, 'Path', Path) then
  begin
    Last := Length(Path);
    while Last > 0 do
    begin
      First := Last;
      while (First > 1) and (Path[First - 1] <> ';') do
        First := First - 1;
      Part := Copy(Path, First, Last - First + 1);
      if Part = OwnedEntry then
      begin
        if First > 1 then
          Updated := Copy(Path, 1, First - 2) + Copy(Path, Last + 1, Length(Path))
        else
          Updated := Copy(Path, Last + 2, Length(Path));
        if Updated = '' then
          Saved := RegDeleteValue(EnvironmentRoot, EnvironmentKey, 'Path')
        else
          Saved := RegWriteExpandStringValue(EnvironmentRoot, EnvironmentKey, 'Path', Updated);
        Break;
      end;
      Last := First - 2;
    end;
  end;
  if Saved then
  begin
    RegDeleteValue(EnvironmentRoot, PathOwnerKey, PathOwnerValue);
    RegDeleteKeyIfEmpty(EnvironmentRoot, PathOwnerKey);
    RegDeleteKeyIfEmpty(EnvironmentRoot, 'Software\Aorta');
  end
  else
    Log('Could not remove the installer-owned PATH entry.');
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  OwnedEntry: String;
begin
  if CurStep <> ssPostInstall then
    Exit;
  if RegQueryStringValue(EnvironmentRoot, PathOwnerKey, PathOwnerValue, OwnedEntry) then
    if (not WizardIsTaskSelected('addtopath')) or
       (NormalizePathEntry(OwnedEntry) <> NormalizePathEntry(ExpandConstant('{app}'))) then
      RemoveAppFromPath;
  if WizardIsTaskSelected('addtopath') then
    AddAppToPath;
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var
  DataDir: String;
  DataInfo: TFindRec;
  IsRedirected: Boolean;
begin
  DataDir := ExpandConstant('{localappdata}\Aorta');
  if CurUninstallStep = usUninstall then
  begin
    RemoveAppFromPath;
    if (not UninstallSilent) and DirExists(DataDir) then
      RemoveUserData := MsgBox(
        'Also remove settings, session state, and recovery snapshots from ' + DataDir + '?',
        mbConfirmation, MB_YESNO or MB_DEFBUTTON2) = IDYES;
  end;
  if (CurUninstallStep = usPostUninstall) and RemoveUserData and FindFirst(DataDir, DataInfo) then
  begin
    IsRedirected := (DataInfo.Attributes and ReparsePointAttribute) <> 0;
    FindClose(DataInfo);
    if IsRedirected then
      Log('Skipping redirected Aorta data directory: ' + DataDir)
    else if not DelTree(DataDir, True, True, True) then
      MsgBox('Some Aorta data could not be removed from ' + DataDir + '.', mbInformation, MB_OK);
  end;
end;
