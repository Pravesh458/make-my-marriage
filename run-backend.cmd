@echo off
setlocal DisableDelayedExpansion

if exist "%~dp0.backend-java-home" (
    set "JAVA_HOME="
    set /p "JAVA_HOME=" < "%~dp0.backend-java-home"
)

if not defined JAVA_HOME goto java_error
if not exist "%JAVA_HOME%\bin\java.exe" goto java_error
if not exist "%JAVA_HOME%\bin\javac.exe" goto java_error
"%JAVA_HOME%\bin\java.exe" -XshowSettings:properties -version 2>&1 | "%SystemRoot%\System32\findstr.exe" /R /C:"^[ ]*java[.]specification[.]version[ ]*=[ ]*21[ ]*$" >nul
if errorlevel 1 goto java_error

set "PATH=%JAVA_HOME%\bin;%PATH%"
pushd "%~dp0backend" || exit /b 1
call ".\mvnw.cmd" spring-boot:run
set "backendExitCode=%errorlevel%"
popd
exit /b %backendExitCode%

:java_error
>&2 echo A Java 21 JDK is required. Set its installation directory in .backend-java-home or JAVA_HOME.
exit /b 1
