@echo off
chcp 65001 >nul
title temcch tournaments
cd /d "%~dp0"

rem Node.js may not be on PATH in older windows; add the default install folder.
where node >nul 2>nul || set "PATH=%ProgramFiles%\nodejs;%PATH%"
where node >nul 2>nul || (
  echo Node.js не найден. Установите его: winget install OpenJS.NodeJS.LTS
  pause
  exit /b 1
)

rem Port 5173 keeps the same browser storage (your local tournaments) as before.
netstat -ano | findstr /r /c:":5173 .*LISTENING" >nul && (
  echo Порт 5173 уже занят — сайт, скорее всего, уже запущен в другом окне.
  echo Закройте то окно или откройте http://localhost:5173 в браузере.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Устанавливаю зависимости, это займёт минуту...
  call npm install || (pause & exit /b 1)
)

echo Собираю сайт...
call npx vite build --logLevel warn || (
  echo Сборка не удалась — см. сообщения выше.
  pause
  exit /b 1
)

echo.
echo Сайт: http://localhost:5173  (браузер откроется сам)
echo Чтобы остановить сайт, закройте это окно.
call npx vite preview --port 5173 --strictPort --open
pause
