/// <reference types="node" />
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import JSZip from 'jszip';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GAME_PUBLIC_URL = 'https://ais-pre-h2nv4vtpy3qzwmpwjptl27-418130107285.us-west2.run.app';
const ELECTRON_WIN_URL =
  'https://github.com/electron/electron/releases/download/v35.0.0/electron-v35.0.0-win32-x64.zip';
const ELECTRON_CACHE_ZIP = '/tmp/electron-v35.0.0-win32-x64.zip';
const PACKED_OUT_ZIP = '/tmp/Stumble_JonBTC_Windows.zip';

let buildInFlight: Promise<string> | null = null;

function runExec(cmd: string, args: string[], cwd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { cwd, maxBuffer: 10 * 1024 * 1024 }, (err, _stdout, stderr) => {
      if (err) {
        reject(new Error(stderr || err.message));
        return;
      }
      resolve();
    });
  });
}

async function ensureElectronBaseZip(): Promise<void> {
  if (fs.existsSync(ELECTRON_CACHE_ZIP) && fs.statSync(ELECTRON_CACHE_ZIP).size > 50_000_000) {
    return;
  }
  const tmpPath = `${ELECTRON_CACHE_ZIP}.tmp`;
  const res = await fetch(ELECTRON_WIN_URL, { redirect: 'follow' });
  if (!res.ok || !res.body) {
    throw new Error(`No se pudo descargar el runtime Electron (${res.status}).`);
  }
  const nodeStream = Readable.fromWeb(res.body as unknown as import('node:stream/web').ReadableStream);
  await pipeline(nodeStream, fs.createWriteStream(tmpPath));
  fs.renameSync(tmpPath, ELECTRON_CACHE_ZIP);
}

async function buildCompactInstallerZipBuffer(appUrl: string): Promise<Buffer> {
  const safeUrl = appUrl.trim() || GAME_PUBLIC_URL;
  const zip = new JSZip();

  const launchVbs = [
    'Option Explicit',
    'Dim objFSO, objShell, strDir, strUrl, strEdge1, strEdge2, strChrome1, strChrome2',
    'Set objFSO = CreateObject("Scripting.FileSystemObject")',
    'Set objShell = CreateObject("WScript.Shell")',
    'strDir = objFSO.GetParentFolderName(WScript.ScriptFullName)',
    `strUrl = "${safeUrl}"`,
    'If objFSO.FileExists(objFSO.BuildPath(strDir, "app_url.txt")) Then',
    '    Dim f, line',
    '    Set f = objFSO.OpenTextFile(objFSO.BuildPath(strDir, "app_url.txt"), 1)',
    '    If Not f.AtEndOfStream Then',
    '        line = Trim(f.ReadLine)',
    '        If Len(line) > 8 Then strUrl = line',
    '    End If',
    '    f.Close',
    'End If',
    'strEdge1 = objShell.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\\Microsoft\\Edge\\Application\\msedge.exe"',
    'strEdge2 = objShell.ExpandEnvironmentStrings("%ProgramFiles%") & "\\Microsoft\\Edge\\Application\\msedge.exe"',
    'strChrome1 = objShell.ExpandEnvironmentStrings("%ProgramFiles%") & "\\Google\\Chrome\\Application\\chrome.exe"',
    'strChrome2 = objShell.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\\Google\\Chrome\\Application\\chrome.exe"',
    'If objFSO.FileExists(strEdge1) Then',
    '    objShell.Run """" & strEdge1 & """ --app=" & strUrl & " --start-maximized", 1, False',
    'ElseIf objFSO.FileExists(strEdge2) Then',
    '    objShell.Run """" & strEdge2 & """ --app=" & strUrl & " --start-maximized", 1, False',
    'ElseIf objFSO.FileExists(strChrome1) Then',
    '    objShell.Run """" & strChrome1 & """ --app=" & strUrl & " --start-maximized", 1, False',
    'ElseIf objFSO.FileExists(strChrome2) Then',
    '    objShell.Run """" & strChrome2 & """ --app=" & strUrl & " --start-maximized", 1, False',
    'Else',
    '    objShell.Run strUrl, 1, False',
    'End If',
    '',
  ].join('\r\n');

  const launchBat = [
    '@echo off',
    'title Stumble JonBTC',
    `set "APP_URL=${safeUrl}"`,
    'if exist "%~dp0app_url.txt" set /p APP_URL=<"%~dp0app_url.txt"',
    'set "EDGE1=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'set "EDGE2=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'set "CHROME1=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"',
    'set "CHROME2=%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe"',
    'if exist "%EDGE1%" (start "" "%EDGE1%" --app=%APP_URL% --start-maximized & exit /b 0)',
    'if exist "%EDGE2%" (start "" "%EDGE2%" --app=%APP_URL% --start-maximized & exit /b 0)',
    'if exist "%CHROME1%" (start "" "%CHROME1%" --app=%APP_URL% --start-maximized & exit /b 0)',
    'if exist "%CHROME2%" (start "" "%CHROME2%" --app=%APP_URL% --start-maximized & exit /b 0)',
    'start "" "%APP_URL%"',
    'exit /b 0',
    '',
  ].join('\r\n');

  const installerVbs = [
    'Option Explicit',
    'Dim objFSO, objShell, strSourceDir, strLocalAppData, strProgramsDir, strInstallDir, strDesktop, strStartMenu, objLink',
    'Set objFSO = CreateObject("Scripting.FileSystemObject")',
    'Set objShell = CreateObject("WScript.Shell")',
    'strSourceDir = objFSO.GetParentFolderName(WScript.ScriptFullName)',
    'If Not objFSO.FileExists(objFSO.BuildPath(strSourceDir, "Lanzar_Stumble_JonBTC.vbs")) Then',
    '    MsgBox "Para instalar correctamente, primero debes EXTRAER todo el archivo .ZIP en una carpeta." & vbCrLf & vbCrLf & "1. Clic derecho en Stumble_JonBTC_Windows.zip -> Extraer todo..." & vbCrLf & "2. Abre la carpeta extraida y ejecuta Instalar.vbs.", vbExclamation, "Stumble JonBTC - Instalador"',
    '    WScript.Quit',
    'End If',
    'strLocalAppData = objShell.ExpandEnvironmentStrings("%LOCALAPPDATA%")',
    'strProgramsDir = objFSO.BuildPath(strLocalAppData, "Programs")',
    'If Not objFSO.FolderExists(strProgramsDir) Then objFSO.CreateFolder(strProgramsDir)',
    'strInstallDir = objFSO.BuildPath(strProgramsDir, "Stumble_JonBTC")',
    'If Not objFSO.FolderExists(strInstallDir) Then objFSO.CreateFolder(strInstallDir)',
    'objFSO.CopyFolder strSourceDir, strInstallDir, True',
    'strDesktop = objShell.SpecialFolders("Desktop")',
    'Set objLink = objShell.CreateShortcut(objFSO.BuildPath(strDesktop, "Stumble JonBTC.lnk"))',
    'objLink.TargetPath = "wscript.exe"',
    'objLink.Arguments = """" & objFSO.BuildPath(strInstallDir, "Lanzar_Stumble_JonBTC.vbs") & """"',
    'objLink.WorkingDirectory = strInstallDir',
    'objLink.Description = "Stumble JonBTC Oficial"',
    'objLink.Save',
    'strStartMenu = objShell.SpecialFolders("Programs")',
    'Set objLink = objShell.CreateShortcut(objFSO.BuildPath(strStartMenu, "Stumble JonBTC.lnk"))',
    'objLink.TargetPath = "wscript.exe"',
    'objLink.Arguments = """" & objFSO.BuildPath(strInstallDir, "Lanzar_Stumble_JonBTC.vbs") & """"',
    'objLink.WorkingDirectory = strInstallDir',
    'objLink.Description = "Stumble JonBTC Oficial"',
    'objLink.Save',
    'MsgBox "¡Stumble JonBTC se ha instalado con exito!" & vbCrLf & vbCrLf & "Se ha creado un acceso directo en tu Escritorio y en el Menu Inicio.", vbInformation, "Stumble JonBTC - Instalacion completada"',
    'objShell.Run "wscript.exe """ & objFSO.BuildPath(strInstallDir, "Lanzar_Stumble_JonBTC.vbs") & """", 1, False',
    '',
  ].join('\r\n');

  const installerBat = [
    '@echo off',
    'chcp 65001 >nul',
    'title Instalador de Stumble JonBTC',
    'color 0b',
    'if not exist "%~dp0Lanzar_Stumble_JonBTC.vbs" (',
    '    echo Primero extrae el archivo .ZIP ("Extraer todo...") y vuelve a ejecutar este instalador.',
    '    pause',
    '    exit /b 1',
    ')',
    'set "INSTALL_DIR=%LOCALAPPDATA%\\Programs\\Stumble_JonBTC"',
    'if not exist "%LOCALAPPDATA%\\Programs" mkdir "%LOCALAPPDATA%\\Programs"',
    'if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"',
    'xcopy /E /I /Y /Q "%~dp0*" "%INSTALL_DIR%\\" >nul 2>&1',
    'set "TMP_VBS=%TEMP%\\stumble_jonbtc_shortcuts.vbs"',
    'echo Set oWS = WScript.CreateObject("WScript.Shell") > "%TMP_VBS%"',
    'echo Set oDesk = oWS.CreateShortcut(oWS.SpecialFolders("Desktop") ^& "\\Stumble JonBTC.lnk") >> "%TMP_VBS%"',
    'echo oDesk.TargetPath = "wscript.exe" >> "%TMP_VBS%"',
    'echo oDesk.Arguments = """%INSTALL_DIR%\\Lanzar_Stumble_JonBTC.vbs""" >> "%TMP_VBS%"',
    'echo oDesk.WorkingDirectory = "%INSTALL_DIR%" >> "%TMP_VBS%"',
    'echo oDesk.Save >> "%TMP_VBS%"',
    'echo Set oMenu = oWS.CreateShortcut(oWS.SpecialFolders("Programs") ^& "\\Stumble JonBTC.lnk") >> "%TMP_VBS%"',
    'echo oMenu.TargetPath = "wscript.exe" >> "%TMP_VBS%"',
    'echo oMenu.Arguments = """%INSTALL_DIR%\\Lanzar_Stumble_JonBTC.vbs""" >> "%TMP_VBS%"',
    'echo oMenu.WorkingDirectory = "%INSTALL_DIR%" >> "%TMP_VBS%"',
    'echo oMenu.Save >> "%TMP_VBS%"',
    'cscript //nologo "%TMP_VBS%"',
    'del "%TMP_VBS%" 2>nul',
    'start "" wscript.exe "%INSTALL_DIR%\\Lanzar_Stumble_JonBTC.vbs"',
    'exit /b 0',
    '',
  ].join('\r\n');

  const uninstallerBat = [
    '@echo off',
    'del "%USERPROFILE%\\Desktop\\Stumble JonBTC.lnk" 2>nul',
    'del "%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\Stumble JonBTC.lnk" 2>nul',
    'set "INSTALL_DIR=%LOCALAPPDATA%\\Programs\\Stumble_JonBTC"',
    'start "" cmd /c "timeout /t 1 >nul & rmdir /S /Q ""%INSTALL_DIR%"""',
    'exit /b 0',
    '',
  ].join('\r\n');

  const readmeTxt = [
    'STUMBLE JONBTC - INSTALADOR OFICIAL PARA WINDOWS',
    '=================================================',
    '',
    '1. Haz clic derecho en "Stumble_JonBTC_Windows.zip" -> "Extraer todo...".',
    '2. Abre la carpeta extraida y ejecuta "Instalar.vbs" (o "Instalar_Stumble_JonBTC.bat").',
    '3. Listo! Tendras el acceso directo en tu Escritorio y Menu Inicio.',
    '',
  ].join('\r\n');

  zip.file('app_url.txt', safeUrl);
  zip.file('Lanzar_Stumble_JonBTC.vbs', launchVbs);
  zip.file('Jugar_Stumble_JonBTC.bat', launchBat);
  zip.file('Instalar.vbs', installerVbs);
  zip.file('Setup.vbs', installerVbs);
  zip.file('Instalar_Stumble_JonBTC.bat', installerBat);
  zip.file('Setup.bat', installerBat);
  zip.file('Instalar.bat', installerBat);
  zip.file('Instalar.cmd', installerBat);
  zip.file('Desinstalar.bat', uninstallerBat);
  zip.file('LEEME_INSTALACION.txt', readmeTxt);
  zip.file('LEEME.txt', readmeTxt);

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

async function buildWindowsExeZip(): Promise<string> {
  const distDir = path.join(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  if (!fs.existsSync(distIndex)) {
    await runExec('npm', ['run', 'build'], __dirname);
  }

  const distMtime = fs.statSync(distIndex).mtimeMs;
  if (fs.existsSync(PACKED_OUT_ZIP) && fs.statSync(PACKED_OUT_ZIP).mtimeMs >= distMtime) {
    return PACKED_OUT_ZIP;
  }

  await ensureElectronBaseZip();

  const pyScript = `
import json, os, sys, zipfile

base_zip, out_zip, root_dir = sys.argv[1], sys.argv[2], sys.argv[3]
tmp_zip = out_zip + '.tmp'
dist_dir = os.path.join(root_dir, 'dist')
electron_dir = os.path.join(root_dir, 'electron')

app_pkg = json.dumps({
    'name': 'stumble-jonbtc',
    'productName': 'Stumble JonBTC',
    'version': '1.0.0',
    'main': 'electron/main.cjs',
    'author': 'JonBTC'
}, indent=2)

with zipfile.ZipFile(base_zip, 'r') as zin, zipfile.ZipFile(tmp_zip, 'w', zipfile.ZIP_DEFLATED) as zout:
    for info in zin.infolist():
        name = info.filename
        if name == 'resources/default_app.asar':
            continue
        target_name = 'Stumble_JonBTC.exe' if name == 'electron.exe' else name
        data = zin.read(name)
        new_info = zipfile.ZipInfo(target_name, date_time=info.date_time)
        new_info.external_attr = info.external_attr
        new_info.compress_type = zipfile.ZIP_DEFLATED
        zout.writestr(new_info, data)

    zout.writestr('resources/app/package.json', app_pkg.encode('utf-8'))
    for fname in ('main.cjs', 'preload.cjs'):
        fpath = os.path.join(electron_dir, fname)
        if os.path.isfile(fpath):
            zout.write(fpath, f'resources/app/electron/{fname}')

    for walk_root, _, files in os.walk(dist_dir):
        for fname in files:
            full = os.path.join(walk_root, fname)
            rel = os.path.relpath(full, dist_dir).replace('\\\\', '/')
            zout.write(full, f'resources/app/dist/{rel}')

os.replace(tmp_zip, out_zip)
`;

  await runExec('python3', ['-c', pyScript, ELECTRON_CACHE_ZIP, PACKED_OUT_ZIP, __dirname], __dirname);
  return PACKED_OUT_ZIP;
}

async function getOrBuildWindowsZip(): Promise<string> {
  if (!buildInFlight) {
    buildInFlight = buildWindowsExeZip().finally(() => {
      buildInFlight = null;
    });
  }
  return buildInFlight;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);

  app.get('/api/windows-zip', async (_req: Request, res: Response) => {
    try {
      const buf = await buildCompactInstallerZipBuffer(GAME_PUBLIC_URL);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="Stumble_JonBTC_Windows.zip"');
      res.setHeader('Content-Length', String(buf.length));
      res.end(buf);
    } catch (err) {
      console.error('Error building compact Windows ZIP:', err);
      res.status(500).json({ error: 'No se pudo generar el instalador.' });
    }
  });

  app.get('/api/windows-zip-exe', async (_req: Request, res: Response) => {
    try {
      const zipPath = await getOrBuildWindowsZip();
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="Stumble_JonBTC_Windows.zip"');
      const stat = fs.statSync(zipPath);
      res.setHeader('Content-Length', String(stat.size));
      fs.createReadStream(zipPath).pipe(res);
    } catch (err) {
      console.error('Error building Windows EXE ZIP:', err);
      res.status(500).json({ error: 'No se pudo empaquetar Stumble_JonBTC.exe.' });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
      },
      plugins: disableHmr
        ? [
            {
              name: 'disable-vite-client-ws',
              transform(code: string, id: string) {
                if (id.replace(/[?#].*$/, '').endsWith('/vite/dist/client/client.mjs')) {
                  return code.replace(
                    'transport.connect(createHMRHandler(handleMessage));',
                    '/* HMR disabled: WebSocket connection skipped */'
                  );
                }
              },
            },
          ]
        : [],
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Stumble JonBTC server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
