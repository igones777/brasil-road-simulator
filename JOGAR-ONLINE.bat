@echo off
cd /d "%~dp0servidor" || exit /b 1
where node >nul 2>&1
if errorlevel 1 (
  echo Instale o Node.js LTS em https://nodejs.org e abra este arquivo novamente.
  pause
  exit /b 1
)
if not exist "node_modules\ws\package.json" (
  call npm ci --omit=dev --no-audit --no-fund
  if errorlevel 1 (
    echo Falha ao instalar o servidor. Verifique sua internet.
    pause
    exit /b 1
  )
)
echo Mantenha esta janela aberta e compartilhe o endereco da rede de casa.
node servidor.js
pause
