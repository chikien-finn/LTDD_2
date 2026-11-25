import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, MONO, shadow } from './theme';
import { commonStyles } from './common_style';

export const modalStyles = StyleSheet.create({
  ...commonStyles,

  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(31, 26, 22, 0.45)',
    justifyContent: 'flex-end',
  },

  sheet: {
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '92%',
  },

  sheetHandle: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.lineStrong,
    alignSelf: 'center',
    marginBottom: 14,
  },

  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },

  sheetTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.4,
  },

  sheetSub: {
    fontSize: 12,
    color: COLORS.inkSoft,
    marginTop: 3,
  },

  sheetClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...shadow(1),
  },

  previewIcon: {
    width: 54,
    height: 54,
    borderRadius: 17,
    backgroundColor: COLORS.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
  },

  previewPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.bronze,
    marginTop: 3,
  },

  previewUid: {
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
    maxWidth: 110,
  },

  previewUidText: {
    fontSize: 11,
    fontFamily: MONO,
    fontWeight: '700',
    color: COLORS.inkSoft,
  },

  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSoft,
    marginTop: 16,
    marginBottom: 8,
    letterSpacing: 0.2,
  },

  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 8,
  },

  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    height: 50,
  },

  fieldInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.ink,
    paddingVertical: 0,
  },

  fieldMono: {
    fontFamily: MONO,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: COLORS.bronze,
  },

  fieldSuffix: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },

  fieldReadonly: {
    backgroundColor: COLORS.surfaceWarm,
  },

  fieldReadonlyText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkSoft,
  },

  autoTagBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primarySoft,
  },

  autoTagBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },

  quickFill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.amberSoft,
    borderWidth: 1,
    borderColor: COLORS.amberLine,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },

  quickFillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.amber,
    fontFamily: MONO,
  },

  theftBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  theftCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#EF4444',
    ...shadow(3),
  },

  theftHeader: {
    alignItems: 'center',
    paddingVertical: 22,
    paddingHorizontal: 16,
  },

  theftTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    textAlign: 'center',
  },

  theftBody: {
    padding: 18,
    gap: 14,
  },

  theftDismissBtn: {
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },

  fieldLabelNoMargin: {
    marginTop: 0,
    marginBottom: 0,
  }
});

export default modalStyles;
