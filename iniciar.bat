@echo off
chcp 65001 >nul
title Sistema de Actividades Comunitarias - Release 1
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto sinnode

if exist "backend\node_modules" goto iniciar
echo Instalando dependencias por primera vez. Necesita internet y tarda 1 o 2 minutos...
pushd backend
call npm install --omit=dev
if errorlevel 1 goto errorinstalar
popd

:iniciar
echo.
echo Iniciando el sistema en http://localhost:3001
echo Para detenerlo, cierre esta ventana.
echo.
start "" cmd /c "timeout /t 3 >nul & start http://localhost:3001"
pushd backend
node src/server.js
popd
pause
exit /b 0

:sinnode
echo No se encontro Node.js en esta computadora.
echo Descargue la version LTS desde https://nodejs.org, instalela y vuelva a abrir este archivo.
pause
exit /b 1

:errorinstalar
popd
echo No se pudieron instalar las dependencias. Revise la conexion a internet y vuelva a intentarlo.
pause
exit /b 1
