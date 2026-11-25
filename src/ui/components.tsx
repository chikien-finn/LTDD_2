import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  PressableProps,
  StyleProp,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../styles/theme';
import { uiStyles as styles } from '../styles/ui_style';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

/* ------------------------------------------------------------------ */
/* ScalePress – nút bấm co giãn mượt khi chạm                          */
/* ------------------------------------------------------------------ */
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type ScalePressProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  children?: React.ReactNode;
};

export function ScalePress({
  style,
  scaleTo = 0.98,
  children,
  onPressIn,
  onPressOut,
  disabled,
  ...rest
}: ScalePressProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (value: number) =>
    Animated.timing(scale, {
      toValue: value,
      duration: 100,
      useNativeDriver: true,
    }).start();

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        animateTo(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        animateTo(1);
        onPressOut?.(e);
      }}
      style={[style, { transform: [{ scale }] }, disabled && styles.disabledOpacity]}
    >
      {children}
    </AnimatedPressable>
  );
}

/* ------------------------------------------------------------------ */
/* PulseDot – chấm trạng thái kết nối nhẹ nhàng                       */
/* ------------------------------------------------------------------ */
export function PulseDot({ color, size = 8 }: { color: string; size?: number }) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 2000, useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.8] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity,
          transform: [{ scale }],
        }}
      />
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* ProgressBar                                                          */
/* ------------------------------------------------------------------ */
export function ProgressBar({ value, color }: { value: number; color: string }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* EmptyState                                                           */
/* ------------------------------------------------------------------ */
export function EmptyState({
  icon,
  title,
  desc,
}: {
  icon: IconName;
  title: string;
  desc: string;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyRing}>
        <View style={styles.emptyIcon}>
          <Ionicons name={icon} size={28} color={COLORS.bronze} />
        </View>
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDesc}>{desc}</Text>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Toast – thông báo nổi thay cho Alert                                */
/* ------------------------------------------------------------------ */
export type ToastType = 'success' | 'error' | 'info';
export type ToastData = {
  id: number;
  type: ToastType;
  title: string;
  message?: string;
  onPress?: () => void;
};

const TOAST_CFG: Record<ToastType, { icon: IconName; color: string; iconStyle: object }> = {
  success: { icon: 'checkmark-circle', color: COLORS.sage, iconStyle: styles.toastIconSuccess },
  error: { icon: 'alert-circle', color: COLORS.rose, iconStyle: styles.toastIconAlert },
  info: { icon: 'information-circle', color: COLORS.bronze, iconStyle: styles.toastIconInfo },
};

export function Toast({
  toast,
  top,
  onHide,
}: {
  toast: ToastData | null;
  top: number;
  onHide: () => void;
}) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return;
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 0 }).start();
    const timer = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: 220, useNativeDriver: true }).start(
        ({ finished }) => {
          if (finished) onHide();
        }
      );
    }, 2800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast?.id]);

  if (!toast) return null;

  const cfg = TOAST_CFG[toast.type];
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [-140, 0] });
  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' });

  return (
    <AnimatedPressable
      pointerEvents={toast.onPress ? 'auto' : 'none'}
      onPress={
        toast.onPress
          ? () => {
              toast.onPress?.();
              onHide();
            }
          : undefined
      }
      style={[styles.toast, { top, opacity, transform: [{ translateY }] }]}
    >
      <View style={[styles.toastIcon, cfg.iconStyle]}>
        <Ionicons name={cfg.icon} size={22} color={cfg.color} />
      </View>
      <View style={styles.flex1}>
        <Text style={styles.toastTitle} numberOfLines={1}>
          {toast.title}
        </Text>
        {toast.message ? (
          <Text style={styles.toastMsg} numberOfLines={2}>
            {toast.message}
          </Text>
        ) : null}
      </View>
      {toast.onPress ? (
        <Ionicons name="chevron-forward" size={16} color={COLORS.inkMuted} />
      ) : null}
    </AnimatedPressable>
  );
}
