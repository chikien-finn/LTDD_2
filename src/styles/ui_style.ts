import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, MONO, shadow } from './theme';
import { commonStyles } from './common_style';

export const uiStyles = StyleSheet.create({
  ...commonStyles,

  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.sand,
    overflow: 'hidden',
  },

  fill: {
    height: '100%',
    borderRadius: 3,
  },

  empty: {
    alignItems: 'center',
    paddingVertical: 34,
    paddingHorizontal: 24,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.line,
  },

  emptyRing: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 6,
  },

  emptyDesc: {
    fontSize: 13,
    color: COLORS.inkSoft,
    textAlign: 'center',
    lineHeight: 19,
  },

  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 100,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...shadow(3),
  },

  toastIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  toastIconAlert: {
    backgroundColor: COLORS.roseSoft,
  },

  toastIconSuccess: {
    backgroundColor: COLORS.sageSoft,
  },

  toastIconWarn: {
    backgroundColor: COLORS.amberSoft,
  },

  toastIconInfo: {
    backgroundColor: COLORS.primarySoft,
  },

  toastTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },

  toastMsg: {
    fontSize: 12,
    color: COLORS.inkSoft,
    marginTop: 2,
    lineHeight: 17,
  },

  disabledOpacity: {
    opacity: 0.55,
  }
});

export default uiStyles;
