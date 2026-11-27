# PROJECT NOTES - CỬA HÀNG THÔNG MINH IOT

## 1. KHOANH VÙNG PHẠM VI DỰ ÁN (SCOPE MAPPING)
> **NGUYÊN TẮC BẮT BUỘC:** Khi user hỏi hoặc yêu cầu sửa tính năng nào, CHỈ ĐỌC đúng file trong phân vùng đó. KHÔNG quét hoặc đọc lại toàn bộ dự án.

| Phân vùng chức năng | File / Thư mục sở hữu | Nội dung quản lý |
| :--- | :--- | :--- |
| **1. Giao diện Mobile App (UI/UX)** | `App.tsx`<br>`src/screens/`<br>`src/components/`<br>`src/styles/` | Phân tách module: 5 màn hình tab (`UnpaidTab`, `PaidTab`, `EnvironmentTab`, `SecurityTab`, `RevenueTab`), các component con (`ProductCard`, `TopBar`, `BottomNav`, `TheftAlertModal`...), folder style riêng (`src/styles/`) |
| **2. Firebase Realtime Database** | `src/firebase/config.ts`<br>`src/firebase/databaseService.ts` | Khởi tạo kết nối DB, CRUD `/products`, thanh toán atomic PATCH (`/products` + `/transactions`), phân trang `/logs` (`shallow=true`), `/environment`, `/serverConfig` |
| **3. MQTT Client trên App** | `src/mqtt/mqttService.ts` | Kết nối WebSocket tới broker (`paho-mqtt`), tự lấy IP từ `/serverConfig`, gửi lệnh `OPEN`, `CLOSE`, `ALERT`, `SYNC`, `PAID\|<tên>\|<giá>` |
| **4. MQTT Broker nội bộ (PC)** | `backend/broker.js` | Server Aedes + RBAC (`ADMIN`/`DEVICE`/`GUEST`): TCP port 1883 (ESP32 / MQTTX), WebSocket port 8000 (App), tự cập nhật IPv4 LAN lên Firebase |
| **5. Code IoT (ESP32)** | `code_esp32/cuahangthongminh.ino`<br>`platformio.ini` | Chế độ Thường mở (`100°`): RFID RC522, OLED SSD1306 (`0x3C`/`0x3D`), Servo SG90 (`GPIO 25`), Buzzer (`GPIO 15`), LED Xanh (`GPIO 26`, 4s), LED Đỏ (`GPIO 27`, 3s), DHT22 (`GPIO 13`); Core 0 chạy Firebase HTTPS nền, Core 1 xử lý RFID/MQTT/OLED/Servo |
| **6. Tài liệu & Hướng dẫn** | `docs/` | Toàn bộ tài liệu hướng dẫn, phiếu chấm, file docx/txt |
| **7. Cấu hình & Build Expo** | `package.json`<br>`app.json`<br>`metro.config.js` | Phiên bản SDK (hiện tại: Expo SDK 58, React 19.3.0, React Native 0.88.1), script chạy, cấu hình metro |

---

## 2. Kiến trúc tổng quan
- **Mobile App**: React Native + Expo (SDK 58), TypeScript. Tìm kiếm mềm + gợi ý tách riêng 2 tab, vuốt tắt banner chip mới, đánh dấu đã đọc/đọc tất cả log an ninh, doanh thu tách biệt `/transactions`.
- **Backend / Realtime**: Firebase Realtime Database + MQTT Broker nội bộ (Aedes).
- **Phần cứng (ESP32 Dual-Core)**:
  - **Core 1 (`loop`):** Đọc RFID RC522 (tra cứu RAM cache `< 1ms`, cooldown `500ms`), điều khiển Servo SG90 (mặc định mở `100°`, đóng `0°` khi chưa trả tiền), còi Buzzer 2s (`Ticker`), LED Xanh 4s (`GPIO 26`), LED Đỏ 3s (`GPIO 27`), OLED (`400kHz`, timeout `50ms`), DHT22 (`4s`), MQTT (`WiFi.setSleep(false)`).
  - **Core 0 (`firebaseWorkerTask`):** Xử lý toàn bộ HTTPS Firebase (đồng bộ `/products.json`, đẩy `/logs.json`, `/environment.json`, fallback `/serverConfig.json`) bằng TLS Keep-Alive (`1500ms`) để không block Core 1.

---

## 3. Lệnh vận hành chuẩn (Phân chia cổng riêng biệt, không xung đột)
Mỗi dịch vụ đã được cố định cổng riêng trong `package.json`:
1. **MQTT Broker** (Cổng 1883 TCP + 8000 WebSocket):
   ```powershell
   npm run broker
   ```
2. **Mobile App Expo** (Cổng 8081 - qua tunnel ngrok cho điện thoại):
   ```powershell
   npm start
   ```
3. **Web App (tùy chọn)** (Cổng 8082 - xem trên trình duyệt máy tính):
   ```powershell
   npm run web
   ```

---

## 4. Tính năng cảnh báo an ninh & chống trộm (Theft Alert Modal)
- **Kích hoạt:**
  - Từ phần cứng ESP32 qua MQTT (`onRfid` khi `data.status !== 'PAID'`).
  - Từ mô phỏng trên app (`simulateGateScan` với sản phẩm chưa thanh toán).
- **Hành vi trên app:**
  - Bật Popup Modal màu đỏ toàn màn hình (viền đỏ, banner `#DC2626`, icon cảnh báo lớn).
  - Rung thiết bị liên tục (`haptic.error()`).
  - Hiển thị tên món đồ, mã UID RFID, thời gian vi phạm, tình trạng còi và cổng barrier.
  - Cung cấp nút "Thanh toán ngay món này" (để giải quyết vi phạm) và nút "Đã kiểm tra / Tắt cảnh báo".

---

## 5. Cấu hình & Lệnh PlatformIO cho ESP32 (COM5)
Dự án đã được tích hợp file `platformio.ini` tại root trỏ thẳng vào `code_esp32/cuahangthongminh.ino`:
1. **Biên dịch code:**
   ```powershell
   pio run
   # hoặc: npm run esp:build
   ```
2. **Nạp code vào ESP32 (cổng COM5 tự động):**
   ```powershell
   pio run -t upload
   # hoặc: npm run esp:upload
   ```
3. **Mở Serial Monitor (Baud 115200 trên COM5):**
   ```powershell
   pio device monitor
   # hoặc: npm run esp:monitor
   # Nhấn Ctrl + C để thoát monitor
   ```
