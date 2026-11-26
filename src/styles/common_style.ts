import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, MONO, shadow } from './theme';

export const commonStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },

  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    marginTop: 4,
  },

  topBarText: {
    flex: 1,
    marginRight: 12,
  },

  greeting: {
    fontSize: 13,
    color: COLORS.inkSoft,
    fontWeight: '500',
  },

  brand: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.ink,
    letterSpacing: -0.2,
    marginTop: 2,
  },

  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },

  dateText: {
    fontSize: 12,
    color: COLORS.inkMuted,
    fontWeight: '500',
  },

  iconBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow(1),
  },

  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  heroLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  heroLabel: {
    fontSize: 12,
    color: COLORS.champagne,
    fontWeight: '600',
    letterSpacing: 0.3,
  },

  heroStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },

  heroStatusText: {
    fontSize: 11,
    color: '#F5EFE6',
    fontWeight: '600',
  },

  heroAmount: {
    fontSize: 34,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.8,
    marginTop: 14,
  },

  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 16,
  },

  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  envRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },

  envCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...shadow(1),
  },

  envHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },

  envStatus: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkSoft,
  },

  envValue: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.5,
  },

  envUnit: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },

  envLabel: {
    fontSize: 12,
    color: COLORS.inkMuted,
    marginTop: 2,
    marginBottom: 10,
  },

  detectText: {
    flex: 1,
    marginRight: 10,
  },

  detectUid: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
    fontFamily: MONO,
    marginTop: 2,
  },

  detectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.espresso,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
  },

  detectBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  detectCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.sandDeep,
  },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: 16,
    height: 48,
    marginTop: 16,
    ...shadow(1),
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.ink,
    paddingVertical: 0,
  },

  searchSuggestionsBox: {
    marginTop: 6,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    overflow: 'hidden',
    ...shadow(2),
  },

  searchSuggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },

  searchSuggestionIcon: {
    fontSize: 18,
  },

  searchSuggestionTextWrap: {
    flex: 1,
  },

  searchSuggestionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.ink,
  },

  searchSuggestionSub: {
    fontSize: 11,
    color: COLORS.inkMuted,
    marginTop: 1,
  },

  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.3,
  },

  sectionSub: {
    fontSize: 12,
    color: COLORS.inkSoft,
    marginTop: 3,
  },

  countChip: {
    minWidth: 34,
    height: 30,
    borderRadius: 15,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  countChipText: {
    fontSize: 13,
    fontWeight: '800',
  },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },

  pillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },

  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },

  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  cardInfo: {
    flex: 1,
    marginRight: 8,
  },

  cardCategory: {
    fontSize: 12,
    color: COLORS.inkMuted,
    marginTop: 2,
  },

  bottomNav: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    paddingTop: 8,
    ...shadow(2),
  },

  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
  },

  tabIconWrap: {
    width: 28,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tabBadge: {
    position: 'absolute',
    top: -3,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tabBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },

  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },

  tabLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },

  floatingFab: {
    position: 'absolute',
    right: 18,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow(3),
  },

  fieldHint: {
    fontSize: 11,
    color: COLORS.inkMuted,
    marginTop: 6,
  },

  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  iconChoice: {
    width: '22.6%',
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },

  iconChoiceSelected: {
    borderColor: COLORS.espresso,
    backgroundColor: COLORS.espresso,
  },

  iconChoiceLabel: {
    fontSize: 11,
    color: COLORS.inkSoft,
    fontWeight: '500',
  },

  sheetBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 24,
    marginBottom: 4,
  },

  btnGhost: {
    flex: 1,
    height: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },

  btnGhostText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkSoft,
  },

  btnPrimaryWrap: {
    flex: 2,
    height: 52,
    borderRadius: RADIUS.md,
    ...shadow(2),
  },

  btnPrimary: {
    flex: 1,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  btnPrimaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  financePercent: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
  },

  financeMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },

  financeMetaText: {
    fontSize: 12,
    color: COLORS.inkSoft,
  },

  recentHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 10,
  },

  recentCount: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },

  receiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.line,
  },

  receiptIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  receiptInfo: {
    flex: 1,
  },

  receiptName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },

  receiptUid: {
    fontSize: 11,
    fontFamily: MONO,
    color: COLORS.inkMuted,
    marginTop: 2,
  },

  receiptRight: {
    alignItems: 'flex-end',
  },

  receiptPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.sage,
  },

  receiptStatus: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkMuted,
    marginTop: 2,
  },

  theftIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },

  theftSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginTop: 4,
    fontWeight: '500',
  },

  theftInfoBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#FECACA',
    borderRadius: RADIUS.lg,
    padding: 14,
    gap: 8,
  },

  theftInfoHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },

  theftProdName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: '#991B1B',
  },

  theftProdPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1E293B',
  },

  theftMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flexWrap: 'wrap',
  },

  theftMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  theftMetaText: {
    fontSize: 12,
    fontFamily: MONO,
    color: COLORS.inkSoft,
    fontWeight: '600',
  },

  theftStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    gap: 6,
    marginTop: 2,
  },

  theftStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },

  theftStatusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#DC2626',
    letterSpacing: 0.3,
  },

  theftSecurityBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 8,
  },

  theftSecurityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  theftSecurityText: {
    fontSize: 12,
    color: COLORS.inkSoft,
    flex: 1,
  },

  theftSecurityAlert: {
    fontWeight: '700',
    color: COLORS.rose,
  },

  theftSecurityStrong: {
    fontWeight: '700',
    color: COLORS.ink,
  },

  theftActionCol: {
    gap: 10,
    marginTop: 4,
  },

  theftPayBtnWrap: {
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    ...shadow(2),
  },

  theftPayBtn: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  theftPayBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  theftDismissBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.inkSoft,
  },

  flex1: {
    flex: 1,
  },

  textSageBold: {
    color: COLORS.sage,
    fontWeight: '700',
  },

  textInkBold: {
    color: COLORS.ink,
    fontWeight: '700',
  },

  statValueGood: {
    color: COLORS.sage,
  },

  statValueWarning: {
    color: COLORS.rose,
  },

  countChipRose: {
    backgroundColor: COLORS.roseSoft,
  },

  countChipSage: {
    backgroundColor: COLORS.sageSoft,
  },

  countChipTextRose: {
    color: COLORS.rose,
  },

  countChipTextSage: {
    color: COLORS.sage,
  },

  hero: {
    borderRadius: RADIUS.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(226, 200, 147, 0.22)',
    overflow: 'hidden',
    ...shadow(3),
  },

  heroSub: {
    fontSize: 12,
    color: 'rgba(245,239,230,0.7)',
    marginTop: 4,
  },

  detectBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.amberSoft,
    borderWidth: 1,
    borderColor: COLORS.amberLine,
    borderRadius: RADIUS.lg,
    padding: 12,
    marginTop: 14,
  },

  detectIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  detectTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.amber,
  },

  pillPaid: {
    backgroundColor: COLORS.sageSoft,
  },

  pillUnpaid: {
    backgroundColor: COLORS.roseSoft,
  },

  pillDotPaid: {
    backgroundColor: COLORS.sage,
  },

  pillDotUnpaid: {
    backgroundColor: COLORS.rose,
  },

  pillTextPaid: {
    color: COLORS.sage,
  },

  pillTextUnpaid: {
    color: COLORS.rose,
  },

  actionTextMuted: {
    color: COLORS.inkSoft,
  },

  actionTextSage: {
    color: COLORS.sage,
  },

  actionTextWhite: {
    color: '#FFFFFF',
  },

  actionTextRose: {
    color: COLORS.rose,
  },

  dotSep: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.lineStrong,
    marginHorizontal: 4,
  },

  heroStat: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },

  heroStatValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  heroStatLabel: {
    fontSize: 11,
    color: 'rgba(245,239,230,0.6)',
    marginTop: 3,
  },

  heroStatSep: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },

  financeCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginTop: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...shadow(1),
  },

  financeHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },

  financeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },

  financeBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.sand,
    overflow: 'hidden',
  },

  financeBarFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },

  heroStatValueAlert: {
    color: '#F3A497',
  }
});

export default commonStyles;
