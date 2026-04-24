@echo off
echo GitHub-ga kodlar yuklanmoqda...

git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/pirovabonu2-ux/Fingerprint.git
git push -u origin main

echo.
echo ====================================================
echo Yuklash yakunlandi! Tizim endi yopiladi.
echo ====================================================
pause
