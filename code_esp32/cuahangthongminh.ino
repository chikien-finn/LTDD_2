/**
 * ==============================================================================
 * DU AN: CUA HANG THONG MINH & CONG AN NINH IOT (ESP32)
 * Phien ban: Tich hop Firebase + MQTTX (Broker HiveMQ) + Barrier Servo SG90
 * ==============================================================================
 * THU VIEN CAN CAI:
 * 1. "PubSubClient" boi Nick O'Leary
 * 2. "ESP32Servo" boi Kevin Harrington
 * 3. "ArduinoJson" (v6) boi Benoit Blanchon
 * 4. "Adafruit SSD1306" & "Adafruit GFX"
 * 5. "DHT sensor library" boi Adafruit
 * 6. "MFRC522" boi GithubCommunity
 * ==============================================================================
 */

#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <PubSubClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <ArduinoJson.h>
#include <ESP32Servo.h>
#include "DHT.h"
#include "soc/soc.h"
#include "soc/rtc_cntl_reg.h"
#include "time.h"
#include <ESPmDNS.h>
#include <Ticker.h>

// ---------------------- 1. CAU HINH WIFI & FIREBASE ----------------------
// const char* ssid     = "Omgprice";  // Ten WiFi cua ban
// const char* ssid     = "PHONG 312-314-2.4G";  // WiFi test o nha
// const char* password = "phong312314";  // Mat khau WiFi cua ban
const char* ssid     = "Omgprice";  // WiFi test o nha
const char* password = "kienpro2";  // Mat khau WiFi cua ban
// const char* ssid     = "Danh Ngoc";  // WiFi test o nha
// const char* password = "0982555644";  // Mat khau WiFi cua ban

const char* FIREBASE_HOST = "https://cuahangthongminhesp32-default-rtdb.asia-southeast1.firebasedatabase.app";

// ---------------------- 2. CAU HINH MQTT & mDNS ---------------------------
// Hostname máy tính chạy MQTT Broker / Backend (mDNS)
const char* pc_hostname = "DESKTOP-PQFP4UP"; 
const int   mqtt_port   = 1883;

// Các Topic dành cho MQTTX (Trong MQTTX bạn subscribe topic: cua_hang_IOT/#)
const char* topic_dht     = "cua_hang_IOT/sensor/dht";
const char* topic_rfid    = "cua_hang_IOT/rfid/scanned";
const char* topic_gate    = "cua_hang_IOT/gate/status";
const char* topic_command = "cua_hang_IOT/gate/command";

WiFiClient espClient;
PubSubClient mqttClient(espClient);

IPAddress mqtt_server_ip;
volatile bool isMqttServerResolved = false;
unsigned long lastMdnsRetry = 0;

// ---------------------- 3. CAU HINH PHAN CUNG ---------------------------
#define SS_PIN    5
#define RST_PIN   4
MFRC522 rfc(SS_PIN, RST_PIN);

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET    -1
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);

#define BUZZER_PIN 15
#define LED_GREEN_PIN 26
#define LED_RED_PIN 27

#define DHTPIN 13
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

// Servo SG90 (Barrier Gate)
#define SERVO_PIN 25
#define SERVO_OPEN_ANGLE  100
#define SERVO_CLOSE_ANGLE   0
Servo gateServo;

// ---------------------- BIEN HE THONG ----------------------
int currentServoPos = SERVO_OPEN_ANGLE;
bool isGateOpen = true;       // Che do thuong mo: mac dinh MO (100 do)
bool isGateLocked = false;    // Khoa an ninh: true = Phat hien chua thanh toan (cho lenh OPEN tu App moi mo lai)
unsigned long lastHeartbeat = 0;
unsigned long lastDhtTime = 0;
float lastDhtTemp = NAN;
float lastDhtHum = NAN;
unsigned long lastWifiRetry = 0;
unsigned long lastMqttRetry = 0;
const unsigned long DHT_INTERVAL = 4000;
String lastScannedUid = "";
unsigned long lastScanTime = 0;

// Non-blocking timers (tranh delay lam nghen MQTT/RFID)
unsigned long oledResetAt = 0;
unsigned long servoDetachAt = 0;
unsigned long greenLedOffAt = 0;
unsigned long redLedOffAt = 0;
Ticker buzzerOffTicker;
volatile bool isBuzzerAlerting = false;
bool isOledReady = false;
byte activeOledAddr = 0x3C;
String lastOledSignature = "";

// Giu ket noi TLS Keep-Alive voi Firebase de tra cuu nhanh
WiFiClientSecure fbClient;
HTTPClient fbHttps;

// Cache danh sach san pham trong RAM de quet RFID lien tuc < 1ms (Core 0 lo sync nen)
SemaphoreHandle_t dataMutex = nullptr;
String cachedProductsJson = "";
unsigned long lastProductsSyncTime = 0;
const unsigned long PRODUCTS_SYNC_INTERVAL = 60000;
volatile bool needProductsSync = false;
volatile bool needBrokerResolve = false;
volatile bool hasPendingDht = false;
float pendingDhtTemp = NAN;
float pendingDhtHum = NAN;

// Hang doi log quet the (day len Firebase o Core 0 de Core 1 khong bao gio bi tre)
struct PendingLog {
  String productName;
  String uid;
  String status;
  String message;
};
const int MAX_PENDING_LOGS = 6;
PendingLog pendingLogs[MAX_PENDING_LOGS];
int pendingLogHead = 0;
int pendingLogTail = 0;
int pendingLogCount = 0;

void enqueueLog(String productName, String uid, String status, String message) {
  if (dataMutex && xSemaphoreTake(dataMutex, pdMS_TO_TICKS(20)) == pdTRUE) {
    if (pendingLogCount >= MAX_PENDING_LOGS) {
      pendingLogHead = (pendingLogHead + 1) % MAX_PENDING_LOGS;
      pendingLogCount--;
    }
    pendingLogs[pendingLogTail] = { productName, uid, status, message };
    pendingLogTail = (pendingLogTail + 1) % MAX_PENDING_LOGS;
    pendingLogCount++;
    xSemaphoreGive(dataMutex);
  }
}

void stopBuzzerCallback() {
  digitalWrite(BUZZER_PIN, LOW);
  isBuzzerAlerting = false;
}

void startBuzzerAlertNonBlocking() {
  isBuzzerAlerting = true;
  greenLedOffAt = 0;
  digitalWrite(LED_GREEN_PIN, LOW); // Tat ngay den xanh neu dang bao dong
  digitalWrite(LED_RED_PIN, HIGH);  // Bat den do bao dong mat do trong 3 giay
  redLedOffAt = millis() + 3000;
  digitalWrite(BUZZER_PIN, HIGH);
  buzzerOffTicker.detach();
  buzzerOffTicker.once_ms(2000, stopBuzzerCallback); // Ngat coi dung 2 giay bang Timer he thong
}

// Khai báo hàm
String getFormattedTime();
void renderOledScreen(String top, String mid, String bot, String signature);
void showOledBoot();
void showOledDefault();
void showOledAlarm();
void showOledClosed();
void showOledPaidSuccess(String prodName, String priceStr);
void soundBuzzerPass();
void soundBuzzerAlert();
void soundBuzzerUnknown();
void handleCardScanned(String uid);
bool refreshProductsCache();
void sendDhtToFirebase(float temp, float hum);
void sendDhtToMqtt(float temp, float hum);
void sendRfidToMqtt(String uid, String prodName, String status, String note);
void sendLogToFirebase(String productName, String uid, String status, String message);
void connectToWiFi();
bool resolveMqttServer(bool allowFirebaseHttp = true);
void connectMQTT();
void firebaseWorkerTask(void* pvParameters);
void mqttCallback(char* topic, byte* payload, unsigned int length);
void openBarrierGate();
void closeBarrierGate();

// ==============================================================================
// SETUP: KHOI TAO HE THONG
// ==============================================================================
void setup() {
  WRITE_PERI_REG(RTC_CNTL_BROWN_OUT_REG, 0);

  Serial.begin(115200);
  delay(1000);

  Serial.println("");
  Serial.println("==================================================");
  Serial.println("  HE THONG CUA HANG THONG MINH IOT - ESP32        ");
  Serial.println("  Ket noi MQTTX + Firebase + Barrier Gate         ");
  Serial.println("==================================================");

  dataMutex = xSemaphoreCreateMutex();

  // Cấu hình TLS Keep-Alive cho Firebase (chi chay tren Core 0 sau setup)
  fbClient.setInsecure();
  fbClient.setTimeout(1500);
  fbHttps.setReuse(true);
  fbHttps.setTimeout(1500);

  // 1. Buzzer, LED Xanh & LED Do (chop sang 300ms luc khoi dong de test phan cung LED)
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  pinMode(LED_GREEN_PIN, OUTPUT);
  pinMode(LED_RED_PIN, OUTPUT);
  digitalWrite(LED_GREEN_PIN, HIGH);
  digitalWrite(LED_RED_PIN, HIGH);
  delay(300);
  digitalWrite(LED_GREEN_PIN, LOW);
  digitalWrite(LED_RED_PIN, LOW);
  Serial.println("[TEST 1/6] Buzzer (GPIO 15), LED Xanh (GPIO 26), LED Do (GPIO 27): OK");

  // 2. Servo SG90 (Chay TRUOC OLED de tranh xung dong servo lam tut ap/tat IC man hinh OLED)
  ESP32PWM::allocateTimer(1);
  ESP32PWM::allocateTimer(2);
  ESP32PWM::allocateTimer(3);
  gateServo.setPeriodHertz(50);
  gateServo.attach(SERVO_PIN, 500, 2400);
  gateServo.write(SERVO_OPEN_ANGLE);
  currentServoPos = SERVO_OPEN_ANGLE;
  isGateOpen = true;
  delay(250);
  gateServo.detach(); // Ngat xung giu ngay de chong sut nguon gay Brownout!
  Serial.println("[TEST 2/6] Servo Barrier: SAN SANG - THUONG MO 100 DO (GPIO 25)");

  // 3. OLED (Khoi tao SAU servo de nguon on dinh, Fast I2C 400kHz, timeout 50ms chong treo)
  Wire.begin(21, 22);
  Wire.setClock(400000);
  Wire.setTimeOut(50);
  delay(80);
  byte oledAddr = 0;
  for (byte addr : { (byte)0x3C, (byte)0x3D }) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {
      oledAddr = addr;
      break;
    }
  }
  if (oledAddr != 0 && display.begin(SSD1306_SWITCHCAPVCC, oledAddr)) {
    isOledReady = true;
    activeOledAddr = oledAddr;
    display.clearDisplay();
    display.setTextColor(WHITE);
    showOledBoot();
    Serial.printf("[TEST 3/6] OLED: OK (0x%02X)\n", oledAddr);
  } else {
    isOledReady = false;
    Serial.println("[TEST 3/6] OLED: KHONG KET NOI (0x3C/0x3D) -> Kiem tra day SDA(21), SCL(22), VCC, GND!");
  }

  // 4. RFID
  SPI.begin(18, 19, 23, 5);
  rfc.PCD_Init();
  rfc.PCD_AntennaOn();
  rfc.PCD_SetAntennaGain(rfc.RxGain_max);
  byte v = rfc.PCD_ReadRegister(rfc.VersionReg);
  byte tx = rfc.PCD_ReadRegister(rfc.TxControlReg);
  if (v == 0x00 || v == 0xFF) {
    Serial.println("[TEST 4/6] RFID RC522: LOI! KHONG TIM THAY CHIP (0x00 / 0xFF)!");
    Serial.println("         -> Kiem tra: Day MISO (19), MOSI (23), SCK (18), SDA (5), RST (4) hoac nguon 3.3V!");
  } else {
    Serial.printf("[TEST 4/6] RFID RC522: OK! Chip Version: 0x%02X | TxControl: 0x%02X (San sang doc the)\n", v, tx);
  }

  // 5. DHT
  dht.begin();
  Serial.println("[TEST 5/6] DHT22: OK (GPIO 13)");

  // 6. Cấu hình MQTT cho MQTTX (server IP se duoc mDNS/Firebase gan sau khi ket noi WiFi)
  mqttClient.setCallback(mqttCallback);
  mqttClient.setBufferSize(512);
  mqttClient.setKeepAlive(60);

  // 7. Kết nối WiFi, tim IP Broker va tai cache ban dau
  connectToWiFi();

  delay(500);
  showOledDefault();

  // Chay toan bo Firebase HTTPS (sync cache, log, environment) o Core 0 de Core 1 khong bao gio bi dung
  xTaskCreatePinnedToCore(firebaseWorkerTask, "FirebaseTask", 8192, NULL, 1, NULL, 0);
  Serial.println("\n>>> HE THONG SAN SANG! DANG CHO QUET THE / LENH TU MQTTX <<<\n");
}

// ==============================================================================
// DIEU KHIEN SERVO SG90
// ==============================================================================
void openBarrierGate() {
  Serial.printf("[SERVO] Mo cong barrier (%d do)\n", SERVO_OPEN_ANGLE);
  if (!gateServo.attached()) {
    gateServo.attach(SERVO_PIN, 500, 2400);
  }
  gateServo.write(SERVO_OPEN_ANGLE);
  currentServoPos = SERVO_OPEN_ANGLE;
  isGateOpen = true;
  servoDetachAt = millis() + 350; // Tu ngat xung sau 350ms (khong block loop)
  if (mqttClient.connected()) {
    mqttClient.publish(topic_gate, "OPENED");
  }
}

void closeBarrierGate() {
  Serial.printf("[SERVO] Dong cong barrier (%d do)\n", SERVO_CLOSE_ANGLE);
  if (!gateServo.attached()) {
    gateServo.attach(SERVO_PIN, 500, 2400);
  }
  gateServo.write(SERVO_CLOSE_ANGLE);
  currentServoPos = SERVO_CLOSE_ANGLE;
  isGateOpen = false;
  servoDetachAt = millis() + 350; // Tu ngat xung sau 350ms (khong block loop)
  if (mqttClient.connected()) {
    mqttClient.publish(topic_gate, "CLOSED");
  }
}

// ==============================================================================
// XỬ LÝ NHẬN LỆNH TỪ MQTTX / APP (Topic: cua_hang_IOT/gate/command)
// ==============================================================================
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String message = "";
  for (unsigned int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  message.trim();

  Serial.printf("\n[MQTTX NHAN TIN NHAN] Topic: %s | Payload: %s\n", topic, message.c_str());

  if (String(topic) == topic_command) {
    if (message.equalsIgnoreCase("OPEN")) {
      Serial.println("[MQTT / APP] -> Lenh tu App: MO CONG BARRIER (Mo mai, tat bao dong)");
      oledResetAt = 0;
      isGateLocked = false;
      buzzerOffTicker.detach();
      digitalWrite(BUZZER_PIN, LOW);
      redLedOffAt = 0;
      digitalWrite(LED_RED_PIN, LOW);
      isBuzzerAlerting = false;
      openBarrierGate();
      showOledDefault();
      soundBuzzerPass();
    } else if (message.equalsIgnoreCase("CLOSE")) {
      Serial.println("[MQTT / APP] -> Lenh tu App: DONG CONG BARRIER");
      oledResetAt = 0;
      closeBarrierGate();
      showOledDefault();
    } else if (message.equalsIgnoreCase("ALERT")) {
      static unsigned long lastAlertCmd = 0;
      if (millis() - lastAlertCmd < 800) return; // Chong bam nhanh don lenh
      lastAlertCmd = millis();
      Serial.println("[MQTT / APP] -> Test vi pham tu App: DONG CONG & HU COI!");
      oledResetAt = 0;
      isGateLocked = true;
      closeBarrierGate();
      showOledAlarm();
      startBuzzerAlertNonBlocking();
    } else if (message.equalsIgnoreCase("SYNC")) {
      Serial.println("[MQTT / APP] -> Nhan lenh SYNC: Dong bo lai danh sach san pham!");
      needProductsSync = true;
    } else if (message.startsWith("PAID|")) {
      int secondSep = message.indexOf('|', 5);
      String prodName = (secondSep > 5) ? message.substring(5, secondSep) : message.substring(5);
      String priceStr = (secondSep > 5) ? message.substring(secondSep + 1) : "";
      prodName.trim();
      priceStr.trim();
      Serial.printf("[MQTT / APP] -> Thanh toan thanh cong: %s - %s\n", prodName.c_str(), priceStr.c_str());

      // Neu truoc do dang khoa bao dong thi mo khoa, tat coi/den do va mo lai cong
      if (isGateLocked || isBuzzerAlerting || !isGateOpen) {
        isGateLocked = false;
        buzzerOffTicker.detach();
        digitalWrite(BUZZER_PIN, LOW);
        isBuzzerAlerting = false;
        redLedOffAt = 0;
        digitalWrite(LED_RED_PIN, LOW);
        openBarrierGate();
      }

      digitalWrite(LED_GREEN_PIN, HIGH);
      greenLedOffAt = millis() + 4000;
      showOledPaidSuccess(prodName, priceStr);
      oledResetAt = millis() + 4000;
    }
  }
}

// ==============================================================================
// DÒ TÌM IP MÁY TÍNH CHẠY BROKER QUA mDNS + FALLBACK FIREBASE /serverConfig.json
// ==============================================================================
bool resolveMqttServer(bool allowFirebaseHttp) {
  Serial.printf("[mDNS] Dang do tim IP may tinh '%s' trong mang LAN...\n", pc_hostname);
  
  IPAddress resolvedIP = MDNS.queryHost(pc_hostname, 600);
  if (resolvedIP != IPAddress(0, 0, 0, 0) && resolvedIP.toString() != "0.0.0.0") {
    mqtt_server_ip = resolvedIP;
    isMqttServerResolved = true;
    mqttClient.setServer(mqtt_server_ip, mqtt_port);
    Serial.printf(" >>> [mDNS] DA TIM THAY MAY TINH! IP: %s\n", mqtt_server_ip.toString().c_str());
    return true;
  }

  if (!allowFirebaseHttp) {
    needBrokerResolve = true;
    return false;
  }

  // Fallback: Lay IP Broker tu Firebase /serverConfig.json (giong Mobile App) khi router/Windows chan mDNS
  Serial.println(" >>> [mDNS] Khong thay qua mDNS, dang lay IP Broker tu Firebase...");
  fbHttps.begin(fbClient, String(FIREBASE_HOST) + "/serverConfig.json");
  int httpCode = fbHttps.GET();
  if (httpCode == HTTP_CODE_OK) {
    String payload = fbHttps.getString();
    fbHttps.end();
    StaticJsonDocument<256> doc;
    if (!deserializeJson(doc, payload)) {
      String hostStr = doc["brokerHost"].as<String>();
      hostStr.trim();
      if (hostStr.length() > 0 && resolvedIP.fromString(hostStr)) {
        mqtt_server_ip = resolvedIP;
        isMqttServerResolved = true;
        mqttClient.setServer(mqtt_server_ip, mqtt_port);
        Serial.printf(" >>> [FIREBASE] DA LAY DUOC IP BROKER: %s\n", mqtt_server_ip.toString().c_str());
        return true;
      }
    }
  } else {
    fbHttps.end();
  }
  
  Serial.println(" >>> [MQTT] Chua tim thay IP may tinh (mDNS & Firebase), se thu lai...");
  return false;
}

// ==============================================================================
// KẾT NỐI MQTT BROKER (Non-blocking: khong bao gio gay dung he thong)
// ==============================================================================
void connectMQTT() {
  if (WiFi.status() != WL_CONNECTED) return;

  // Neu chua phan giai duoc IP may tinh, thu mDNS nhanh hoac nho Core 0 lay tu Firebase
  if (!isMqttServerResolved) {
    if (millis() - lastMdnsRetry > 5000) {
      lastMdnsRetry = millis();
      resolveMqttServer(false);
    }
    if (!isMqttServerResolved) return;
  }

  if (mqttClient.connected()) return;

  if (millis() - lastMqttRetry > 5000) {
    lastMqttRetry = millis();
    String clientId = "ESP32-SmartStore-" + String(random(0xffff), HEX);
    Serial.printf("[MQTT] Dang ket noi Broker %s:%d (Client: %s)...\n", 
                  mqtt_server_ip.toString().c_str(), mqtt_port, clientId.c_str());

    if (mqttClient.connect(clientId.c_str(), "esp32", "esp32pass")) {
      Serial.println(" >>> KET NOI MQTTX BROKER: THANH CONG!");
      mqttClient.subscribe(topic_command); // Lắng nghe lệnh từ MQTTX
      mqttClient.publish(topic_gate, "ESP32_ONLINE");
    } else {
      Serial.printf(" >>> Ket noi MQTT that bai (rc=%d), se thu lai sau.\n", mqttClient.state());
    }
  }
}

// ==============================================================================
// KET NOI WIFI
// ==============================================================================
void connectToWiFi() {
  Serial.printf("[WIFI] Dang ket noi: %s\n", ssid);
  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false); // Tat che do ngu WiFi Modem Sleep de MQTT/App phan hoi tuc thi (< 5ms)
  WiFi.begin(ssid, password);

  int retry = 0;
  while (WiFi.status() != WL_CONNECTED && retry < 30) {
    delay(500);
    Serial.print(".");
    retry++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n >>> WIFI: DA KET NOI THANH CONG!");
    Serial.printf(" >>> IP ESP32: %s\n", WiFi.localIP().toString().c_str());

    // 1. Khoi dong mDNS responder cho ESP32
    if (MDNS.begin("esp32-cuahang")) {
      Serial.println(" >>> [mDNS] Responder san sang: esp32-cuahang.local");
    } else {
      Serial.println(" >>> [mDNS] LOI khoi dong MDNS responder!");
    }

    // 2. Dong bo gio NTP Viet Nam (GMT+7)
    configTime(7 * 3600, 0, "pool.ntp.org", "time.google.com");

    // 3. Do tim IP may tinh (chi thu 1 lan nhanh qua mDNS/Firebase luc khoi dong)
    if (!resolveMqttServer(true)) {
      Serial.println("[mDNS] Canh bao: Chua tim thay IP may tinh, he thong se tu retry trong nen.");
    }

    if (isMqttServerResolved) {
      connectMQTT();
    }

    soundBuzzerPass();
    refreshProductsCache();
  } else {
    Serial.println("\n >>> WIFI: CHUA KET NOI DUOC! Kiem tra lai ten/mat khau.");
  }
}

// Lay thoi gian thuc he thong (Gio:Phut:Giay Ngay/Thang/Nam)
String getFormattedTime() {
  struct tm timeinfo;
  if (!getLocalTime(&timeinfo, 0)) {
    return String(millis() / 1000) + "s";
  }
  char buffer[30];
  strftime(buffer, sizeof(buffer), "%H:%M:%S %d/%m/%Y", &timeinfo);
  return String(buffer);
}

// ==============================================================================
// LOOP: VONG LAP CHINH
// ==============================================================================
void loop() {
  // 0. Xu ly cac tac vu hen gio Non-Blocking (Servo detach, tu dong 3s, OLED, coi hu)
  if (servoDetachAt != 0 && millis() >= servoDetachAt) {
    servoDetachAt = 0;
    if (gateServo.attached()) {
      gateServo.detach();
    }
  }
  if (oledResetAt != 0 && millis() >= oledResetAt) {
    oledResetAt = 0;
    showOledDefault();
  }
  if (greenLedOffAt != 0 && millis() >= greenLedOffAt) {
    greenLedOffAt = 0;
    digitalWrite(LED_GREEN_PIN, LOW);
  }
  if (redLedOffAt != 0 && millis() >= redLedOffAt) {
    redLedOffAt = 0;
    digitalWrite(LED_RED_PIN, LOW);
  }

  // Tu dong noi lai WiFi neu mat ket noi
  if (WiFi.status() != WL_CONNECTED) {
    isMqttServerResolved = false; // Reset de resolve lai IP may tinh khi co mang moi
    if (millis() - lastWifiRetry > 10000) {
      lastWifiRetry = millis();
      WiFi.disconnect();
      WiFi.begin(ssid, password);
    }
  } else {
    // Duy trì MQTT
    if (!mqttClient.connected()) {
      connectMQTT();
    } else {
      mqttClient.loop();
    }
  }

  // Heartbeat Serial
  if (millis() - lastHeartbeat > 5000) {
    lastHeartbeat = millis();
    Serial.printf("[HEARTBEAT] WiFi: %s | MQTT: %s | Cho quet the...\n",
      (WiFi.status() == WL_CONNECTED ? "ONLINE" : "OFFLINE"),
      (mqttClient.connected() ? "CONNECTED" : "DISCONNECTED")
    );
  }

  // Doc cam bien DHT22 dinh ky (2s mot lan theo dung datasheet)
  if (millis() - lastDhtTime > DHT_INTERVAL) {
    lastDhtTime = millis();
    float t = dht.readTemperature();
    float h = dht.readHumidity();

    if (!isnan(t) && !isnan(h)) {
      lastDhtTemp = t;
      lastDhtHum = h;
      Serial.printf("[DHT] Temp: %.1f C | Hum: %.1f %%\n", t, h);
      if (oledResetAt == 0 && !isGateLocked && !isBuzzerAlerting && isGateOpen) {
        showOledDefault(); // Chi ve lai khi nhiet do/do am thay doi (chong nhap nhay)
      }
      if (WiFi.status() == WL_CONNECTED) {
        mqttClient.loop();
        // 1. Ban ngay len MQTT (sieu nhanh, 1ms, App nhan realtime)
        sendDhtToMqtt(t, h);

        // 2. Day sang Core 0 de cap nhat len Firebase (khong bao gio chan loop() o Core 1)
        static float lastFirebaseTemp = -999.0;
        static float lastFirebaseHum = -999.0;
        static unsigned long lastFirebaseDhtTime = 0;
        if (abs(t - lastFirebaseTemp) >= 0.5 || abs(h - lastFirebaseHum) >= 1.0 || millis() - lastFirebaseDhtTime > 30000) {
          lastFirebaseTemp = t;
          lastFirebaseHum = h;
          lastFirebaseDhtTime = millis();
          if (dataMutex && xSemaphoreTake(dataMutex, pdMS_TO_TICKS(10)) == pdTRUE) {
            pendingDhtTemp = t;
            pendingDhtHum = h;
            hasPendingDht = true;
            xSemaphoreGive(dataMutex);
          }
        }
      }
    }
  }

  // Core 1 khong bao gio goi HTTPS Firebase nua (da co Core 0 Task xu ly ngam)

  // Tu kiem tra & hoi phuc module RFID RC522 moi 10s neu bi sut ap/tat ang-ten SPI
  static unsigned long lastRfidHealthCheck = 0;
  if (millis() - lastRfidHealthCheck > 10000) {
    lastRfidHealthCheck = millis();
    byte tx = rfc.PCD_ReadRegister(rfc.TxControlReg);
    byte v = rfc.PCD_ReadRegister(rfc.VersionReg);
    if (v == 0x00 || v == 0xFF || (tx & 0x03) != 0x03) {
      Serial.printf("[RFID] Phat hien RC522 mat trang thai (Ver=0x%02X, Tx=0x%02X) -> Khoi dong lai...\n", v, tx);
      rfc.PCD_Init();
      rfc.PCD_AntennaOn();
      rfc.PCD_SetAntennaGain(rfc.RxGain_max);
    }
  }

  // Kiem tra the RFID
  if (!rfc.PICC_IsNewCardPresent()) return;
  if (!rfc.PICC_ReadCardSerial()) return;

  String uidStr = "";
  for (byte i = 0; i < rfc.uid.size; i++) {
    if (rfc.uid.uidByte[i] < 0x10) uidStr += "0";
    uidStr += String(rfc.uid.uidByte[i], HEX);
  }
  uidStr.toUpperCase();

  // Chong trung lap cung 1 the (500ms -> cho phep quet nhanh lien tuc, trom ra lien tuc se hu coi lien tuc)
  if (uidStr == lastScannedUid && (millis() - lastScanTime < 500)) {
    rfc.PICC_HaltA();
    rfc.PCD_StopCrypto1();
    return;
  }

  Serial.println("\n--------------------------------------------------");
  Serial.print("[RFID] Phat hien the UID: ");
  Serial.println(uidStr);

  handleCardScanned(uidStr);

  lastScannedUid = uidStr;
  lastScanTime = millis();

  rfc.PICC_HaltA();
  rfc.PCD_StopCrypto1();
}

bool refreshProductsCache() {
  if (WiFi.status() != WL_CONNECTED) return false;
  lastProductsSyncTime = millis();
  fbHttps.begin(fbClient, String(FIREBASE_HOST) + "/products.json");
  int httpCode = fbHttps.GET();
  if (httpCode == HTTP_CODE_OK) {
    String payload = fbHttps.getString();
    fbHttps.end();
    if (dataMutex && xSemaphoreTake(dataMutex, pdMS_TO_TICKS(50)) == pdTRUE) {
      cachedProductsJson = payload;
      xSemaphoreGive(dataMutex);
    } else {
      cachedProductsJson = payload;
    }
    Serial.printf("[CACHE] Dong bo %d bytes san pham tu Firebase\n", payload.length());
    return true;
  }
  Serial.printf("[CACHE] Loi tai san pham Firebase (HTTP %d)\n", httpCode);
  fbHttps.end();
  return false;
}

// ==============================================================================
// BACKGROUND TASK (CORE 0): TOAN BO HTTPS FIREBASE CHAY NGAM KHONG CHAN LOOP()
// ==============================================================================
void firebaseWorkerTask(void* pvParameters) {
  for (;;) {
    if (WiFi.status() != WL_CONNECTED) {
      vTaskDelay(pdMS_TO_TICKS(300));
      continue;
    }

    if (needBrokerResolve) {
      needBrokerResolve = false;
      fbHttps.begin(fbClient, String(FIREBASE_HOST) + "/serverConfig.json");
      int httpCode = fbHttps.GET();
      if (httpCode == HTTP_CODE_OK) {
        String payload = fbHttps.getString();
        fbHttps.end();
        StaticJsonDocument<256> doc;
        IPAddress resolvedIP;
        if (!deserializeJson(doc, payload)) {
          String hostStr = doc["brokerHost"].as<String>();
          hostStr.trim();
          if (hostStr.length() > 0 && resolvedIP.fromString(hostStr)) {
            mqtt_server_ip = resolvedIP;
            mqttClient.setServer(mqtt_server_ip, mqtt_port);
            isMqttServerResolved = true;
            Serial.printf(" >>> [CORE0 FIREBASE] IP BROKER: %s\n", mqtt_server_ip.toString().c_str());
          }
        }
      } else {
        fbHttps.end();
      }
    } else if (needProductsSync || (millis() - lastProductsSyncTime > PRODUCTS_SYNC_INTERVAL)) {
      needProductsSync = false;
      refreshProductsCache();
    } else if (pendingLogCount > 0) {
      PendingLog logItem;
      bool hasItem = false;
      if (dataMutex && xSemaphoreTake(dataMutex, pdMS_TO_TICKS(20)) == pdTRUE) {
        if (pendingLogCount > 0) {
          logItem = pendingLogs[pendingLogHead];
          pendingLogHead = (pendingLogHead + 1) % MAX_PENDING_LOGS;
          pendingLogCount--;
          hasItem = true;
        }
        xSemaphoreGive(dataMutex);
      }
      if (hasItem) {
        sendLogToFirebase(logItem.productName, logItem.uid, logItem.status, logItem.message);
      }
    } else if (hasPendingDht) {
      float t = 0, h = 0;
      if (dataMutex && xSemaphoreTake(dataMutex, pdMS_TO_TICKS(20)) == pdTRUE) {
        t = pendingDhtTemp;
        h = pendingDhtHum;
        hasPendingDht = false;
        xSemaphoreGive(dataMutex);
      }
      sendDhtToFirebase(t, h);
    }

    vTaskDelay(pdMS_TO_TICKS(50));
  }
}

// ==============================================================================
// XU LY QUET THE
// ==============================================================================
void handleCardScanned(String uid) {
  String localCache = "";
  if (dataMutex && xSemaphoreTake(dataMutex, pdMS_TO_TICKS(30)) == pdTRUE) {
    localCache = cachedProductsJson;
    xSemaphoreGive(dataMutex);
  } else {
    localCache = cachedProductsJson;
  }

  // Neu chua co cache trong RAM, kich hoat Core 0 tai ngay va bo qua lan nay de khong treo loop
  if (localCache.length() == 0) {
    Serial.println(" -> [CACHE] Chua co du lieu san pham trong RAM, dang tai ngam...");
    needProductsSync = true;
    return;
  }

  DynamicJsonDocument doc(8192);
  DeserializationError jsonErr = deserializeJson(doc, localCache);
  if (jsonErr) {
    Serial.println(" -> Loi parse JSON cache: " + String(jsonErr.c_str()));
    return;
  }

  bool found = false;
  JsonObject obj = doc.as<JsonObject>();

  for (JsonPair p : obj) {
    JsonObject prod = p.value().as<JsonObject>();
    String prodUid = prod["tagUid"].as<String>();
    prodUid.replace(" ", "");

    if (prodUid.equalsIgnoreCase(uid)) {
      found = true;
      String prodName = prod["name"].as<String>();
      bool isPaid = prod["isPaid"].as<bool>();

      Serial.println(" -> Tim thay: " + prodName + " | Thanh toan: " + (isPaid ? "DA THANH TOAN" : "CHUA THANH TOAN"));

      if (isPaid) {
        // Che do thuong mo: Da thanh toan -> giu im lang, giu nguyen man hinh OLED & trang thai cong
        Serial.println(" -> [DA THANH TOAN] Giu im lang, giu nguyen trang thai cong & OLED.");
      } else {
        // CHUA THANH TOAN -> BAT COI + DEN DO + DONG CONG NGAY LAP TUC (0ms), ROI MOI GUI MQTT & OLED!
        Serial.println(" -> CANH BAO: CHUA THANH TOAN! DONG SAP CONG & HU COI!");
        oledResetAt = 0; // Giu cung man hinh bao dong cho toi khi nhan lenh OPEN
        isGateLocked = true;
        startBuzzerAlertNonBlocking();
        closeBarrierGate();
        sendRfidToMqtt(uid, prodName, "ALERT", "CANH BAO: CHUA THANH TOAN! KHOA CONG");

        showOledAlarm();
        enqueueLog(prodName, uid, "ALERT", "CANH BAO: CHUA THANH TOAN! DA KHOA CONG");
      }
      break;
    }
  }

  if (!found) {
    Serial.println(" -> THE CHUA DANG KY / CHUA DUOC XU LY! Gui UID len App.");
    sendRfidToMqtt(uid, "The chua dang ky", "UNKNOWN", "THE CHUA DUOC XU LY - CHUA DANG KY");

    // Khong keu neu dang bao dong de tranh tat coi hu, khong ghi de man hinh bao dong
    if (!isBuzzerAlerting && !isGateLocked) {
      soundBuzzerUnknown();
    }
  }
}

// ==============================================================================
// GỬI DỮ LIỆU LÊN MQTTX
// ==============================================================================
void sendDhtToMqtt(float temp, float hum) {
  if (!mqttClient.connected()) return;

  StaticJsonDocument<128> doc;
  doc["temperature"] = temp;
  doc["humidity"] = hum;

  char buffer[128];
  serializeJson(doc, buffer);
  mqttClient.publish(topic_dht, buffer);
  Serial.println("[MQTTX] -> Da ban DHT vao " + String(topic_dht));
}

void sendRfidToMqtt(String uid, String prodName, String status, String note) {
  if (!mqttClient.connected()) return;

  StaticJsonDocument<256> doc;
  doc["uid"] = uid;
  doc["product"] = prodName;
  doc["status"] = status;
  doc["note"] = note;
  doc["time"] = getFormattedTime();

  char buffer[256];
  serializeJson(doc, buffer);
  mqttClient.publish(topic_rfid, buffer);
  Serial.println("[MQTTX] -> Da ban RFID vao " + String(topic_rfid));
}

// ==============================================================================
// GỬI DỮ LIỆU LÊN FIREBASE
// ==============================================================================
void sendLogToFirebase(String productName, String uid, String status, String message) {
  fbHttps.begin(fbClient, String(FIREBASE_HOST) + "/logs.json");
  fbHttps.addHeader("Content-Type", "application/json");

  StaticJsonDocument<256> doc;
  doc["productName"] = productName;
  doc["tagUid"] = uid;
  doc["status"] = status;
  doc["message"] = message;
  doc["time"] = getFormattedTime();

  String requestBody;
  serializeJson(doc, requestBody);
  fbHttps.POST(requestBody);
  fbHttps.end();
}

void sendDhtToFirebase(float temp, float hum) {
  fbHttps.begin(fbClient, String(FIREBASE_HOST) + "/environment.json");
  fbHttps.addHeader("Content-Type", "application/json");

  StaticJsonDocument<128> doc;
  doc["temperature"] = temp;
  doc["humidity"] = hum;
  doc["lastUpdated"] = "Vua cap nhat";

  String requestBody;
  serializeJson(doc, requestBody);
  fbHttps.PUT(requestBody);
  fbHttps.end();
}

// ==============================================================================
// OLED (HUONG VE KHACH HANG - CHONG NHAP NHAY)
// ==============================================================================
void renderOledScreen(String top, String mid, String bot, String signature) {
  if (!isOledReady) return;
  if (signature == lastOledSignature) return;
  Wire.beginTransmission(activeOledAddr);
  if (Wire.endTransmission() != 0) {
    return;
  }
  lastOledSignature = signature;

  display.clearDisplay();
  display.setTextColor(WHITE);
  display.setTextWrap(true);

  display.setTextSize(1);
  display.setCursor(0, 0);
  display.println(top);

  display.setTextSize(2);
  display.setCursor(0, 16);
  display.println(mid);

  display.setTextSize(1);
  display.setCursor(0, 52);
  display.println(bot);

  display.ssd1306_command(SSD1306_DISPLAYON);
  display.display();
}

void showOledBoot() {
  renderOledScreen("SMART STORE", "DANG KHOI", "DONG...", "BOOT");
}

void showOledAlarm() {
  renderOledScreen("!!! CANH BAO !!!", "CHUA TRA TIEN", "Vui long gap NV", "ALARM");
}

void showOledClosed() {
  renderOledScreen("SMART STORE", "CUA DANG DONG", "Vui long cho...", "CLOSED");
}

void showOledDefault() {
  if (isGateLocked || isBuzzerAlerting) {
    showOledAlarm();
    return;
  }
  if (!isGateOpen) {
    showOledClosed();
    return;
  }

  String dhtLine = "--.-C | --%";
  if (!isnan(lastDhtTemp) && !isnan(lastDhtHum)) {
    char buf[24];
    snprintf(buf, sizeof(buf), "%.1fC | %.0f%%", lastDhtTemp, lastDhtHum);
    dhtLine = String(buf);
  }
  renderOledScreen("SMART STORE", "XIN CHAO!", dhtLine, "OPEN|" + dhtLine);
}

void showOledPaidSuccess(String prodName, String priceStr) {
  String summary = prodName;
  if (priceStr.length() > 0) {
    summary += " - " + priceStr;
  }
  if (summary.length() > 21) {
    summary = summary.substring(0, 21);
  }
  renderOledScreen("DA THANH TOAN", "CAM ON QUY KHACH!", summary, "PAID|" + summary);
}

// ==============================================================================
// COI BUZZER
// ==============================================================================
void soundBuzzerPass() {
  buzzerOffTicker.detach();
  isBuzzerAlerting = false;
  digitalWrite(BUZZER_PIN, HIGH);
  delay(120);
  digitalWrite(BUZZER_PIN, LOW);
}

void soundBuzzerAlert() {
  startBuzzerAlertNonBlocking();
}

void soundBuzzerUnknown() {
  if (isBuzzerAlerting) return;
  buzzerOffTicker.detach();
  digitalWrite(BUZZER_PIN, HIGH);
  delay(80);
  digitalWrite(BUZZER_PIN, LOW);
  delay(80);
  digitalWrite(BUZZER_PIN, HIGH);
  delay(80);
  digitalWrite(BUZZER_PIN, LOW);
}