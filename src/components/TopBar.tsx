import React from 'react';
import { View, Text, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../styles/theme';
import { commonStyles as styles } from '../styles/common_style';
import { ScalePress } from '../ui/components';
import { getDateLabel } from '../utils/helpers';

type TopBarProps = {
  isConfigured: boolean;
  isSyncing: boolean;
  onSync: () => void;
  spinDeg: Animated.AnimatedInterpolation<string | number>;
  hasUnknownChip: boolean;
  lastScannedUid: string;
  onRegisterChip: (uid: string) => void;
};

export function TopBar({
  isConfigured,
  isSyncing,
  onSync,
  spinDeg,
  hasUnknownChip,
  lastScannedUid,
  onRegisterChip,
}: TopBarProps) {
  return (
    <>
      <View style={styles.topBar}>
        <View style={styles.topBarText}>
          <Text style={styles.greeting}>Hệ thống bán lẻ & an ninh RFID</Text>
          <Text style={styles.brand}>Smart Store</Text>
          <View style={styles.dateRow}>
            <Ionicons name="calendar-clear-outline" size={12} color={COLORS.inkMuted} />
            <Text style={styles.dateText}>{getDateLabel()}</Text>
            <View style={styles.dotSep} />
            <Ionicons
              name={isConfigured ? 'cloud-done-outline' : 'cloud-offline-outline'}
              size={12}
              color={isConfigured ? COLORS.sage : COLORS.inkMuted}
            />
            <Text style={styles.dateText}>{isConfigured ? 'Cloud' : 'Offline'}</Text>
          </View>
        </View>

        <ScalePress
          style={styles.iconBtn}
          onPress={onSync}
          disabled={isSyncing}
          scaleTo={0.9}
        >
          <Animated.View style={{ transform: [{ rotate: spinDeg }] }}>
            <Ionicons name="sync" size={20} color={COLORS.ink} />
          </Animated.View>
        </ScalePress>
      </View>

      {/* Banner chip mới phát hiện */}
      {hasUnknownChip && (
        <View style={styles.detectBanner}>
          <View style={styles.detectIcon}>
            <Ionicons name="hardware-chip-outline" size={18} color={COLORS.amber} />
          </View>
          <View style={styles.detectText}>
            <Text style={styles.detectTitle}>Phát hiện chip RFID mới</Text>
            <Text style={styles.detectUid}>{lastScannedUid}</Text>
          </View>
          <ScalePress style={styles.detectBtn} onPress={() => onRegisterChip(lastScannedUid)}>
            <Text style={styles.detectBtnText}>Đăng ký</Text>
            <Ionicons name="arrow-forward" size={14} color={COLORS.champagne} />
          </ScalePress>
        </View>
      )}
    </>
  );
}
