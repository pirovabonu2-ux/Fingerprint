#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Adafruit_Fingerprint.h>
#include <ArduinoJson.h>

// -----------------------------------------
// CONFIGURATION
// -----------------------------------------
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Replace with your computer's local IP address running the Flask server
const char* serverName = "http://192.168.1.X:5000/api/attendance";
const char* deviceName = "ESP32-DOOR-01";

// -----------------------------------------
// HARDWARE INITIALIZATION
// -----------------------------------------
// I2C address 0x27, 16 columns and 2 rows
LiquidCrystal_I2C lcd(0x27, 16, 2);

// Use HardwareSerial 2 (RX2=16, TX2=17 on standard ESP32)
HardwareSerial mySerial(2);
Adafruit_Fingerprint finger = Adafruit_Fingerprint(&mySerial);

void setup() {
  Serial.begin(115200);
  
  // Initialize LCD
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("System Booting..");
  delay(1000);

  // Connect to WiFi
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Connecting WiFi");
  WiFi.begin(ssid, password);
  
  while(WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("WiFi Connected!");
  Serial.println("\nWiFi Connected");
  
  // Initialize Fingerprint Sensor
  finger.begin(57600);
  delay(5);
  
  if (finger.verifyPassword()) {
    Serial.println("Found fingerprint sensor!");
  } else {
    Serial.println("Did not find fingerprint sensor :(");
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Sensor Error!");
    while (1) { delay(1); } // Halt system
  }
  
  delay(2000);
  resetScreen();
}

void loop() {
  int fingerId = getFingerprintID();
  
  if (fingerId != -1) {
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Authenticating..");
    
    // Send standard HTTP POST request
    if(WiFi.status() == WL_CONNECTED){
      HTTPClient http;
      http.begin(serverName);
      http.addHeader("Content-Type", "application/json");
      
      // Construct JSON Payload
      String jsonPayload = "{\"fingerId\": " + String(fingerId) + ", \"deviceName\": \"" + String(deviceName) + "\"}";
      Serial.println("Sending: " + jsonPayload);
      
      int httpResponseCode = http.POST(jsonPayload);
      
      if (httpResponseCode > 0) {
        String response = http.getString();
        Serial.println("Response: " + response);
        
        StaticJsonDocument<512> doc;
        DeserializationError error = deserializeJson(doc, response);
        
        if (!error) {
          bool success = doc["success"];
          
          lcd.clear();
          if (success) {
            String fullName = doc["fullName"];
            
            // Limit to 16 chars for LCD
            if (fullName.length() > 16) {
              fullName = fullName.substring(0, 16);
            }
            
            lcd.setCursor(0, 0);
            lcd.print("Welcome");
            lcd.setCursor(0, 1);
            lcd.print(fullName);
            
            // You can add logic to open a relay/door lock here!
          } else {
            lcd.setCursor(0, 0);
            lcd.print("Access Denied");
            lcd.setCursor(0, 1);
            lcd.print("Unknown Finger");
          }
        } else {
          lcd.clear();
          lcd.setCursor(0, 0);
          lcd.print("Data Error");
        }
      } else {
        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("Server Timeout");
        Serial.print("Error code: ");
        Serial.println(httpResponseCode);
      }
      http.end();
    } else {
      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print("No WiFi");
    }
    
    // Pause before taking another reading
    delay(3000);
    resetScreen();
  }
  delay(50);
}

// Function to return fingerprint ID, or -1 if no finger/error
int getFingerprintID() {
  uint8_t p = finger.getImage();
  if (p != FINGERPRINT_OK)  return -1;

  p = finger.image2Tz();
  if (p != FINGERPRINT_OK)  return -1;

  p = finger.fingerFastSearch();
  if (p != FINGERPRINT_OK)  return -1;
  
  // Found a match
  return finger.fingerID;
}

void resetScreen() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Place Finger...");
  lcd.setCursor(0, 1);
  lcd.print("To verify access");
}
