@echo off
echo ========================================
echo   MedJournal — запуск среды разработки
echo ========================================

REM Проверяем PostgreSQL
sc query postgresql-x64-16 | findstr "RUNNING" >nul
if %errorlevel% neq 0 (
    echo [!] Запускаю PostgreSQL...
    net start postgresql-x64-16
) else (
    echo [OK] PostgreSQL уже запущен
)

REM Устанавливаем Node 20 через fnm
echo [..] Настройка Node 20...
set FNM=%LOCALAPPDATA%\Microsoft\WinGet\Packages\Schniz.fnm_Microsoft.Winget.Source_8wekyb3d8bbwe\fnm.exe
FOR /F "tokens=*" %%i IN ('"%FNM%" env --shell cmd') DO %%i
"%FNM%" use 20 >nul 2>&1

echo.
echo Открываю три терминала...
echo.

REM Запуск API
start "MedJournal API (port 3000)" cmd /k "cd /d %~dp0apps\api && pnpm dev"

REM Запуск Admin
start "MedJournal Admin (port 3001)" cmd /k "cd /d %~dp0apps\admin && pnpm dev"

REM Запуск Mobile (Expo)
start "MedJournal Mobile (Expo)" cmd /k "cd /d %~dp0apps\mobile && npx expo start"

echo.
echo ========================================
echo  Сервисы запускаются в отдельных окнах
echo ----------------------------------------
echo  API:    http://localhost:3000/api/v1
echo  Docs:   http://localhost:3000/docs
echo  Admin:  http://localhost:3001
echo  Mobile: сканируй QR в окне Expo
echo ========================================
pause
