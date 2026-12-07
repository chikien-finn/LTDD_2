import React from 'react'; // Nạp React để dùng JSX
import { View, Text, Modal } from 'react-native'; // Nạp View, Text, Modal
import { LinearGradient } from 'expo-linear-gradient'; // Nền chuyển sắc màu đỏ cảnh báo
import { Ionicons } from '@expo/vector-icons'; // Bộ icon Ionicons
import { COLORS } from '../styles/theme'; // Bảng màu COLORS (object)
import { modalStyles as styles } from '../styles/modal_style'; // Style modal
import { ScalePress } from '../ui/components'; // Nút bấm co giãn mượt
import { formatCurrency, haptic } from '../utils/helpers'; // Hàm định dạng tiền & rung haptic

// Export Union Type: là object cảnh báo HOẶC null (khi không có cảnh báo)
export type TheftAlertData = {
  visible: boolean; // Hiện/ẩn popup (boolean)
  productName: string; // Tên sản phẩm vi phạm (string)
  tagUid: string; // Mã UID chip RFID (string)
  time: string; // Thời điểm phát hiện (string)
  price?: number; // Optional (?): giá tiền (number | undefined)
  productId?: string; // Optional (?): id sản phẩm (string | undefined)
} | null;

// Kiểu object Props truyền vào TheftAlertModal
type TheftAlertModalProps = {
  alert: TheftAlertData; // Dữ liệu cảnh báo (object | null)
  onPayNow?: () => void; // Optional (?): callback thanh toán ngay (void)
  onDismiss: () => void; // Callback đóng popup cảnh báo (void)
};

// Export component TheftAlertModal
export function TheftAlertModal({ alert, onDismiss }: TheftAlertModalProps) {
  return (
    <Modal
      // ?. đọc an toàn prop visible (tránh lỗi khi alert=null); Boolean() ép về true/false (boolean)
      visible={Boolean(alert?.visible)}
      transparent // Cho phép nền tối mờ phía sau hiển thị
      animationType="fade" // Hiệu ứng hiện/ẩn mờ dần (string)
      statusBarTranslucent // Phủ nền mờ tràn lên cả thanh trạng thái trên Android
      onRequestClose={onDismiss} // Bấm nút Back Android sẽ gọi onDismiss
    >
      <View style={styles.theftBackdrop}>
        <View style={styles.theftCard}>
          {/* Header màu đỏ báo động */}
          <LinearGradient
            colors={['#DC2626', '#991B1B']} // Chuyển sắc đỏ tươi -> đỏ đậm (string[])
            start={{ x: 0, y: 0 }} // Góc trên trái (object)
            end={{ x: 1, y: 1 }} // Góc dưới phải (object)
            style={styles.theftHeader}
          >
            <View style={styles.theftIconCircle}>
              <Ionicons name="warning" size={34} color="#FFFFFF" />
            </View>
            <Text style={styles.theftTitle}>CẢNH BÁO TRỘM!</Text>
            <Text style={styles.theftSubtitle}>
              Báo động: Phát hiện hàng chưa thanh toán đi qua cổng
            </Text>
          </LinearGradient>

          {/* Chi tiết ngắn gọn sản phẩm */}
          <View style={styles.theftBody}>
            <View style={styles.theftInfoBox}>
              <View style={styles.theftInfoHead}>
                {/* ?. đọc productName an toàn; || fallback sang chuỗi mặc định nếu rỗng/undefined */}
                <Text style={styles.theftProdName} numberOfLines={2}>
                  {alert?.productName || 'Mặt hàng chưa xác định'}
                </Text>
                {/* && kiểm tra cả 2 điều kiện: price đúng kiểu 'number' (===) VÀ price > 0 mới render giá */}
                {typeof alert?.price === 'number' && alert.price > 0 && (
                  <Text style={styles.theftProdPrice}>
                    {formatCurrency(alert.price)}
                  </Text>
                )}
              </View>

              <View style={styles.theftMetaRow}>
                <View style={styles.theftMetaItem}>
                  <Ionicons name="radio-outline" size={14} color={COLORS.rose} />
                  {/* ?. + || hiển thị UID hoặc 'N/A' nếu thiếu (string) */}
                  <Text style={styles.theftMetaText}>UID: {alert?.tagUid || 'N/A'}</Text>
                </View>
                <View style={styles.theftMetaItem}>
                  <Ionicons name="time-outline" size={14} color={COLORS.inkMuted} />
                  {/* ?. + || hiển thị thời gian hoặc 'Vừa xong' (string) */}
                  <Text style={styles.theftMetaText}>{alert?.time || 'Vừa xong'}</Text>
                </View>
              </View>

              <View style={styles.theftStatusBadge}>
                <View style={styles.theftStatusDot} />
                <Text style={styles.theftStatusBadgeText}>CHƯA THANH TOÁN</Text>
              </View>
            </View>

            {/* Nút tắt cảnh báo */}
            <View style={styles.theftActionCol}>
              <ScalePress
                style={styles.theftPayBtnWrap}
                onPress={() => {
                  haptic.light(); // Rung nhẹ phản hồi
                  onDismiss(); // Gọi hàm đóng cảnh báo (setTheftAlert(null))
                }}
              >
                <LinearGradient
                  colors={['#DC2626', '#B91C1C']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.theftPayBtn}
                >
                  <Ionicons name="close-circle-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.theftPayBtnText}>Đóng cảnh báo</Text>
                </LinearGradient>
              </ScalePress>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
