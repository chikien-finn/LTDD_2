import React from 'react';
import { View, Text, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Product, Transaction } from '../firebase/databaseService';
import { COLORS } from '../styles/theme';
import { revenueStyles as styles } from '../styles/revenue_style';
import { EmptyState, ScalePress } from '../ui/components';
import { SectionHeader } from '../components/SectionHeader';
import { getCategoryIcon, formatCurrency } from '../utils/helpers';

type RevenueTabProps = {
  isMqttConnected: boolean;
  totalRevenue: number;
  unpaidTotal: number;
  transactions: Transaction[];
  products: Product[];
  alertCount: number;
  onClearTransactions: () => void;
};

export function RevenueTab({
  isMqttConnected,
  totalRevenue,
  unpaidTotal,
  transactions,
  products,
  alertCount,
  onClearTransactions,
}: RevenueTabProps) {
  const handleConfirmReset = () => {
    Alert.alert(
      'Đặt lại doanh thu?',
      'Toàn bộ lịch sử đơn hàng đã thu tiền sẽ bị xóa về 0đ (không ảnh hưởng đến 10 con chip sản phẩm).',
      [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Xóa doanh thu', style: 'destructive', onPress: onClearTransactions },
      ]
    );
  };

  return (
    <View>
      <SectionHeader
        title="Báo cáo Doanh thu"
        subtitle="Ghi nhận cố định từng lần thanh toán thành công"
      />

      {/* Hero card Doanh thu */}
      <LinearGradient
        colors={[COLORS.mocha, COLORS.espresso]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroTop}>
          <View style={styles.heroLabelRow}>
            <Ionicons name="trending-up" size={14} color={COLORS.champagne} />
            <Text style={styles.heroLabel}>Tổng doanh thu thực thu</Text>
          </View>
        </View>

        <Text style={styles.heroAmount} numberOfLines={1} adjustsFontSizeToFit>
          {formatCurrency(totalRevenue)}
        </Text>
        <Text style={styles.heroSub}>
          {transactions.length} đơn đã bán •{' '}
          {isMqttConnected ? 'MQTT Realtime' : 'Firebase Cloud'}
        </Text>

        <View style={styles.heroDivider} />

        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(unpaidTotal)}
            </Text>
            <Text style={styles.heroStatLabel}>Chờ thanh toán</Text>
          </View>
          <View style={styles.heroStatSep} />
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>{products.length}</Text>
            <Text style={styles.heroStatLabel}>Tổng chip gắn</Text>
          </View>
          <View style={styles.heroStatSep} />
          <View style={styles.heroStat}>
            <Text style={[styles.heroStatValue, alertCount > 0 && styles.heroStatValueAlert]}>
              {alertCount}
            </Text>
            <Text style={styles.heroStatLabel}>Cảnh báo</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Lịch sử giao dịch đã thu tiền */}
      <View style={styles.recentHead}>
        <Text style={styles.sectionTitle}>Lịch sử đơn đã thu</Text>
        <View style={styles.recentRightRow}>
          <Text style={styles.recentCount}>{transactions.length} đơn</Text>
          {transactions.length > 0 && (
            <ScalePress style={styles.resetRevBtn} onPress={handleConfirmReset}>
              <Ionicons name="trash-outline" size={12} color={COLORS.inkSoft} />
              <Text style={styles.resetRevBtnText}>Đặt lại</Text>
            </ScalePress>
          )}
        </View>
      </View>

      {transactions.length === 0 ? (
        <EmptyState
          icon="cash-outline"
          title="Chưa có doanh thu"
          desc="Khi bấm 'Thanh toán' ở tab Chưa trả, hóa đơn sẽ được lưu cố định tại đây (không bị mất khi tái sử dụng chip)."
        />
      ) : (
        transactions.map((tx) => (
          <View key={tx.id} style={styles.receiptRow}>
            <View style={styles.receiptIcon}>
              <Ionicons
                name={getCategoryIcon(tx.icon || tx.productName)}
                size={18}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.receiptInfo}>
              <Text style={styles.receiptName} numberOfLines={1}>{tx.productName}</Text>
              <Text style={styles.receiptUid}>{tx.tagLabel} • {tx.time}</Text>
            </View>
            <View style={styles.receiptRight}>
              <Text style={styles.receiptPrice}>+{formatCurrency(tx.price)}</Text>
              <Text style={styles.receiptStatus}>Đã thu</Text>
            </View>
          </View>
        ))
      )}
    </View>
  );
}
