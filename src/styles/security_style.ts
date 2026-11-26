import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, MONO, shadow } from './theme';
import { commonStyles } from './common_style';

export const securityStyles = StyleSheet.create({
  ...commonStyles,

  gateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...shadow(1),
  },

  gateIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  gateInfo: {
    flex: 1,
  },

  gateMsg: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 6,
    lineHeight: 20,
  },

  gateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },

  gateUid: {
    fontSize: 12,
    fontFamily: MONO,
    fontWeight: '700',
    color: COLORS.inkSoft,
  },

  gateTime: {
    fontSize: 11,
    color: COLORS.inkMuted,
    flexShrink: 1,
  },

  mqttCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginTop: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...shadow(1),
  },

  mqttHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },

  mqttHeadIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  mqttTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
  },

  mqttSub: {
    fontSize: 11,
    color: COLORS.inkMuted,
    marginTop: 1,
  },

  mqttBtns: {
    flexDirection: 'row',
    gap: 12,
  },

  mqttBtn: {
    flex: 1,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  mqttBtnOpen: {
    backgroundColor: COLORS.sage,
  },

  mqttBtnClose: {
    backgroundColor: COLORS.mocha,
  },

  mqttBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  logHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 12,
  },

  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },

  clearBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSoft,
  },

  tlRow: {
    flexDirection: 'row',
    gap: 12,
  },

  tlRail: {
    width: 22,
    alignItems: 'center',
  },

  tlDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    borderWidth: 3,
    borderColor: COLORS.bg,
  },

  tlLine: {
    flex: 1,
    width: 2,
    backgroundColor: COLORS.lineStrong,
    marginTop: 2,
    borderRadius: 1,
  },

  tlCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.line,
  },

  tlCardUnread: {
    backgroundColor: COLORS.sand,
    borderColor: COLORS.lineStrong,
    borderWidth: 1.5,
  },

  tlCardUnreadAlert: {
    backgroundColor: '#FFF3E0',
    borderColor: '#F2B880',
    borderWidth: 1.5,
  },

  tlCardRead: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.line,
    opacity: 0.72,
  },

  tlUnreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },

  tlStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  tlTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  tlStatus: {
    fontSize: 12,
    fontWeight: '800',
  },

  tlTime: {
    fontSize: 11,
    color: COLORS.inkMuted,
    flexShrink: 1,
  },

  tlProduct: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 4,
  },

  tlMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },

  tlUid: {
    fontSize: 11,
    fontFamily: MONO,
    color: COLORS.inkSoft,
  },

  tlMsg: {
    fontSize: 12,
    color: COLORS.inkSoft,
    marginTop: 6,
    lineHeight: 17,
  },

  moreLogs: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.inkMuted,
    marginTop: 4,
  },

  gateIconAlert: {
    backgroundColor: COLORS.roseSoft,
  },

  gateIconPass: {
    backgroundColor: COLORS.sageSoft,
  },

  gateIconReady: {
    backgroundColor: COLORS.primarySoft,
  },

  gatePillAlert: {
    backgroundColor: COLORS.roseSoft,
    alignSelf: 'flex-start',
  },

  gatePillPass: {
    backgroundColor: COLORS.sageSoft,
    alignSelf: 'flex-start',
  },

  gatePillReady: {
    backgroundColor: COLORS.primarySoft,
    alignSelf: 'flex-start',
  },

  gatePillTextAlert: {
    color: COLORS.rose,
    fontWeight: '700',
  },

  gatePillTextPass: {
    color: COLORS.sage,
    fontWeight: '700',
  },

  gatePillTextReady: {
    color: COLORS.primary,
    fontWeight: '700',
  },

  tlDotAlert: {
    backgroundColor: COLORS.rose,
  },

  tlDotPass: {
    backgroundColor: COLORS.sage,
  },

  tlStatusAlert: {
    color: COLORS.rose,
  },

  tlStatusPass: {
    color: COLORS.sage,
  },

  logActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  refreshBtn: {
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

  refreshBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSoft,
  },

  paginationWrap: {
    marginTop: 16,
    marginBottom: 24,
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    gap: 10,
    ...shadow(1),
  },

  paginationMeta: {
    alignItems: 'center',
  },

  paginationMetaText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },

  paginationControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    width: '100%',
  },

  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.line,
  },

  pageBtnNav: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.line,
  },

  pageBtnDisabled: {
    opacity: 0.35,
    backgroundColor: COLORS.sand,
  },

  pageBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },

  pageBtnTextDisabled: {
    color: COLORS.inkMuted,
  },

  pageBadge: {
    height: 36,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primarySoft,
  },

  pageBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },

  pageLoadingBox: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },

  pageLoadingText: {
    fontSize: 13,
    color: COLORS.inkSoft,
    fontWeight: '500',
  }
});

export default securityStyles;
