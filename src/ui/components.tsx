import React, { useEffect, useRef } from 'react'; // Nạp React và 2 hook: useEffect (chạy tác vụ phụ), useRef (giữ giá trị không reset khi render lại)
import {
  Animated, // Thư viện tạo hiệu ứng chuyển động mượt
  Pressable, // Component bắt sự kiện chạm
  PressableProps, // Kiểu Props mặc định của Pressable (object)
  StyleProp, // Kiểu style linh hoạt (có thể là object, mảng, false, undefined)
  Text, // Hiển thị chữ
  View, // Khung chứa
  ViewStyle, // Kiểu object style dành cho View
} from 'react-native';
import { Ionicons } from '@expo/vector-icons'; // Bộ icon Ionicons
import { COLORS } from '../styles/theme'; // Bảng màu COLORS (object)
import { uiStyles as styles } from '../styles/ui_style'; // Style UI dùng chung

// Trích xuất kiểu của prop 'name' từ component Ionicons (tập hợp tất cả tên icon hợp lệ dạng string)
export type IconName = React.ComponentProps<typeof Ionicons>['name'];

/* ------------------------------------------------------------------ */
/* ScalePress – nút bấm co giãn mượt khi chạm                          */
/* ------------------------------------------------------------------ */
// Bọc Pressable bằng Animated để Pressable nhận được giá trị động (Animated.Value) trong style
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Omit bỏ 'style' & 'children' cũ của PressableProps, rồi '&' nối thêm 3 prop mới
type ScalePressProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>; // Style truyền vào (object hoặc mảng style)
  scaleTo?: number; // Tỉ lệ thu nhỏ khi nhấn (number, mặc định 0.98)
  children?: React.ReactNode; // Nội dung con bên trong nút (JSX/text)
};

export function ScalePress({
  style,
  scaleTo = 0.98, // Mặc định thu nhỏ 98% khi nhấn
  children,
  onPressIn,
  onPressOut,
  disabled,
  ...rest // Spread (...): gom toàn bộ props còn lại (onPress, hitSlop...) vào object rest
}: ScalePressProps) {
  // useRef giữ nguyên đối tượng Animated.Value(1) qua mọi lần re-render
  const scale = useRef(new Animated.Value(1)).current;

  // Hàm chạy animation biến đổi scale tới giá trị value (number) trong 100ms
  const animateTo = (value: number) =>
    Animated.timing(scale, {
      toValue: value, // Đích đến (number)
      duration: 100, // Thời gian 100ms (number)
      useNativeDriver: true, // Chạy trên luồng native cho mượt 60fps (boolean)
    }).start();

  return (
    <AnimatedPressable
      {...rest} // Trải toàn bộ props còn lại (onPress, hitSlop...) xuống AnimatedPressable
      disabled={disabled} // Khóa nút nếu disabled = true (boolean)
      onPressIn={(e) => {
        animateTo(scaleTo); // Khi ngón tay nhấn xuống -> thu nhỏ về scaleTo
        onPressIn?.(e); // ?. chỉ gọi onPressIn nếu prop này có được truyền vào
      }}
      onPressOut={(e) => {
        animateTo(1); // Khi thả tay ra -> phóng lại kích thước gốc 1
        onPressOut?.(e); // ?. gọi an toàn onPressOut nếu có
      }}
      // Mảng style: áp dụng style truyền vào + hiệu ứng scale + làm mờ nếu disabled=true (&&)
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
  // Biến động pulse chạy từ 0 -> 1 để tạo hiệu ứng tỏa sóng
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animated.loop lặp vô hạn hiệu ứng tăng pulse từ 0 lên 1 mỗi 2000ms
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 2000, useNativeDriver: true })
    );
    loop.start(); // Bắt đầu chạy vòng lặp
    return () => loop.stop(); // Cleanup: dừng animation khi component bị gỡ khỏi màn hình
  }, [pulse]);

  // interpolate ánh xạ pulse [0..1] sang độ phóng to [1..1.8] và độ mờ [0.35..0]
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.8] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Lớp sóng tỏa ra ở phía dưới (position: 'absolute') */}
      <Animated.View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2, // Chia đôi kích thước để tạo hình tròn
          backgroundColor: color,
          opacity,
          transform: [{ scale }],
        }}
      />
      {/* Chấm tròn đặc cố định ở tâm */}
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* ProgressBar                                                          */
/* ------------------------------------------------------------------ */
export function ProgressBar({ value, color }: { value: number; color: string }) {
  // Math.max/Math.min kẹp chặt value (number) nằm trong đoạn [0, 1]
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={styles.track}>
      {/* Template literal `${pct * 100}%` đổi số thành chuỗi phần trăm (string) cho width */}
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
  icon: IconName; // Tên icon hợp lệ của Ionicons (string)
  title: string; // Tiêu đề (string)
  desc: string; // Mô tả chi tiết (string)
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
export type ToastType = 'success' | 'error' | 'info'; // Union type: 3 loại thông báo
export type ToastData = {
  id: number; // Mã định danh duy nhất (thường là Date.now(), kiểu number)
  type: ToastType; // Loại thông báo ('success' | 'error' | 'info')
  title: string; // Tiêu đề ngắn (string)
  message?: string; // Optional (?): nội dung phụ (string | undefined)
  onPress?: () => void; // Optional (?): hàm chạy khi bấm vào Toast (void)
};

// Record<K, V> tạo bảng tra cứu (object) ánh xạ từng ToastType sang icon, màu và style tương ứng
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
  toast: ToastData | null; // Dữ liệu toast (object hoặc null khi đang ẩn)
  top: number; // Khoảng cách từ đỉnh màn hình (number)
  onHide: () => void; // Callback ẩn toast (void)
}) {
  // Giá trị động 0 (ẩn trên cùng) <-> 1 (hiện xuống)
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return; // !toast: nếu toast là null thì thoát sớm, không chạy hiệu ứng
    anim.setValue(0); // Reset vị trí về 0 trước khi trượt xuống
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 0 }).start();
    // Hẹn giờ 2800ms (2.8 giây) rồi chạy animation trượt lên ẩn đi và gọi onHide()
    const timer = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: 220, useNativeDriver: true }).start(
        ({ finished }) => {
          if (finished) onHide(); // Chỉ gọi onHide nếu animation kết thúc trọn vẹn
        }
      );
    }, 2800);
    return () => clearTimeout(timer); // Dọn timer cũ nếu có toast mới xuất hiện đè lên
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast?.id]); // Chỉ chạy lại effect khi toast?.id thay đổi

  if (!toast) return null; // Nếu không có toast -> không render gì (trả về null)

  const cfg = TOAST_CFG[toast.type]; // Lấy cấu hình { icon, color, iconStyle } từ bảng TOAST_CFG
  // Ánh xạ anim [0..1] sang tọa độ Y [-140..0] và độ mờ [0..1]
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [-140, 0] });
  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' });

  return (
    <AnimatedPressable
      // ? : nếu có onPress thì cho phép bấm ('auto'), không thì chạm xuyên qua ('none')
      pointerEvents={toast.onPress ? 'auto' : 'none'}
      onPress={
        // ? : có onPress thì bọc hàm gọi toast.onPress?.() rồi ẩn toast; không thì undefined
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
        {/* ? : chỉ render Text message nếu toast.message có nội dung, ngược lại trả về null */}
        {toast.message ? (
          <Text style={styles.toastMsg} numberOfLines={2}>
            {toast.message}
          </Text>
        ) : null}
      </View>
      {/* ? : chỉ hiện mũi tên '>' nếu toast bấm vào được (có onPress) */}
      {toast.onPress ? (
        <Ionicons name="chevron-forward" size={16} color={COLORS.inkMuted} />
      ) : null}
    </AnimatedPressable>
  );
}
