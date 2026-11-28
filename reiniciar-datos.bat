@echo off
chcp 65001 >nul
cd /d "%~dp0backend"
if not exist "node_modules" (
  echo Primero ejecute iniciar.bat una vez.
  pause
  exit /b 1
)
echo Se borraran los datos y se cargaran de nuevo los datos de prueba.
echo Cierre antes la ventana del sistema si esta abierta.
pause
node src/seed.js --reset
pause
