#requires -Version 5.1
<#
Build-Release.ps1 - Optimised, stripped Windows release build for Aorta.

Builds aorta.app.main with the Blood release profile (--release --opt z), strips the
COFF symbol/string table and DWARF debug sections with llvm-strip --strip-all, publishes
dist\windows-x64\Aorta.exe, makes the portable ZIP, and compiles the Inno Setup
installer ONLY when ISCC.exe is already installed. For the smallest portable ZIP, set
AORTA_7ZIP to a local 7z.exe (or have 7z.exe installed or bundled with a local app);
without 7-Zip it falls back to Windows tar. It never downloads, installs or runs
anything.

Authenticode signing is optional and driven only by environment variables:
  AORTA_SIGN_THUMBPRINT  Certificate SHA-1 thumbprint in the CurrentUser\My store.
                          When set, Aorta.exe is signed before copying/zipping/packaging
                          and the Inno Setup installer (including its uninstaller) is signed.
  AORTA_TIMESTAMP_URL    Optional RFC 3161 https:// timestamp URL used with signtool.
  AORTA_SIGNTOOL         Optional explicit path to signtool.exe.
Unsigned builds write signed=false to dist\windows-x64\build-info.txt.

Usage:
    powershell -NoProfile -ExecutionPolicy Bypass -File windows\Build-Release.ps1
    powershell -NoProfile -ExecutionPolicy Bypass -File windows\Build-Release.ps1 -Version 0.2.0 -NumericVersion 0.2.0.0
    $env:AORTA_SIGN_THUMBPRINT = '...'; $env:AORTA_TIMESTAMP_URL = 'https://timestamp.digicert.com'
    powershell -NoProfile -ExecutionPolicy Bypass -File windows\Build-Release.ps1
#>
[CmdletBinding()]
param(
    [string]$Version = '0.1.7',
    [string]$NumericVersion = '0.1.7.0'
)

$ErrorActionPreference = 'Stop'

if ($Version -notmatch '^[0-9A-Za-z.-]+$') { throw "Version '$Version' contains unsupported characters." }
if ($NumericVersion -notmatch '^\d+\.\d+\.\d+\.\d+$') { throw "NumericVersion '$NumericVersion' must have four numeric parts." }

$signThumbprintRaw = [string]$env:AORTA_SIGN_THUMBPRINT
$signThumbprint = ($signThumbprintRaw -replace '[\s\u200E]', '').ToUpperInvariant()
if ($signThumbprintRaw.Trim().Length -gt 0 -and $signThumbprint.Length -eq 0) {
    throw 'AORTA_SIGN_THUMBPRINT contains only whitespace or invisible direction marks.'
}
$signRelease = $signThumbprint.Length -gt 0

$timestampUrl = ([string]$env:AORTA_TIMESTAMP_URL).Trim()
if ($timestampUrl) {
    $timestampUri = $null
    if (-not [Uri]::TryCreate($timestampUrl, [UriKind]::Absolute, [ref]$timestampUri) -or $timestampUri.Scheme -ne 'https') {
        throw "AORTA_TIMESTAMP_URL must be an absolute https:// URL, got '$timestampUrl'."
    }
}

$root = Split-Path -Parent $PSScriptRoot
$tools = if ($env:AORTA_BLOOD_HOME) {
    $env:AORTA_BLOOD_HOME
} else {
    Join-Path (Split-Path -Parent $root) '.tools'
}
$bloodExe = Join-Path $tools 'bin\blood.exe'
if (-not (Test-Path -LiteralPath $bloodExe -PathType Leaf)) {
    throw "Blood compiler not found at '$bloodExe'. Set AORTA_BLOOD_HOME or install the toolchain at '$tools'."
}
$linkExe = Join-Path $root '.blood\toolchain\link.exe'
if (-not (Test-Path -LiteralPath $linkExe -PathType Leaf)) {
    throw "Blood linker not found at '$linkExe'. Run windows\toolchain\Bootstrap.ps1 first (or copy .blood\toolchain from a configured checkout)."
}
$hbScript = Join-Path $root 'tools\hb.ps1'
if (-not (Test-Path -LiteralPath $hbScript -PathType Leaf)) {
    throw "Build helper script not found at '$hbScript'."
}

$bloodVersionLines = @()
$bloodVersionExit = 1
$prevEap = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
try {
    $bloodVersionLines = @(& $bloodExe --version 2>&1 | ForEach-Object { "$_" })
    $bloodVersionExit = $LASTEXITCODE
} finally {
    $ErrorActionPreference = $prevEap
}
if ($bloodVersionExit -ne 0) {
    throw "blood --version failed with exit code $bloodVersionExit."
}
$bloodVersionLine = ''
if ($bloodVersionLines.Count -gt 0) { $bloodVersionLine = ([string]$bloodVersionLines[0]).Trim() }
if ($bloodVersionLine -notmatch '^blood 0\.0\.23(\s|$)') {
    throw "Unsupported Blood compiler version '$bloodVersionLine'. Build-Release.ps1 requires Blood 0.0.23 (reported first line must match '^blood 0\.0\.23(\s|$)')."
}

function Find-LlvmTool {
    param([string]$RepoRoot, [string]$Name)
    $candidates = New-Object System.Collections.Generic.List[string]
    $clangPathFile = Join-Path $RepoRoot '.blood\toolchain\clang.path'
    if (Test-Path -LiteralPath $clangPathFile -PathType Leaf) {
        $clang = ([IO.File]::ReadAllText($clangPathFile)).Trim()
        if ($clang) { $candidates.Add((Join-Path (Split-Path -Parent $clang) "$Name.exe")) }
    }
    if ($env:AORTA_LLVM_HOME) { $candidates.Add((Join-Path $env:AORTA_LLVM_HOME "bin\$Name.exe")) }
    foreach ($c in $candidates) {
        if ($c -and (Test-Path -LiteralPath $c -PathType Leaf)) { return (Resolve-Path -LiteralPath $c).Path }
    }
    $cmd = Get-Command "$Name.exe" -ErrorAction SilentlyContinue
    if (-not $cmd) { $cmd = Get-Command $Name -ErrorAction SilentlyContinue }
    if ($cmd) { return $cmd.Source }
    throw "$Name.exe was not found. Set AORTA_LLVM_HOME to your llvm-mingw folder, or run windows\toolchain\Bootstrap.ps1 so .blood\toolchain\clang.path points at clang.exe in the toolchain bin directory."
}

function Find-Iscc {
    if ($env:ISCC -and (Test-Path -LiteralPath $env:ISCC -PathType Leaf)) { return (Resolve-Path -LiteralPath $env:ISCC).Path }
    $cmd = Get-Command 'iscc.exe' -ErrorAction SilentlyContinue
    if (-not $cmd) { $cmd = Get-Command 'ISCC' -ErrorAction SilentlyContinue }
    if ($cmd) { return $cmd.Source }
    $candidates = @()
    foreach ($base in @(${env:ProgramFiles(x86)}, $env:ProgramFiles)) {
        if ($base) { $candidates += (Join-Path $base 'Inno Setup 6\ISCC.exe') }
    }
    if ($env:LOCALAPPDATA) { $candidates += (Join-Path $env:LOCALAPPDATA 'Programs\Inno Setup 6\ISCC.exe') }
    foreach ($c in $candidates) {
        if ($c -and (Test-Path -LiteralPath $c -PathType Leaf)) { return (Resolve-Path -LiteralPath $c).Path }
    }
    return $null
}

function Find-SignTool {
    if ($env:AORTA_SIGNTOOL) {
        if (-not (Test-Path -LiteralPath $env:AORTA_SIGNTOOL -PathType Leaf)) {
            throw "AORTA_SIGNTOOL does not point to a file: '$($env:AORTA_SIGNTOOL)'."
        }
        return (Resolve-Path -LiteralPath $env:AORTA_SIGNTOOL).Path
    }
    $cmd = Get-Command 'signtool.exe' -ErrorAction SilentlyContinue
    if (-not $cmd) { $cmd = Get-Command 'signtool' -ErrorAction SilentlyContinue }
    if ($cmd) { return $cmd.Source }
    $kitsRoots = @()
    if (${env:ProgramFiles(x86)}) { $kitsRoots += ${env:ProgramFiles(x86)} }
    if ($env:ProgramFiles) { $kitsRoots += $env:ProgramFiles }
    $candidates = New-Object System.Collections.Generic.List[string]
    foreach ($kitsRoot in $kitsRoots) {
        $pattern = Join-Path $kitsRoot 'Windows Kits\10\bin\*\x64\signtool.exe'
        foreach ($candidate in @(Get-ChildItem -Path $pattern -File -ErrorAction SilentlyContinue | Sort-Object FullName -Descending)) {
            if (Test-Path -LiteralPath $candidate.FullName -PathType Leaf) { $candidates.Add($candidate.FullName) }
        }
    }
    if ($candidates.Count -gt 0) { return $candidates[0] }
    throw "signtool.exe was not found. Install the Windows SDK, add signtool.exe to PATH, or set AORTA_SIGNTOOL."
}

function Format-InnoSignToolArg {
    param([string]$Value)
    # Inno Setup replaces $q with a quote inside SignTool commands, so the /S command line can be
    # passed as a single argument without embedded quotes being mangled by Windows PowerShell 5.1.
    $escaped = $Value.Replace('$', '$$')
    return '$q' + $escaped + '$q'
}

function Invoke-AuthenticodeSign {
    param([string]$FilePath, [string]$Description)
    if (-not $signRelease) { return }
    $signArgs = @('sign', '/sha1', $signThumbprint, '/s', 'My', '/d', $Description, '/fd', 'sha256')
    if ($timestampUrl) { $signArgs += @('/tr', $timestampUrl, '/td', 'sha256') }
    $signArgs += $FilePath
    $signOutput = @()
    $signExit = 1
    $prev = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $signOutput = @(& $signTool @signArgs 2>&1 | ForEach-Object { "$_" })
        $signExit = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $prev
    }
    if ($signExit -ne 0) {
        $details = ($signOutput | ForEach-Object { "$_" }) -join [Environment]::NewLine
        throw "signtool sign failed with exit code $signExit for '$FilePath'.`n$details"
    }
    Write-Output "Signed (Authenticode): $FilePath"
}

function Format-MiB {
    param([long]$Bytes)
    '{0:N2} MiB' -f ($Bytes / 1MB)
}

function Find-SevenZip {
    if ($env:AORTA_7ZIP) { return (Resolve-Path -LiteralPath $env:AORTA_7ZIP).Path }
    foreach ($name in @('7z.exe', '7za.exe')) {
        $cmd = Get-Command $name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($cmd) { return $cmd.Source }
    }
    $candidates = New-Object System.Collections.Generic.List[string]
    foreach ($base in @($env:ProgramFiles, ${env:ProgramFiles(x86)}, $env:LOCALAPPDATA)) {
        if ($base) {
            $candidates.Add((Join-Path $base '7-Zip\7z.exe'))
            $candidates.Add((Join-Path $base '7-Zip\7za.exe'))
        }
    }
    if ($env:LOCALAPPDATA) {
        $candidates.Add((Join-Path $env:LOCALAPPDATA 'Programs\7-Zip\7z.exe'))
        $candidates.Add((Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links\7z.exe'))
    }
    if ($env:ProgramData) { $candidates.Add((Join-Path $env:ProgramData 'chocolatey\bin\7z.exe')) }
    if ($env:USERPROFILE) { $candidates.Add((Join-Path $env:USERPROFILE 'scoop\shims\7z.exe')) }
    foreach ($key in @('HKLM:\SOFTWARE\7-Zip', 'HKLM:\SOFTWARE\WOW6432Node\7-Zip', 'HKCU:\SOFTWARE\7-Zip')) {
        try {
            $props = Get-ItemProperty -LiteralPath $key -ErrorAction Stop
            foreach ($dir in @($props.Path64, $props.Path)) {
                if ($dir) {
                    $candidates.Add((Join-Path $dir '7z.exe'))
                    $candidates.Add((Join-Path $dir '7za.exe'))
                }
            }
        } catch { }
    }
    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path -LiteralPath $candidate -PathType Leaf)) { return $candidate }
    }
    # Some installed apps ship the official 7z.exe inside their own program folder (for example
    # C:\Program Files\NVIDIA Corporation\NVIDIA App\7z.exe). A shallow, bounded search finds
    # those without touching the network or installing anything; any failure falls back below.
    foreach ($base in @($env:ProgramFiles, ${env:ProgramFiles(x86)}, (Join-Path $env:LOCALAPPDATA 'Programs'))) {
        if (-not $base -or -not (Test-Path -LiteralPath $base -PathType Container)) { continue }
        $found = Get-ChildItem -LiteralPath $base -Filter '7z.exe' -File -Recurse -Depth 2 -ErrorAction SilentlyContinue |
            Sort-Object FullName | Select-Object -First 1
        if ($found) { return $found.FullName }
    }
    return $null
}

function New-ZipFromDirectory {
    param([string]$SourceDirectory, [string]$ZipPath, [string[]]$Entries)
    # 7-Zip updates an existing archive, which would retain obsolete entries.
    if (Test-Path -LiteralPath $ZipPath) { Remove-Item -LiteralPath $ZipPath -Force }
    $sevenZip = Find-SevenZip
    if ($sevenZip) {
        Write-Output "Portable ZIP encoder: $sevenZip (Deflate, 15 passes)"
        $sevenZipExit = 1
        Push-Location -LiteralPath $SourceDirectory
        try {
            # Explicit method 8 keeps the archive compatible with Explorer and Expand-Archive.
            & $sevenZip a -tzip -mx=9 -mm=Deflate:fb=258:pass=15 -mtc=off $ZipPath @Entries | Out-Null
            $sevenZipExit = $LASTEXITCODE
        } finally {
            Pop-Location
        }
        if ($sevenZipExit -eq 0 -and (Test-Path -LiteralPath $ZipPath -PathType Leaf)) { return }
        Write-Warning "7-Zip failed with exit code $sevenZipExit. Retrying with Windows tar."
        if (Test-Path -LiteralPath $ZipPath) { Remove-Item -LiteralPath $ZipPath -Force }
    }

    $tar = Join-Path $env:SystemRoot 'System32\tar.exe'
    if (Test-Path -LiteralPath $tar -PathType Leaf) {
        Write-Output 'Portable ZIP encoder: Windows tar (Deflate level 9)'
        & $tar -acf $ZipPath --options zip:compression-level=9 -C $SourceDirectory @Entries
        if ($LASTEXITCODE -eq 0) { return }
        Write-Warning 'Windows tar could not create a level 9 ZIP. Retrying with .NET.'
        if (Test-Path -LiteralPath $ZipPath) { Remove-Item -LiteralPath $ZipPath -Force }
    }

    Write-Output 'Portable ZIP encoder: .NET (Optimal)'
    $zip = [System.IO.Compression.ZipFile]::Open($ZipPath, [System.IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($entry in $Entries) {
            $file = Join-Path $SourceDirectory $entry
            [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file, $entry, [System.IO.Compression.CompressionLevel]::Optimal)
        }
    } finally {
        $zip.Dispose()
    }
}

$stripExe = Find-LlvmTool -RepoRoot $root -Name 'llvm-strip'
$signTool = $null
if ($signRelease) {
    $signTool = Find-SignTool
}
$env:AORTA_BLOOD_HOME = $tools
$env:BLOOD_CC = $linkExe

$releaseDir = Join-Path $root '.blood\release'
$workExe = Join-Path $releaseDir 'Aorta.exe'
$distExeDir = Join-Path $root 'dist\windows-x64'
$distExe = Join-Path $distExeDir 'Aorta.exe'
$distDir = Join-Path $root 'dist'
$installerDir = Join-Path $distDir 'installer'
$portableZip = Join-Path $distDir "Aorta-$Version-windows-x64.zip"
$issPath = Join-Path $PSScriptRoot 'Aorta.iss'

New-Item -ItemType Directory -Force $releaseDir | Out-Null

Write-Output 'Building Aorta release (aorta.app.main --release --opt z)...'
Write-Output "  Repo root: $root"
Write-Output "  Blood:     $bloodExe"
Write-Output "  BLOOD_CC:  $linkExe"
Write-Output "  Strip:     $stripExe"
Write-Output "  Work exe:  $workExe"
Write-Output "  Compiler:  $bloodVersionLine"
if ($signRelease) {
    Write-Output "  SignTool:  $signTool"
    Write-Output "  Sign cert: $signThumbprint (certificate store My)"
    if ($timestampUrl) { Write-Output "  Timestamp: $timestampUrl" }
} else {
    Write-Output '  Signing:   disabled (AORTA_SIGN_THUMBPRINT is not set)'
}

$buildOutput = @()
$buildExit = 1
Push-Location -LiteralPath $root
try {
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        & $hbScript -Lane app build aorta.app.main --release --opt z -o '.blood\release\Aorta.exe' 2>&1 | Tee-Object -Variable buildOutput
        $buildExit = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $prevEap
    }
} finally {
    Pop-Location
}
if ($buildExit -ne 0) {
    $details = ($buildOutput | ForEach-Object { "$_" }) -join [Environment]::NewLine
    throw "Aorta release build failed with exit code $buildExit.`n$details"
}
if (-not (Test-Path -LiteralPath $workExe -PathType Leaf)) {
    throw "Build reported success, but '$workExe' was not found."
}

$unstrippedBytes = (Get-Item -LiteralPath $workExe).Length
Write-Output ("Unstripped release exe: {0:N0} bytes ({1})" -f $unstrippedBytes, (Format-MiB $unstrippedBytes))

$prevEap = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
& $stripExe --strip-all $workExe
$stripExit = $LASTEXITCODE
$ErrorActionPreference = $prevEap
if ($stripExit -ne 0) { throw "llvm-strip --strip-all failed with exit code $stripExit." }

$strippedBytes = (Get-Item -LiteralPath $workExe).Length
Write-Output ("Stripped release exe:   {0:N0} bytes ({1}), removed {2:N0} bytes" -f $strippedBytes, (Format-MiB $strippedBytes), ($unstrippedBytes - $strippedBytes))

# The toolchain links a console program, which opens a black window beside the editor when started
# from Explorer or a shortcut. Set the PE header's subsystem to Windows GUI (2), as Build-App.ps1 does.
# Validate the MZ, PE\0\0 and optional-header magic before touching the subsystem field.
$stream = [IO.File]::Open($workExe, 'Open', 'ReadWrite')
try {
    $reader = New-Object IO.BinaryReader($stream)
    $fileLength = [long]$stream.Length
    if ($fileLength -lt 0x40) { throw "'$workExe' is too small to be a PE executable." }
    $stream.Position = 0
    if ($reader.ReadUInt16() -ne 0x5A4D) { throw "'$workExe' is not a PE executable (missing MZ signature)." }
    $stream.Position = 0x3C
    $peOffset = [long]$reader.ReadInt32()
    if ($peOffset -lt 0x40 -or ($peOffset + 24 + 70) -gt $fileLength) {
        throw "'$workExe' has an invalid PE header offset ($peOffset)."
    }
    $stream.Position = $peOffset
    if ($reader.ReadUInt32() -ne 0x00004550) { throw "'$workExe' is not a PE executable (missing PE\0\0 signature)." }
    $optionalHeaderOffset = $peOffset + 24
    $stream.Position = $optionalHeaderOffset
    $optionalMagic = $reader.ReadUInt16()
    if ($optionalMagic -ne 0x10B -and $optionalMagic -ne 0x20B) {
        throw ("'{0}' has an unsupported PE optional-header magic 0x{1:X}." -f $workExe, $optionalMagic)
    }
    $subsystemOffset = $optionalHeaderOffset + 68
    $stream.Position = $subsystemOffset
    if ($reader.ReadUInt16() -eq 3) {
        $stream.Position = $subsystemOffset
        $stream.Write([byte[]](2, 0), 0, 2)
    }
} finally { $stream.Close() }
# Compile a VERSIONINFO resource, then embed it together with the app icon before signing.
$rc = Find-LlvmTool -RepoRoot $root -Name 'llvm-rc'
$readobj = Find-LlvmTool -RepoRoot $root -Name 'llvm-readobj'
$versionResource = Join-Path $releaseDir 'AortaVersion.res'
$resourceScript = Join-Path $releaseDir 'AortaVersion.rc'
$numericParts = @($NumericVersion.Split('.') | ForEach-Object { [uint16]$_ })
$resourceDefines = @(
    ('#define AORTA_NUMERIC_VERSION ' + ($numericParts -join ','))
    ('#define AORTA_DISPLAY_VERSION "' + $Version + '"')
)
$resourceBody = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'AortaVersion.rc'))
[IO.File]::WriteAllText($resourceScript, (($resourceDefines -join "`r`n") + "`r`n" + $resourceBody))
& $rc /FO $versionResource $resourceScript
if ($LASTEXITCODE -ne 0) { throw "llvm-rc failed with exit code $LASTEXITCODE." }
& (Join-Path $root 'tools\Set-ExeIcon.ps1') -Exe $workExe -Icon (Join-Path $root 'brand\aorta.ico') -VersionResource $versionResource

$exeVersion = [Diagnostics.FileVersionInfo]::GetVersionInfo($workExe)
$exeNumericVersion = @($exeVersion.FileMajorPart, $exeVersion.FileMinorPart,
    $exeVersion.FileBuildPart, $exeVersion.FilePrivatePart) -join '.'
if ($exeVersion.ProductName -ne 'Aorta' -or $exeVersion.ProductVersion -ne $Version -or
    $exeNumericVersion -ne ($numericParts -join '.')) {
    throw "The embedded Aorta.exe version metadata did not match release $Version ($NumericVersion)."
}

# A clean Windows 10+ machine must be able to load the executable without a compiler or redistributable.
$importReport = & $readobj --coff-imports $workExe
if ($LASTEXITCODE -ne 0) { throw "llvm-readobj failed with exit code $LASTEXITCODE." }
$imports = @($importReport | ForEach-Object {
    if ($_ -match '^\s+Name:\s+(\S+\.dll)\s*$') { $Matches[1] }
} | Sort-Object -Unique)
if ($imports.Count -eq 0) { throw 'No DLL imports were found in the Windows executable.' }
foreach ($dll in $imports) {
    if ($dll -match '^(api-ms-win-(core|crt)-|ext-ms-win-)') { continue }
    if ($dll -match '^(vcruntime|msvcp[0-9]|msvcr[0-9]|concrt|vcomp|lib)' -or
        -not (Test-Path -LiteralPath (Join-Path "$env:WINDIR\System32" $dll) -PathType Leaf)) {
        throw "Windows release imports an external runtime or missing system DLL: $dll"
    }
}
Write-Output ("Windows DLL imports: " + ($imports -join ', '))
Invoke-AuthenticodeSign -FilePath $workExe -Description 'Aorta'
New-Item -ItemType Directory -Force $distExeDir, $distDir | Out-Null
Copy-Item -LiteralPath $workExe -Destination $distExe -Force
Write-Output "Published: $distExe"

# Portable ZIP: Aorta.exe beside a 'portable' marker file makes aorta.store keep settings
# and recovery snapshots in .\data next to the executable instead of %LOCALAPPDATA%\Aorta.
$stageRoot = Join-Path $releaseDir 'portable-stage'
$stageApp = Join-Path $stageRoot 'Aorta'
if (Test-Path -LiteralPath $stageRoot) { Remove-Item -LiteralPath $stageRoot -Recurse -Force }
New-Item -ItemType Directory -Force $stageApp | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'THIRD-PARTY-NOTICES.md') -Destination $stageApp -Force
Copy-Item -LiteralPath $distExe -Destination (Join-Path $stageApp 'Aorta.exe') -Force
Copy-Item -LiteralPath (Join-Path $root 'README.md') -Destination (Join-Path $stageApp 'README.md') -Force
$notices = Join-Path $root 'CODE-OSS-NOTICES.md'
if (Test-Path -LiteralPath $notices -PathType Leaf) { Copy-Item -LiteralPath $notices -Destination (Join-Path $stageApp 'CODE-OSS-NOTICES.md') -Force }
$icon = Join-Path $root 'brand\aorta.ico'
if (Test-Path -LiteralPath $icon -PathType Leaf) { Copy-Item -LiteralPath $icon -Destination (Join-Path $stageApp 'Aorta.ico') -Force }
$portableNote = @(
    'Aorta portable package',
    '',
    'Run Aorta.exe (or Aorta.cmd) to start Aorta with settings, session state and recovery snapshots',
    'kept in the "data" folder beside the executable. Aorta detects this "portable" marker file',
    '(or an existing "data" folder) beside Aorta.exe automatically, and Aorta.cmd also sets',
    'AORTA_DATA_DIR explicitly. Keep this folder writable.',
    'This package creates no PATH entry, registry key, file association or shortcut.',
    ''
) -join "`r`n"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[IO.File]::WriteAllText((Join-Path $stageApp 'portable'), $portableNote, $utf8NoBom)
$launcher = @(
    '@echo off',
    'rem Aorta portable launcher: keep settings and recovery data beside the executable.',
    'set "AORTA_DATA_DIR=%~dp0data"',
    'start "" "%~dp0Aorta.exe" %*',
    ''
) -join "`r`n"
[IO.File]::WriteAllText((Join-Path $stageApp 'Aorta.cmd'), $launcher, $utf8NoBom)
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$entries = @(Get-ChildItem -LiteralPath $stageRoot -Recurse -File | Sort-Object FullName | ForEach-Object {
    $_.FullName.Substring($stageRoot.Length + 1).Replace('\', '/')
})
New-ZipFromDirectory -SourceDirectory $stageRoot -ZipPath $portableZip -Entries $entries
# Read every member through Windows .NET before checksumming the release.
$archive = [IO.Compression.ZipFile]::OpenRead($portableZip)
try {
    if ($archive.Entries.Count -ne $entries.Count) { throw 'Unexpected portable ZIP entry count.' }
    foreach ($name in $entries) {
        $entry = $archive.GetEntry($name)
        if (-not $entry) { throw "Missing portable ZIP entry: $name" }
        $stream = $entry.Open()
        try { $actual = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash }
        finally { $stream.Dispose() }
        $expected = (Get-FileHash -LiteralPath (Join-Path $stageRoot $name) -Algorithm SHA256).Hash
        if ($actual -ne $expected) { throw "Portable ZIP content mismatch: $name" }
    }
} finally { $archive.Dispose() }
$zipBytes = (Get-Item -LiteralPath $portableZip).Length
Write-Output ("Portable zip: {0} ({1:N0} bytes, {2})" -f $portableZip, $zipBytes, (Format-MiB $zipBytes))

# Installer: compile only when Inno Setup is already installed.
$iscc = Find-Iscc
$installerPath = Join-Path $installerDir "Aorta-Setup-$Version-x64.exe"
$installerBuilt = $false
if ($iscc) {
    Write-Output "Inno Setup found: $iscc"
    New-Item -ItemType Directory -Force $installerDir | Out-Null
    $isccArgs = @(
        "/DAppVersion=$Version",
        "/DAppNumericVersion=$NumericVersion",
        "/DSourceExe=$distExe",
        "/DOutputDir=$installerDir",
        "/DExeName=Aorta.exe"
    )
    if ($signRelease) {
        $innoSignParts = @(
            (Format-InnoSignToolArg $signTool),
            'sign', '/sha1', $signThumbprint, '/s', 'My', '/d', (Format-InnoSignToolArg 'Aorta Setup'), '/fd', 'sha256'
        )
        if ($timestampUrl) { $innoSignParts += @('/tr', (Format-InnoSignToolArg $timestampUrl), '/td', 'sha256') }
        $innoSignParts += '$f'
        $isccArgs += '/DSignUninstaller=yes'
        $isccArgs += ('/Saortasign=' + ($innoSignParts -join ' '))
    }
    $isccArgs += $issPath
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & $iscc @isccArgs 2>&1 | ForEach-Object { Write-Output "$_" }
    $isccExit = $LASTEXITCODE
    $ErrorActionPreference = $prevEap
    if ($isccExit -ne 0) { throw "ISCC failed with exit code $isccExit." }
    if (-not (Test-Path -LiteralPath $installerPath -PathType Leaf)) { throw "ISCC succeeded but '$installerPath' was not produced." }
    Invoke-AuthenticodeSign -FilePath $installerPath -Description 'Aorta Setup'
    $installerBuilt = $true
    $setupBytes = (Get-Item -LiteralPath $installerPath).Length
    Write-Output ("Installer: {0} ({1:N0} bytes, {2})" -f $installerPath, $setupBytes, (Format-MiB $setupBytes))
} else {
    Write-Output 'Inno Setup (ISCC.exe) is not installed; skipped installer compilation (nothing was downloaded or installed).'
    # A setup left over from an earlier run must not survive beside a fresh SHA256SUMS.txt
    # that does not cover it; Publish-Release.ps1 would otherwise reject the stale file.
    if (Test-Path -LiteralPath $installerPath -PathType Leaf) {
        Remove-Item -LiteralPath $installerPath -Force
        Write-Output "Removed stale installer left by an earlier build: $installerPath"
    }
}

# Checksums for the published artifacts. Only include the installer when ISCC actually built it
# in this run; a stale installer left by an earlier build must not be hashed or published.
$hashLines = New-Object System.Collections.Generic.List[string]
$artifactsToHash = @($distExe, $portableZip)
if ($installerBuilt) { $artifactsToHash += $installerPath }
foreach ($artifact in $artifactsToHash) {
    if (Test-Path -LiteralPath $artifact -PathType Leaf) {
        $hash = (Get-FileHash -LiteralPath $artifact -Algorithm SHA256).Hash
        $name = Split-Path -Parent $artifact | Split-Path -Leaf
        $label = if ($name -eq 'installer') { "installer/$(Split-Path -Leaf $artifact)" } elseif ($name -eq 'windows-x64') { "windows-x64/$(Split-Path -Leaf $artifact)" } else { Split-Path -Leaf $artifact }
        $hashLines.Add("$hash  $label")
        Write-Output ("SHA-256 {0}  {1}" -f $hash, $artifact)
    }
}
[IO.File]::WriteAllLines((Join-Path $distDir 'SHA256SUMS.txt'), $hashLines, $utf8NoBom)

# Build provenance for Publish-Release.ps1: Windows artifacts are published only when signed=true.
$buildInfoLines = @(
    "version=$Version",
    "compiler=$bloodVersionLine",
    "signed=$($signRelease.ToString().ToLowerInvariant())",
    "installer_built=$($installerBuilt.ToString().ToLowerInvariant())"
)
$buildInfoPath = Join-Path $distExeDir 'build-info.txt'
[IO.File]::WriteAllLines($buildInfoPath, $buildInfoLines, $utf8NoBom)
Write-Output "Build info: $buildInfoPath"
Write-Output ''
if ($signRelease) {
    Write-Output 'Release build is SIGNED: Aorta.exe and the installer (when built) were signed with Authenticode.'
} else {
    Write-Output 'Release build is UNSIGNED: no Authenticode signature or timestamp was applied to Aorta.exe or the setup.'
}
