# Biometric Attendance Monitoring System (Local)

This project implements a local biometric attendance monitoring system. It uses an ESP32 connected to a fingerprint sensor and an I2C LCD to identify users, a simple local Python Flask API to record their presence, and a responsive web dashboard designed with modern UI principles (HTML/CSS/JS) to show the attendance logs in real time.

## Architecture
- **Backend:** Python Flask + SQLite
- **Frontend:** Vanilla HTML/CSS/JS with Auto-refresh
- **Hardware:** ESP32 + Adafruit Fingerprint Sensor + I2C LCD 16x2

## Getting Started
Run `run_dashboard.bat` on your local Windows PC to start both the Python backend API and the web frontend dashboard.
