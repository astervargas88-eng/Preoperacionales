@echo off
REM Compras Olivos Ibague - script de arranque (Windows)
cd /d "%~dp0"

if not exist "node_modules" (
  echo Instalando dependencias (primera vez)...
  call npm install
)

echo Iniciando Compras Olivos Ibague en http://localhost:3000
call npm start
pause
