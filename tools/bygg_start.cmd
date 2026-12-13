@echo off
rem Owlstone Blocks: iOS-bygget hemma ur byggkön, fristående (överlever att Claude-sessionen slutar).
rem   tools\bygg_start.cmd <bygg:nr> <nr> <version>     t.ex.  tools\bygg_start.cmd bygg:19 19 1.0
rem `jobb.mjs kor` väntar på en av byggköns två platser, skickar hjärtslag och tar bort raden när bygget är klart.
rem Startas dolt med:  powershell -NoProfile -Command "Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine='cmd.exe /c D:\GamesProjects\owlstone-blocks\tools\bygg_start.cmd bygg:19 19 1.0'}"
cd /d D:\GamesProjects\owlstone-blocks
echo %date% %time% bygg_start.cmd %1 %2 %3 >> bygg-%3.log
"C:\Program Files\nodejs\node.exe" D:\GamesProjects\kontrolltorn\app\jobb\jobb.mjs kor %1 --agare "Owlstone Blocks" -- wsl.exe -d Ubuntu -- env BYGG_NR=%2 bash /mnt/d/GamesProjects/owlstone-blocks/ios-linux/bygg.sh owlstone %3 >> bygg-%3.log 2>&1
echo %date% %time% bygg_start.cmd slut, kod %errorlevel% >> bygg-%3.log
