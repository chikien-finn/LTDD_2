import { LayoutAnimation } from 'react-native';
import * as Haptics from 'expo-haptics';
import { IconName } from '../ui/components';

export type TabType = 'unpaid' | 'paid' | 'environment' | 'security' | 'revenue';

export const CATEGORY_OPTIONS: { key: string; icon: IconName; label: string }[] = [
  { key: 'áo', icon: 'shirt-outline', label: 'Áo' },
  { key: 'quần', icon: 'bag-handle-outline', label: 'Quần' },
  { key: 'khoác', icon: 'shirt-outline', label: 'Khoác' },
  { key: 'váy', icon: 'pricetag-outline', label: 'Váy' },
  { key: 'giày', icon: 'footsteps-outline', label: 'Giày' },
  { key: 'nón', icon: 'baseball-outline', label: 'Nón' },
  { key: 'balo', icon: 'briefcase-outline', label: 'Balo' },
  { key: 'kính', icon: 'glasses-outline', label: 'Kính' },
];

export const getCategoryIcon = (iconOrCat: string): IconName => {
  const s = (iconOrCat || '').toLowerCase();
  if (s.includes('áo') || s.includes('shirt') || s.includes('👕')) return 'shirt-outline';
  if (s.includes('quần') || s.includes('jean') || s.includes('pants') || s.includes('👖')) return 'bag-handle-outline';
  if (s.includes('khoác') || s.includes('jacket') || s.includes('🧥')) return 'shirt-outline';
  if (s.includes('váy') || s.includes('đầm') || s.includes('dress') || s.includes('👗')) return 'pricetag-outline';
  if (s.includes('giày') || s.includes('dép') || s.includes('shoes') || s.includes('👟')) return 'footsteps-outline';
  if (s.includes('nón') || s.includes('mũ') || s.includes('hat') || s.includes('🧢')) return 'baseball-outline';
  if (s.includes('balo') || s.includes('cặp') || s.includes('bag') || s.includes('🎒')) return 'briefcase-outline';
  if (s.includes('kính') || s.includes('glasses') || s.includes('🕶️')) return 'glasses-outline';
  return 'pricetag-outline';
};

export const formatCurrency = (val: number) => (val || 0).toLocaleString('vi-VN') + ' đ';

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export const haptic = {
  light: () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  success: () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  warning: () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  },
  error: () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  },
};

export const animateLayout = () =>
  LayoutAnimation.configureNext(LayoutAnimation.create(200, 'easeInEaseOut', 'opacity'));

export const getDateLabel = () => {
  const d = new Date();
  const days = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const dd = d.getDate().toString().padStart(2, '0');
  const mm = (d.getMonth() + 1).toString().padStart(2, '0');
  return `${days[d.getDay()]}, ${dd}/${mm}/${d.getFullYear()}`;
};

export const formatLogTime = (time: string) =>
  time && time.includes('s') && !time.includes(':') ? `${time} trước` : time;
