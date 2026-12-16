@echo off
rem Rebuilds assets\spine\spine_data.js from the Spine exports (see build_spine_data.ps1).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0build_spine_data.ps1"
pause
