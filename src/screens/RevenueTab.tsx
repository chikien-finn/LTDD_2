import React from 'react';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../firebase/databaseService';
import { COLORS } from '../styles/theme';
import { revenueStyles as styles } from '../styles/revenue_style';
import { PulseDot, EmptyState } from '../ui/components';
import { SectionHeader } from '../components/SectionHeader';
import { getCategoryIcon, formatCurrency } from '../utils/helpers';

type RevenueTabProps = {
  isGateOnline: boolean;
  isMqttConnected: boolean;
  paidTotal: number;
  unpaidTotal: number;
  paidProducts: Product[];
  products: Product[];
  alertCount: number;
};

export function RevenueTab({
  isGateOnline,
  isMqttConnected,
  paidTotal,
  unpaidTotal,
  paidProducts,
  products,
  alertCount,
}: RevenueTabProps) {
  const completionRate =
    products.length > 0 ? Math.round((paidProducts.length / products.length) * 100) : 0;

  return (
    <View>
      <SectionHeader
        title="Báo cáo Doanh thu"
        subtitle="Thống kê tài chính & dòng tiền cửa hàng thời gian thực"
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
            <Text style={styles.heroLabel}>Doanh thu thực thu</Text>
          </View>
          <View style={styles.heroStatus}>
            <PulseDot color={isGateOnline ? '#7FD3A4' : '#F08A7E'} size={7} />
            <Text style={styles.heroStatusText}>
              {isGateOnline ? 'ESP32 Online' : 'ESP32 Offline'}
            </Text>
          </View>
        </View>

        <Text style={styles.heroAmount} numberOfLines={1} adjustsFontSizeToFit>
          {formatCurrency(paidTotal)}
        </Text>
        <Text style={styles.heroSub}>
          {paidProducts.length} món đã thanh toán •{' '}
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
            <Text style={styles.heroStatLabel}>Tổng sản phẩm</Text>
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

      {/* Tiến độ hoàn thành */}
      <View style={styles.financeCard}>
        <View style={styles.financeHead}>
          <Text style={styles.financeTitle}>Tỷ lệ hoàn thành đơn</Text>
          <Text style={styles.financePercent}>{completionRate}%</Text>
        </View>
        <View style={styles.financeBarBg}>
          <View
            style={[
              styles.financeBarFill,
              { width: `${Math.min(100, completionRate)}%` },
            ]}
          />
        </View>
        <View style={styles.financeMeta}>
          <Text style={styles.financeMetaText}>
            Đã thu: <Text style={styles.textSageBold}>{formatCurrency(paidTotal)}</Text>
          </Text>
          <Text style={styles.financeMetaText}>
            Tổng giá trị kho:{' '}
            <Text style={styles.textInkBold}>
              {formatCurrency(paidTotal + unpaidTotal)}
            </Text>
          </Text>
        </View>
      </View>

      {/* Bảng kê sản phẩm đã thu tiền */}
      <View style={styles.recentHead}>
        <Text style={styles.sectionTitle}>Sản phẩm đã thu tiền</Text>
        <Text style={styles.recentCount}>{paidProducts.length} món</Text>
      </View>

      {paidProducts.length === 0 ? (
        <EmptyState
          icon="cash-outline"
          title="Chưa có doanh thu"
          desc="Chuyển sang mục 'Chưa trả' và nhấn 'Thanh toán' để ghi nhận đơn hàng vào doanh thu."
        />
      ) : (
        paidProducts.map((item) => (
          <View key={item.id} style={styles.receiptRow}>
            <View style={styles.receiptIcon}>
              <Ionicons
                name={getCategoryIcon(item.icon || item.category || item.name)}
                size={18}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.receiptInfo}>
              <Text style={styles.receiptName} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.receiptUid}>UID: {item.tagUid}</Text>
            </View>
            <View style={styles.receiptRight}>
              <Text style={styles.receiptPrice}>+{formatCurrency(item.price)}</Text>
              <Text style={styles.receiptStatus}>Đã thu</Text>
            </View>
          </View>
        ))
      )}
    </View>
  );
}
