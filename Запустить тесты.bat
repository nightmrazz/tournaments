@echo off
chcp 65001 >nul
title temcch tournaments - тесты
cd /d "%~dp0"

where node >nul 2>nul || set "PATH=%ProgramFiles%\nodejs;%PATH%"
where node >nul 2>nul || (
  echo Node.js не найден. Установите его: winget install OpenJS.NodeJS.LTS
  pause
  exit /b 1
)

if not exist node_modules (
  echo Устанавливаю зависимости, это займёт минуту...
  call npm install || (pause & exit /b 1)
)

set FAILED=0

echo.
echo === 1/3 Проверка типов (TypeScript) ===
call npx tsc --noEmit -p tsconfig.json && (echo OK) || set FAILED=1

echo.
echo === 2/3 Unit- и интеграционные тесты (Vitest, база PGlite) ===
call npx vitest run || set FAILED=1

echo.
echo === 3/3 Браузерные тесты (Playwright, Microsoft Edge) ===
call npx playwright test || set FAILED=1

echo.
if %FAILED%==0 (
  echo ==========================================
  echo   ВСЕ ТЕСТЫ ПРОШЛИ
  echo ==========================================
) else (
  echo ==========================================
  echo   ЕСТЬ ОШИБКИ - смотрите сообщения выше.
  echo   Отчёт браузерных тестов: npx playwright show-report
  echo ==========================================
)
pause
