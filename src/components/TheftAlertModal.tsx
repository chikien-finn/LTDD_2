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
  onPayNow?: () => void;
  onDismiss: () => void;
};

export function TheftAlertModal({ alert, onDismiss }: TheftAlertModalProps) {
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
            <Text style={styles.theftTitle}>CẢNH BÁO TRỘM!</Text>
            <Text style={styles.theftSubtitle}>
              Báo động: Phát hiện hàng chưa thanh toán đi qua cổng
            </Text>
          </LinearGradient>

          {/* Chi tiết ngắn gọn sản phẩm */}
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
                <Text style={styles.theftStatusBadgeText}>CHƯA THANH TOÁN</Text>
              </View>
            </View>

            {/* Nút tắt cảnh báo */}
            <View style={styles.theftActionCol}>
              <ScalePress
                style={styles.theftPayBtnWrap}
                onPress={() => {
                  haptic.light();
                  onDismiss();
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
