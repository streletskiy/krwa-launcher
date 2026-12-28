@echo off
setlocal
cd /d "%~dp0launcher-src"
set "KRWA_NODE_DIR=%~dp0tools\node-v26.15.1-win-x64"
set "KRWA_NODE=%KRWA_NODE_DIR%\node.exe"
set "PATH=%KRWA_NODE_DIR%;%PATH%"
set "KRWA_BUILDER=.\node_modules\electron-builder\out\cli\cli.js"
set "KRWA_RCEDIT=%~dp0tools\rcedit-x64.exe"
if not exist "%KRWA_NODE%" (
  echo Node.js not found: %KRWA_NODE%
  exit /b 1
)
if not exist "%KRWA_RCEDIT%" (
  echo rcedit not found: %KRWA_RCEDIT%
  exit /b 1
)
for /f "delims=" %%V in ('node -p "require('./package.json').version"') do set "KRWA_VERSION=%%V"
if not defined KRWA_VERSION (
  echo Unable to read launcher version from package.json
  exit /b 1
)
"%KRWA_NODE%" "%KRWA_BUILDER%" --win --dir
if errorlevel 1 exit /b %errorlevel%
copy /y ".\build\app-update.yml" ".\dist\win-unpacked\resources\app-update.yml" >nul
if errorlevel 1 exit /b %errorlevel%
"%KRWA_RCEDIT%" ".\dist\win-unpacked\KRWA Launcher.exe" --set-icon ".\build\icon.ico" --set-file-version "%KRWA_VERSION%" --set-product-version "%KRWA_VERSION%" --set-version-string ProductName "KRWA Launcher" --set-version-string FileDescription "KRWA Minecraft Launcher" --set-version-string CompanyName "KRWA Server"
if errorlevel 1 exit /b %errorlevel%
"%KRWA_NODE%" ".\tests\verify-package.cjs" ".\dist\win-unpacked\resources\app.asar" "%KRWA_VERSION%"
if errorlevel 1 exit /b %errorlevel%
"%KRWA_NODE%" "%KRWA_BUILDER%" --win nsis --prepackaged ".\dist\win-unpacked"
if errorlevel 1 exit /b %errorlevel%
cd /d "%~dp0"
docker build --tag krwa/launcher-build:26.15.1 "%~dp0containers\launcher-build"
if errorlevel 1 exit /b %errorlevel%
docker run --rm -v "%~dp0launcher-src:/project" -v krwa_launcher_node_modules:/project/node_modules -w /project krwa/launcher-build:26.15.1 bash -c "npm ci --no-audit --no-fund --prefer-offline && npx electron-builder --linux AppImage deb pacman --config.directories.output=dist-linux"
if errorlevel 1 exit /b %errorlevel%
cd /d "%~dp0launcher-src"
"%KRWA_NODE%" ".\tests\verify-package.cjs" ".\dist-linux\linux-unpacked\resources\app.asar" "%KRWA_VERSION%"
exit /b %errorlevel%
