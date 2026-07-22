#!/bin/bash
# Compras Olivos Ibagué - script de arranque (Linux/Mac)
cd "$(dirname "$0")"

if [ ! -d "node_modules" ]; then
  echo "Instalando dependencias (primera vez)..."
  npm install
fi

echo "Iniciando Compras Olivos Ibagué en http://localhost:3000"
npm start
