import React from 'react';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../styles/theme';
import { environmentStyles as styles } from '../styles/environment_style';
import { PulseDot } from '../ui/components';
import { SectionHeader } from '../components/SectionHeader';

type EnvironmentTabProps = {
  temp: number;
  hum: number;
  tempStatus: string;
  humStatus: string;
  lastUpdated: string;
  isMqttConnected: boolean;
  isCloudConnected: boolean;
  isEspOnline: boolean;
};

export function EnvironmentTab({
  temp,
  hum,
  tempStatus,
  humStatus,
  lastUpdated,
  isMqttConnected,
  isCloudConnected,
  isEspOnline,
}: EnvironmentTabProps) {
  const isTempGood = temp >= 18 && temp <= 30;
  const isHumGood = hum >= 40 && hum <= 75;
  const isOverallGood = isTempGood && isHumGood;

  // Tính phần trăm cho thanh progress bar
  // Nhiệt độ: Thang từ 0°C đến 50°C
  const tempPercent = Math.min(100, Math.max(0, (temp / 50) * 100));
  // Độ ẩm: Thang từ 0% đến 100%
  const humPercent = Math.min(100, Math.max(0, hum));

  return (
    <View>
      <SectionHeader
        title="Môi trường Kho hàng"
        subtitle="Dữ liệu cảm biến DHT22 thời gian thực từ ESP32"
      />

      {/* Thanh trạng thái kết nối nhỏ gọn */}
      <View style={styles.envSysBar}>
        <View style={styles.envSysChip}>
          <View style={isMqttConnected ? styles.envSysDotOn : styles.envSysDotOff} />
          <Text style={styles.envSysText} numberOfLines={1}>
            Server:{' '}
            <Text style={isMqttConnected ? styles.envSysStatusOn : styles.envSysStatusOff}>
              {isMqttConnected ? 'Online' : 'Offline'}
            </Text>
          </Text>
        </View>
        <View style={styles.envSysChip}>
          <View style={isCloudConnected ? styles.envSysDotOn : styles.envSysDotOff} />
          <Text style={styles.envSysText} numberOfLines={1}>
            Cloud:{' '}
            <Text style={isCloudConnected ? styles.envSysStatusOn : styles.envSysStatusOff}>
              {isCloudConnected ? 'Online' : 'Offline'}
            </Text>
          </Text>
        </View>
        <View style={styles.envSysChip}>
          <View style={isEspOnline ? styles.envSysDotOn : styles.envSysDotOff} />
          <Text style={styles.envSysText} numberOfLines={1}>
            ESP32:{' '}
            <Text style={isEspOnline ? styles.envSysStatusOn : styles.envSysStatusOff}>
              {isEspOnline ? 'Online' : 'Offline'}
            </Text>
          </Text>
        </View>
      </View>

      {/* Hero card Tổng quan môi trường */}
      <LinearGradient
        colors={[COLORS.mocha, COLORS.espresso]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroTop}>
          <View style={styles.heroLabelRow}>
            <Ionicons name="leaf-outline" size={15} color={COLORS.champagne} />
            <Text style={styles.heroLabel}>Đánh giá bảo quản</Text>
          </View>
          <View style={styles.heroStatus}>
            <PulseDot color={isOverallGood ? '#7FD3A4' : '#F08A7E'} size={7} />
            <Text style={styles.heroStatusText}>
              {isOverallGood ? 'Đạt chuẩn' : 'Cần chú ý'}
            </Text>
          </View>
        </View>

        <Text style={styles.heroAmount} numberOfLines={1}>
          {isOverallGood ? 'Kho hàng lý tưởng' : !isTempGood ? 'Cần hạ nhiệt' : 'Cần thông gió'}
        </Text>
        <Text style={styles.heroSub}>
          Cập nhật: {lastUpdated} • {isMqttConnected ? 'MQTT Realtime' : 'Firebase Cloud'}
        </Text>

        <View style={styles.heroDivider} />

        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>{temp.toFixed(1)}°C</Text>
            <Text style={styles.heroStatLabel}>Nhiệt độ hiện tại</Text>
          </View>
          <View style={styles.heroStatSep} />
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>{hum.toFixed(0)}%</Text>
            <Text style={styles.heroStatLabel}>Độ ẩm không khí</Text>
          </View>
          <View style={styles.heroStatSep} />
          <View style={styles.heroStat}>
            <Text style={[styles.heroStatValue, isOverallGood ? styles.statValueGood : styles.statValueWarning]}>
              {isOverallGood ? 'Tốt' : 'Chú ý'}
            </Text>
            <Text style={styles.heroStatLabel}>Trạng thái</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Chi tiết Nhiệt độ */}
      <View style={styles.financeCard}>
        <View style={styles.financeHead}>
          <View style={styles.envHeaderRow}>
            <View style={[styles.envIcon, styles.envIconAmber]}>
              <Ionicons name="thermometer-outline" size={20} color={COLORS.amber} />
            </View>
            <View>
              <Text style={styles.financeTitle}>Nhiệt độ kho</Text>
              <Text style={styles.envSubLabel}>Cảm biến DHT22</Text>
            </View>
          </View>
          <View style={[styles.pill, styles.envPillAmber]}>
            <Text style={[styles.pillText, styles.envPillAmberText]}>{tempStatus}</Text>
          </View>
        </View>

        <View style={styles.envValueRow}>
          <Text style={styles.envBigValue}>
            {temp.toFixed(1)}
          </Text>
          <Text style={styles.envBigUnit}>
            °C
          </Text>
          <Text style={styles.envStandardText}>
            Ngưỡng chuẩn: 18°C – 30°C
          </Text>
        </View>

        {/* Thanh mức nhiệt */}
        <View style={styles.financeBarBg}>
          <View
            style={[
              styles.financeBarFill,
              { width: `${tempPercent}%` },
              temp > 32 ? styles.envBarAlert : styles.envBarWarm,
            ]}
          />
        </View>
        <View style={styles.financeMeta}>
          <Text style={styles.financeMetaText}>0°C (Lạnh)</Text>
          <Text style={styles.financeMetaText}>25°C (Lý tưởng)</Text>
          <Text style={styles.financeMetaText}>50°C (Quá nóng)</Text>
        </View>
      </View>

      {/* Chi tiết Độ ẩm */}
      <View style={[styles.financeCard, styles.envCardSpacing]}>
        <View style={styles.financeHead}>
          <View style={styles.envHeaderRow}>
            <View style={[styles.envIcon, styles.envIconTeal]}>
              <Ionicons name="water-outline" size={20} color={COLORS.teal} />
            </View>
            <View>
              <Text style={styles.financeTitle}>Độ ẩm không khí</Text>
              <Text style={styles.envSubLabel}>Bảo quản vải & chip RFID</Text>
            </View>
          </View>
          <View style={[styles.pill, styles.envPillTeal]}>
            <Text style={[styles.pillText, styles.envPillTealText]}>{humStatus}</Text>
          </View>
        </View>

        <View style={styles.envValueRow}>
          <Text style={styles.envBigValue}>
            {hum.toFixed(0)}
          </Text>
          <Text style={styles.envBigUnit}>
            %
          </Text>
          <Text style={styles.envStandardText}>
            Ngưỡng an toàn: 40% – 75%
          </Text>
        </View>

        {/* Thanh mức ẩm */}
        <View style={styles.financeBarBg}>
          <View
            style={[
              styles.financeBarFill,
              { width: `${humPercent}%` },
              hum > 75 ? styles.envBarAlert : styles.envBarCool,
            ]}
          />
        </View>
        <View style={styles.financeMeta}>
          <Text style={styles.financeMetaText}>0% (Khô)</Text>
          <Text style={styles.financeMetaText}>55% (Cân bằng)</Text>
          <Text style={styles.financeMetaText}>100% (Ẩm ướt)</Text>
        </View>
      </View>

      {/* Mẹo bảo quản kho thời trang thông minh */}
      <View style={[styles.financeCard, styles.envTipsCard]}>
        <View style={styles.envTipsHeader}>
          <Ionicons name="information-circle-outline" size={16} color={COLORS.primary} />
          <Text style={styles.envTipsTitle}>
            Tiêu chuẩn bảo quản kho thông minh
          </Text>
        </View>
        <Text style={styles.envTipsContent}>
          • Độ ẩm trên 75% dễ gây ẩm mốc quần áo và làm giảm tuổi thọ keo dán chip RFID.{'\n'}
          • Nhiệt độ trên 35°C có thể gây quá nhiệt các vi mạch IoT của cổng Barrier.{'\n'}
          • Dữ liệu DHT được ESP32 cập nhật tự động mỗi 15 giây lên hệ thống.
        </Text>
      </View>
    </View>
  );
}
