import React from 'react';
import { View, Text, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../styles/theme';
import { modalStyles as styles } from '../styles/modal_style';
import { ScalePress } from '../ui/components';
import { formatCurrency, haptic } from '../utils/helpers';

export type TheftAlertData = {
  visible: boolean;
  productName: string;
  tagUid: string;
  time: string;
  price?: number;
  productId?: string;
} | null;

type TheftAlertModalProps = {
  alert: TheftAlertData;
  onPayNow: () => void;
  onDismiss: () => void;
};

export function TheftAlertModal({ alert, onPayNow, onDismiss }: TheftAlertModalProps) {
  return (
    <Modal
      visible={Boolean(alert?.visible)}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <View style={styles.theftBackdrop}>
        <View style={styles.theftCard}>
          {/* Header màu đỏ báo động */}
          <LinearGradient
            colors={['#DC2626', '#991B1B']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.theftHeader}
          >
            <View style={styles.theftIconCircle}>
              <Ionicons name="warning" size={34} color="#FFFFFF" />
            </View>
            <Text style={styles.theftTitle}>CẢNH BÁO VI PHẠM AN NINH</Text>
            <Text style={styles.theftSubtitle}>
              Phát hiện hàng chưa thanh toán đi qua cổng kiểm soát!
            </Text>
          </LinearGradient>

          {/* Chi tiết sản phẩm bị trộm */}
          <View style={styles.theftBody}>
            <View style={styles.theftInfoBox}>
              <View style={styles.theftInfoHead}>
                <Text style={styles.theftProdName} numberOfLines={2}>
                  {alert?.productName || 'Mặt hàng chưa xác định'}
                </Text>
                {typeof alert?.price === 'number' && alert.price > 0 && (
                  <Text style={styles.theftProdPrice}>
                    {formatCurrency(alert.price)}
                  </Text>
                )}
              </View>

              <View style={styles.theftMetaRow}>
                <View style={styles.theftMetaItem}>
                  <Ionicons name="radio-outline" size={14} color={COLORS.rose} />
                  <Text style={styles.theftMetaText}>UID: {alert?.tagUid || 'N/A'}</Text>
                </View>
                <View style={styles.theftMetaItem}>
                  <Ionicons name="time-outline" size={14} color={COLORS.inkMuted} />
                  <Text style={styles.theftMetaText}>{alert?.time || 'Vừa xong'}</Text>
                </View>
              </View>

              <View style={styles.theftStatusBadge}>
                <View style={styles.theftStatusDot} />
                <Text style={styles.theftStatusBadgeText}>CHƯA THANH TOÁN (UNPAID)</Text>
              </View>
            </View>

            {/* Tình trạng các cơ chế bảo vệ */}
            <View style={styles.theftSecurityBox}>
              <View style={styles.theftSecurityRow}>
                <Ionicons name="volume-high" size={16} color={COLORS.rose} />
                <Text style={styles.theftSecurityText}>
                  Còi Buzzer tại cổng: <Text style={styles.theftSecurityAlert}>ĐANG BÁO ĐỘNG</Text>
                </Text>
              </View>
              <View style={styles.theftSecurityRow}>
                <Ionicons name="lock-closed" size={16} color={COLORS.rose} />
                <Text style={styles.theftSecurityText}>
                  Cổng Barrier: <Text style={styles.theftSecurityAlert}>TỰ ĐỘNG KHÓA CHẶT</Text>
                </Text>
              </View>
              <View style={styles.theftSecurityRow}>
                <Ionicons name="shield-checkmark" size={16} color={COLORS.inkSoft} />
                <Text style={styles.theftSecurityText}>
                  Nhật ký an ninh: <Text style={styles.theftSecurityStrong}>ĐÃ GHI LẠI VÀO HỆ THỐNG</Text>
                </Text>
              </View>
            </View>

            {/* Các nút bấm thao tác */}
            <View style={styles.theftActionCol}>
              <ScalePress style={styles.theftPayBtnWrap} onPress={onPayNow}>
                <LinearGradient
                  colors={['#DC2626', '#B91C1C']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.theftPayBtn}
                >
                  <Ionicons name="card-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.theftPayBtnText}>Thanh toán ngay món này</Text>
                </LinearGradient>
              </ScalePress>

              <ScalePress
                style={styles.theftDismissBtn}
                onPress={() => {
                  haptic.light();
                  onDismiss();
                }}
              >
                <Text style={styles.theftDismissBtnText}>Đã kiểm tra / Tắt cảnh báo</Text>
              </ScalePress>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
