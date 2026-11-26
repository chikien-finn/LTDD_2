import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, PanResponder, Pressable } from 'react-native';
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
  onDismissUnknownChip: () => void;
};

export function TopBar({
  isConfigured,
  isSyncing,
  onSync,
  spinDeg,
  hasUnknownChip,
  lastScannedUid,
  onRegisterChip,
  onDismissUnknownChip,
}: TopBarProps) {
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const onDismissRef = useRef(onDismissUnknownChip);
  onDismissRef.current = onDismissUnknownChip;

  useEffect(() => {
    if (hasUnknownChip) {
      pan.setValue({ x: 0, y: 0 });
      opacity.setValue(1);
    }
  }, [hasUnknownChip, lastScannedUid, pan, opacity]);

  const dismissWithAnim = (toX: number, toY: number) => {
    Animated.parallel([
      Animated.timing(pan, {
        toValue: { x: toX, y: toY },
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onDismissRef.current();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 8 || g.dy < -8,
      onPanResponderMove: (_, g) => {
        // Cho phép lướt ngang trái/phải hoặc lướt lên
        pan.setValue({
          x: g.dx,
          y: g.dy < 0 ? g.dy : 0,
        });
      },
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) > 65 || Math.abs(g.vx) > 0.5) {
          dismissWithAnim(g.dx >= 0 ? 320 : -320, 0);
        } else if (g.dy < -30 || g.vy < -0.5) {
          dismissWithAnim(0, -120);
        } else {
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: true,
            friction: 7,
          }).start();
        }
      },
    })
  ).current;

  return (
    <>
      <View style={styles.topBar}>
        <View style={styles.topBarText}>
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

      {/* Banner chip mới phát hiện (hỗ trợ bấm tắt hoặc lướt ngang / lướt lên để tắt) */}
      {hasUnknownChip && (
        <Animated.View
          style={[
            styles.detectBanner,
            {
              opacity,
              transform: [{ translateX: pan.x }, { translateY: pan.y }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          <View style={styles.detectIcon}>
            <Ionicons name="hardware-chip-outline" size={18} color={COLORS.amber} />
          </View>
          <View style={styles.detectText}>
            <Text style={styles.detectTitle}>Phát hiện chip RFID mới</Text>
            <Text style={styles.detectUid}>Thẻ chưa được xử lý • Vuốt để tắt</Text>
          </View>
          <ScalePress style={styles.detectBtn} onPress={() => onRegisterChip(lastScannedUid)}>
            <Text style={styles.detectBtnText}>Đăng ký</Text>
            <Ionicons name="arrow-forward" size={14} color={COLORS.champagne} />
          </ScalePress>
          <Pressable
            style={styles.detectCloseBtn}
            onPress={() => dismissWithAnim(0, -100)}
            hitSlop={8}
          >
            <Ionicons name="close" size={15} color={COLORS.inkMuted} />
          </Pressable>
        </Animated.View>
      )}
    </>
  );
}
