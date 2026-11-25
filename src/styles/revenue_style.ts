import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, MONO, shadow } from './theme';
import { commonStyles } from './common_style';

export const revenueStyles = StyleSheet.create({
  ...commonStyles,


  recentRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  resetRevBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.line,
  },

  resetRevBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSoft,
  },

});

export default revenueStyles;
