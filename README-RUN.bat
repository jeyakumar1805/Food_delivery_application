@echo off
echo ========================================
echo Food Delivery System - Service Runner
echo ========================================
echo.
echo To run the complete system, you need to start each service in separate command windows:
echo.
echo 1. API Gateway (Port 3000):
echo    Double-click: run-api-gateway.bat
echo    Or run: cd "d:\food delivery" && run-api-gateway.bat
echo.
echo 2. Restaurant Service (Port 3001):
echo    Double-click: run-restaurant-service.bat
echo    Or run: cd "d:\food delivery" && run-restaurant-service.bat
echo.
echo 3. Frontend (Port 3000 by default):
echo    Double-click: run-frontend.bat
echo    Or run: cd "d:\food delivery" && run-frontend.bat
echo.
echo Note: Start services in this order for best results:
echo 1. Restaurant Service first
echo 2. API Gateway second  
echo 3. Frontend last
echo.
echo Press any key to exit...
pause > nul