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
#include <IRrecv.h>
#include <IRutils.h>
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
bool isMqttServerResolved = false;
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

#define DHTPIN 13
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

// Servo SG90 (Barrier Gate)
#define SERVO_PIN 25
#define SERVO_OPEN_ANGLE  100
#define SERVO_CLOSE_ANGLE   0
Servo gateServo;

// Cảm biến thu hồng ngoại (IR Receiver Remote) - GPIO 35 (Input Only)
const uint16_t IR_RECV_PIN = 35;
IRrecv irrecv(IR_RECV_PIN);
decode_results irResults;

// ---------------------- BIEN HE THONG ----------------------
int currentServoPos = 0;
bool isGateOpen = false;      // Trang thai barrier: true = Mo, false = Dong
bool isGateLocked = false;    // Khoa an ninh: true = Phat hien chua thanh toan (cho lenh tu App moi mo lai)
unsigned long lastHeartbeat = 0;
unsigned long lastDhtTime = 0;
unsigned long lastWifiRetry = 0;
unsigned long lastMqttRetry = 0;
const unsigned long DHT_INTERVAL = 2000;
String lastScannedUid = "";
unsigned long lastScanTime = 0;

// Non-blocking timers (tranh delay lam nghen MQTT/IR)
unsigned long autoCloseAt = 0;
unsigned long oledResetAt = 0;
unsigned long servoDetachAt = 0;
Ticker buzzerOffTicker;

// Giu ket noi TLS Keep-Alive voi Firebase de tra cuu nhanh
WiFiClientSecure fbClient;
HTTPClient fbHttps;

// Cache danh sach san pham trong RAM de quet RFID lien tuc < 10ms (khong cho HTTPS moi lan quet)
String cachedProductsJson = "";
unsigned long lastProductsSyncTime = 0;
const unsigned long PRODUCTS_SYNC_INTERVAL = 15000;
bool needProductsSync = false;

// Hang doi log quet the (day len Firebase khi ngung quet > 450ms de khong chan the tiep theo)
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
  if (pendingLogCount >= MAX_PENDING_LOGS) {
    pendingLogHead = (pendingLogHead + 1) % MAX_PENDING_LOGS;
    pendingLogCount--;
  }
  pendingLogs[pendingLogTail] = { productName, uid, status, message };
  pendingLogTail = (pendingLogTail + 1) % MAX_PENDING_LOGS;
  pendingLogCount++;
}

void stopBuzzerCallback() {
  digitalWrite(BUZZER_PIN, LOW);
}

void startBuzzerAlertNonBlocking() {
  digitalWrite(BUZZER_PIN, HIGH);
  buzzerOffTicker.detach();
  buzzerOffTicker.once_ms(2000, stopBuzzerCallback); // Ngat coi dung 2 giay bang Timer he thong
}

// Khai báo hàm
String getFormattedTime();
void showOledDefault();
void showOledMessage(String title, String line1, String line2, String line3);
void soundBuzzerPass();
void soundBuzzerAlert();
void soundBuzzerUnknown();
void handleCardScanned(String uid);
bool refreshProductsCache();
void sendDhtToFirebase(float temp, float hum);
void sendDhtToMqtt(float temp, float hum);
void sendRfidToMqtt(String uid, String prodName, String status, String note);
void sendLogToFirebase(String productName, String uid, String status, String message);
void updateGateStatus(String status, String msg, String uid);
void connectToWiFi();
bool resolveMqttServer();
void connectMQTT();
void mqttCallback(char* topic, byte* payload, unsigned int length);
void rotateServoSmooth(int targetAngle);
void openBarrierGate();
void closeBarrierGate();
void handleRemoteCommand(uint64_t rawCode, String hexCode);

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

  // Cấu hình TLS Keep-Alive cho Firebase (tái sử dụng kết nối SSL, giảm thời gian tra cứu)
  fbClient.setInsecure();
  fbClient.setTimeout(4000);
  fbHttps.setReuse(true);
  fbHttps.setTimeout(4000);

  // 1. Buzzer
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  Serial.println("[TEST 1/6] Buzzer: OK (GPIO 15)");

  // 2. OLED
  Wire.begin(21, 22);
  if (display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    display.clearDisplay();
    display.setTextColor(WHITE);
    showOledMessage("SMART STORE", "KHOI TAO HE THONG", "Dang ket noi...", "Xin cho giay lat");
    Serial.println("[TEST 2/6] OLED: OK (0x3C)");
  }

  // 3. RFID
  SPI.begin(18, 19, 23, 5);
  rfc.PCD_Init();
  rfc.PCD_AntennaOn();
  rfc.PCD_SetAntennaGain(rfc.RxGain_max);
  byte v = rfc.PCD_ReadRegister(rfc.VersionReg);
  byte tx = rfc.PCD_ReadRegister(rfc.TxControlReg);
  if (v == 0x00 || v == 0xFF) {
    Serial.println("[TEST 3/6] RFID RC522: LOI! KHONG TIM THAY CHIP (0x00 / 0xFF)!");
    Serial.println("         -> Kiem tra: Day MISO (19), MOSI (23), SCK (18), SDA (5), RST (4) hoac nguon 3.3V!");
  } else {
    Serial.printf("[TEST 3/6] RFID RC522: OK! Chip Version: 0x%02X | TxControl: 0x%02X (San sang doc the)\n", v, tx);
  }

  // 4. DHT
  dht.begin();
  Serial.println("[TEST 4/6] DHT22: OK (GPIO 13)");

  // 5. Servo SG90 (Barrier Gate)
  ESP32PWM::allocateTimer(1);
  ESP32PWM::allocateTimer(2);
  ESP32PWM::allocateTimer(3);
  gateServo.setPeriodHertz(50);
  gateServo.attach(SERVO_PIN, 500, 2400);
  gateServo.write(SERVO_CLOSE_ANGLE);
  delay(200);
  gateServo.detach(); // Ngắt xung giữ ngay để chống sụt nguồn gây Brownout!
  Serial.println("[TEST 5/7] Servo Barrier: SAN SANG (GPIO 25)");

  // 6. Mat thu hong ngoai IR Remote (GPIO 35)
  irrecv.enableIRIn();
  Serial.println("[TEST 6/7] Mat thu hong ngoai IR Remote: SAN SANG (GPIO 35)");

  // 7. Cấu hình MQTT cho MQTTX (server IP se duoc mDNS gan sau khi ket noi WiFi)
  mqttClient.setCallback(mqttCallback);
  mqttClient.setBufferSize(512);

  // 8. Kết nối WiFi & Khoi dong mDNS de do tim IP Broker
  connectToWiFi();

  delay(1500);
  showOledDefault();
  Serial.println("\n>>> HE THONG SAN SANG! DANG CHO QUET THE / LENH TU MQTTX <<<\n");
}

// ==============================================================================
// DIEU KHIEN SERVO SG90
// ==============================================================================
void rotateServoSmooth(int targetAngle) {
  if (targetAngle == currentServoPos) return;
  
  if (targetAngle > currentServoPos) {
    for (int pos = currentServoPos; pos <= targetAngle; pos += 2) {
      gateServo.write(pos);
      delay(15);
    }
  } else {
    for (int pos = currentServoPos; pos >= targetAngle; pos -= 2) {
      gateServo.write(pos);
      delay(15);
    }
  }
  currentServoPos = targetAngle;
}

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
// XỬ LÝ LỆNH TỪ REMOTE HỒNG NGOẠI (IR REMOTE - GPIO 35)
// ==============================================================================
void handleRemoteCommand(uint64_t rawCode, String hexCode) {
  // Chống dội phím nhanh: 400ms (cho phép bấm ăn ngay, không phải đợi lâu)
  static unsigned long lastRemoteActionTime = 0;
  if (millis() - lastRemoteActionTime < 400) return;
  lastRemoteActionTime = millis();

  Serial.println("\n--------------------------------------------------");
  Serial.printf("[IR REMOTE] Bấm Remote! Mã: 0x%s\n", hexCode.c_str());

  // Kêu bíp nhẹ xác nhận ngay lập tức
  soundBuzzerPass();

  // Đảo trạng thái: Đang đóng thì MỞ, đang mở thì ĐÓNG (không dùng delay làm đứng chip)
  if (!isGateOpen) {
    Serial.println("[IR REMOTE] -> MỞ CỔNG BARRIER");
    isGateLocked = false;
    openBarrierGate();
    showOledMessage("REMOTE DIEU KHIEN", "MO CONG BARRIER", "Xin moi qua...", "");
  } else {
    Serial.println("[IR REMOTE] -> ĐÓNG CỔNG BARRIER");
    closeBarrierGate();
    isGateLocked = false;
    showOledMessage("REMOTE DIEU KHIEN", "DONG CONG BARRIER", "Da dong cua", "");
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
      Serial.println("[MQTT / APP] -> Lenh tu App: MO CONG BARRIER (Mo luon, mo khoa an ninh)");
      autoCloseAt = 0;
      oledResetAt = 0;
      isGateLocked = false;
      openBarrierGate();
      showOledMessage("APP DIEU KHIEN", "MO CUA LIEN TUC", "Xin moi qua...", "");
      soundBuzzerPass();
    } else if (message.equalsIgnoreCase("CLOSE")) {
      Serial.println("[MQTT / APP] -> Lenh tu App: DONG CONG BARRIER");
      autoCloseAt = 0;
      oledResetAt = 0;
      closeBarrierGate();
      showOledDefault();
    } else if (message.equalsIgnoreCase("ALERT")) {
      static unsigned long lastAlertCmd = 0;
      if (millis() - lastAlertCmd < 800) return; // Chong bam nhanh don lenh
      lastAlertCmd = millis();
      Serial.println("[MQTT / APP] -> Test vi pham tu App: DONG CONG & HU COI!");
      autoCloseAt = 0;
      closeBarrierGate();
      showOledMessage("! CANH BAO !", "TEST VI PHAM", "CHUA THANH TOAN!", "COI DANG BAO DONG");
      startBuzzerAlertNonBlocking();
      oledResetAt = millis() + 2000;
    } else if (message.equalsIgnoreCase("PASS")) {
      Serial.println("[MQTT / APP] -> Test qua cong tu App: MO CONG 3S!");
      showOledMessage("DA THANH TOAN", "TEST QUA CONG", "XIN CAM ON!", "MO CONG BARRIER");
      soundBuzzerPass();
      if (!isGateOpen) {
        openBarrierGate();
      }
      autoCloseAt = millis() + 3000;
      oledResetAt = millis() + 3200;
    } else if (message.equalsIgnoreCase("SYNC")) {
      Serial.println("[MQTT / APP] -> Nhan lenh SYNC: Dong bo lai danh sach san pham!");
      needProductsSync = true;
    }
  }
}

// ==============================================================================
// DÒ TÌM IP MÁY TÍNH CHẠY BROKER QUA mDNS + FALLBACK FIREBASE /serverConfig.json
// ==============================================================================
bool resolveMqttServer() {
  Serial.printf("[mDNS] Dang do tim IP may tinh '%s' trong mang LAN...\n", pc_hostname);
  
  IPAddress resolvedIP = MDNS.queryHost(pc_hostname, 800);
  if (resolvedIP != IPAddress(0, 0, 0, 0) && resolvedIP.toString() != "0.0.0.0") {
    mqtt_server_ip = resolvedIP;
    isMqttServerResolved = true;
    mqttClient.setServer(mqtt_server_ip, mqtt_port);
    Serial.printf(" >>> [mDNS] DA TIM THAY MAY TINH! IP: %s\n", mqtt_server_ip.toString().c_str());
    return true;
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

  // Neu chua phan giai duoc IP may tinh qua mDNS, thu lai sau moi 5 giay
  if (!isMqttServerResolved) {
    if (millis() - lastMdnsRetry > 5000) {
      lastMdnsRetry = millis();
      resolveMqttServer();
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

    // 3. Do tim IP may tinh qua mDNS voi co che retry
    int mdnsRetry = 0;
    while (!resolveMqttServer() && mdnsRetry < 5) {
      mdnsRetry++;
      Serial.printf("[mDNS] Thu lai lan %d/5 sau 1 giay...\n", mdnsRetry);
      delay(1000);
    }

    if (isMqttServerResolved) {
      connectMQTT();
      showOledMessage("SMART STORE", "WiFi: OK!", "MQTT: OK!", "SAN SANG");
    } else {
      Serial.println("[mDNS] Canh bao: Chua tim thay IP may tinh, he thong se tu retry trong nen.");
      showOledMessage("SMART STORE", "WiFi: OK!", "mDNS: DANG TIM", "Xin cho...");
    }

    soundBuzzerPass();
    updateGateStatus("ONLINE", "Cong an ninh san sang", "");
    refreshProductsCache();
  } else {
    Serial.println("\n >>> WIFI: CHUA KET NOI DUOC! Kiem tra lai ten/mat khau.");
    showOledMessage("CANH BAO", "WiFi: CHUA NOI", "Kiem tra Router", "");
  }
}

// Lay thoi gian thuc he thong (Gio:Phut:Giay Ngay/Thang/Nam)
String getFormattedTime() {
  struct tm timeinfo;
  if (!getLocalTime(&timeinfo, 500)) {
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
  if (autoCloseAt != 0 && millis() >= autoCloseAt) {
    autoCloseAt = 0;
    closeBarrierGate();
  }
  if (oledResetAt != 0 && millis() >= oledResetAt) {
    oledResetAt = 0;
    showOledDefault();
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
      Serial.printf("[DHT] Temp: %.1f C | Hum: %.1f %%\n", t, h);
      if (WiFi.status() == WL_CONNECTED) {
        // 1. Ban ngay len MQTT (sieu nhanh, 1ms, App nhan realtime moi 2 giay)
        sendDhtToMqtt(t, h);

        // 2. Cap nhat len Firebase (khi co thay doi lon hoac moi 30s de khong chiem ket noi cua RFID)
        static float lastFirebaseTemp = -999.0;
        static float lastFirebaseHum = -999.0;
        static unsigned long lastFirebaseDhtTime = 0;
        if (abs(t - lastFirebaseTemp) >= 0.5 || abs(h - lastFirebaseHum) >= 1.0 || millis() - lastFirebaseDhtTime > 30000) {
          lastFirebaseTemp = t;
          lastFirebaseHum = h;
          lastFirebaseDhtTime = millis();
          sendDhtToFirebase(t, h);
        }
      }
    }
  }

  // Doc tin hieu tu Remote hong ngoai (GPIO 35)
  if (irrecv.decode(&irResults)) {
    // Chặn hoàn toàn nhiễu ánh sáng phòng/bóng đèn (chỉ nhận khi có giao thức remote thật)
    if (irResults.decode_type != UNKNOWN && irResults.bits >= 12 && irResults.value != 0 && irResults.value != 0xFFFFFFFFFFFFFFFF) {
      String hexCode = uint64ToString(irResults.value, HEX);
      hexCode.toUpperCase();
      handleRemoteCommand(irResults.value, hexCode);
    }
    irrecv.resume(); // Tiep tuc nhan tin hieu tiep theo
  }

  // Dong bo cache san pham & day log nen (chi chay khi ngung quet the > 450ms de khong chan quet lien tuc)
  if (WiFi.status() == WL_CONNECTED && (millis() - lastScanTime > 450 || lastScanTime == 0)) {
    if (needProductsSync || millis() - lastProductsSyncTime > PRODUCTS_SYNC_INTERVAL) {
      needProductsSync = false;
      refreshProductsCache();
    } else if (pendingLogCount > 0) {
      PendingLog logItem = pendingLogs[pendingLogHead];
      pendingLogHead = (pendingLogHead + 1) % MAX_PENDING_LOGS;
      pendingLogCount--;
      sendLogToFirebase(logItem.productName, logItem.uid, logItem.status, logItem.message);
    }
  }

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

  // Chong trung lap cung 1 the (1 giay). The khac UID quet duoc ngay lap tuc!
  if (uidStr == lastScannedUid && (millis() - lastScanTime < 1000)) {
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
    cachedProductsJson = fbHttps.getString();
    fbHttps.end();
    Serial.printf("[CACHE] Dong bo %d bytes san pham tu Firebase\n", cachedProductsJson.length());
    return true;
  }
  Serial.printf("[CACHE] Loi tai san pham Firebase (HTTP %d)\n", httpCode);
  fbHttps.end();
  return false;
}

// ==============================================================================
// XU LY QUET THE
// ==============================================================================
void handleCardScanned(String uid) {
  if (WiFi.status() != WL_CONNECTED) {
    showOledMessage("LOI HE THONG", "Khong co WiFi", "UID: " + uid, "");
    soundBuzzerAlert();
    closeBarrierGate();
    return;
  }

  // Neu chua co cache (vi du luc boot mat mang), tai truc tiep 1 lan
  if (cachedProductsJson.length() == 0) {
    showOledMessage("DANG KIEM TRA", "UID: " + uid, "Tai du lieu...", "");
    if (!refreshProductsCache()) {
      showOledMessage("LOI KET NOI", "Khong tai duoc DB", "Thu lai sau", "");
      closeBarrierGate();
      oledResetAt = millis() + 2000;
      return;
    }
  }

  DynamicJsonDocument doc(8192);
  DeserializationError jsonErr = deserializeJson(doc, cachedProductsJson);
  if (jsonErr) {
    Serial.println(" -> Loi parse JSON cache: " + String(jsonErr.c_str()));
    showOledMessage("LOI DU LIEU", "JSON khong hop le", "Thu lai sau", "");
    oledResetAt = millis() + 2000;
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
        // Đã thanh toán -> tự mở khóa an ninh (nếu trước đó bị khóa) và cho qua
        isGateLocked = false;
        if (isGateOpen) {
          Serial.println(" -> Cua da mo san: Keu tieng bip xac nhan, KHONG xoay lai servo!");
          sendRfidToMqtt(uid, prodName, "PAID", "DA THANH TOAN - CHO PHEP QUA");
          showOledMessage("DA THANH TOAN", prodName, "CUA DA MO SAN", "XIN MOI QUA!");
          soundBuzzerPass();
          enqueueLog(prodName, uid, "PASS", "DA THANH TOAN (CUA DANG MO)");
        } else {
          Serial.println(" -> Cua dang dong: Mo cong 3s cho khach qua roi tu dong!");
          sendRfidToMqtt(uid, prodName, "PAID", "DA THANH TOAN - CHO PHEP QUA");
          showOledMessage("DA THANH TOAN", prodName, "XIN CAM ON!", "MO CONG BARRIER");
          soundBuzzerPass();
          openBarrierGate();
          enqueueLog(prodName, uid, "PASS", "DA THANH TOAN");

          autoCloseAt = millis() + 3000;
          oledResetAt = millis() + 3200;
        }
      } else {
        // CHƯA THANH TOÁN -> ĐÓNG CỬA, BẮN MQTT NGAY LẬP TỨC VỀ APP RỒI MỚI HÚ CÒI & XẾP HÀNG GHI FIREBASE!
        Serial.println(" -> CANH BAO: CHUA THANH TOAN! DONG CUA VA KHOA CONG, CHO LENH TU APP!");
        autoCloseAt = 0;
        closeBarrierGate();
        isGateLocked = true; // KHÓA CỔNG
        sendRfidToMqtt(uid, prodName, "ALERT", "CANH BAO: CHUA THANH TOAN! KHOA CONG");

        showOledMessage("! CANH BAO !", prodName, "CHUA THANH TOAN!", "DA KHOA CONG!");
        startBuzzerAlertNonBlocking();

        enqueueLog(prodName, uid, "ALERT", "CANH BAO: CHUA THANH TOAN! DA KHOA CONG");
        oledResetAt = millis() + 2000;
      }
      break;
    }
  }

  if (!found) {
    Serial.println(" -> THE CHUA DANG KY / CHUA DUOC XU LY! Cho dang ky tren App.");
    sendRfidToMqtt(uid, "The chua dang ky", "UNKNOWN", "THE CHUA DUOC XU LY - CHUA DANG KY");

    showOledMessage("CHUA DANG KY", "UID: " + uid, "Chua duoc xu ly", "Mo App de them!");
    soundBuzzerUnknown();

    oledResetAt = millis() + 2000;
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

void updateGateStatus(String status, String msg, String uid) {
  fbHttps.begin(fbClient, String(FIREBASE_HOST) + "/gate.json");
  fbHttps.addHeader("Content-Type", "application/json");

  StaticJsonDocument<256> doc;
  doc["status"] = status;
  doc["lastMessage"] = msg;
  doc["lastScannedUid"] = uid;
  doc["lastScannedStatus"] = (msg.indexOf("BAO DONG") >= 0) ? "ALERT" : (msg.indexOf("chua dang ky") >= 0 ? "IDLE" : "PASS");

  String requestBody;
  serializeJson(doc, requestBody);
  fbHttps.PATCH(requestBody);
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
// OLED
// ==============================================================================
void showOledDefault() {
  display.clearDisplay();
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.println("--- SMART STORE ---");
  display.println("");
  display.println("CONG AN NINH IOT");
  if (isGateLocked) {
    display.println("Trang thai: KHOA (CHO APP)");
    display.println("Barrier: DANG KHOA DONG");
  } else if (isGateOpen) {
    display.println("Trang thai: MO SAN SANG");
    display.println("Barrier: DANG MO");
  } else {
    display.println("Trang thai: SAN SANG");
    display.println("Barrier: DANG DONG");
  }
  display.display();
}

void showOledMessage(String title, String line1, String line2, String line3) {
  display.clearDisplay();
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.println("[" + title + "]");
  display.println("--------------------");
  display.println(line1);
  display.println(line2);
  display.println(line3);
  display.display();
}

// ==============================================================================
// COI BUZZER
// ==============================================================================
void soundBuzzerPass() {
  buzzerOffTicker.detach();
  digitalWrite(BUZZER_PIN, HIGH);
  delay(120);
  digitalWrite(BUZZER_PIN, LOW);
}

void soundBuzzerAlert() {
  startBuzzerAlertNonBlocking();
}

void soundBuzzerUnknown() {
  buzzerOffTicker.detach();
  digitalWrite(BUZZER_PIN, HIGH);
  delay(80);
  digitalWrite(BUZZER_PIN, LOW);
  delay(80);
  digitalWrite(BUZZER_PIN, HIGH);
  delay(80);
  digitalWrite(BUZZER_PIN, LOW);
}