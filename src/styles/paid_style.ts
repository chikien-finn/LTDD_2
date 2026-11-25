import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, MONO, shadow } from './theme';
import { commonStyles } from './common_style';

export const paidStyles = StyleSheet.create({
  ...commonStyles,

  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...shadow(2),
  },

  cardName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
    letterSpacing: -0.2,
  },

  cardPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },

  cardPrice: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.bronze,
    letterSpacing: -0.3,
  },

  cardDelete: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },

  rfid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderStyle: 'dashed',
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 14,
    gap: 8,
  },

  rfidLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },

  rfidIcon: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: COLORS.amberSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  rfidLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSoft,
    flexShrink: 1,
  },

  rfidRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  rfidUid: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
    fontFamily: MONO,
    letterSpacing: 0.5,
  },

  rfidEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    maxWidth: 210,
  },

  rfidInput: {
    flex: 1,
    height: 34,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.bronze,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 13,
    fontFamily: MONO,
    color: COLORS.ink,
    paddingVertical: 0,
  },

  rfidSave: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.espresso,
    alignItems: 'center',
    justifyContent: 'center',
  },

  rfidCancel: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },

  actionBtn: {
    height: 42,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    gap: 6,
  },

  actionPrimary: {
    flex: 1.3,
    backgroundColor: COLORS.primary,
  },

  actionRose: {
    flex: 1,
    backgroundColor: COLORS.roseSoft,
    borderWidth: 1,
    borderColor: COLORS.roseLine,
  },

  actionAmber: {
    flex: 1.3,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.line,
  },

  actionSage: {
    flex: 1,
    backgroundColor: COLORS.sageSoft,
    borderWidth: 1,
    borderColor: COLORS.sageLine,
  },

  actionText: {
    fontSize: 12,
    fontWeight: '700',
  }
});

export default paidStyles;
