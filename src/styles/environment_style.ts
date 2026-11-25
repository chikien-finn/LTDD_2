import { StyleSheet } from 'react-native';
import { COLORS, RADIUS, MONO, shadow } from './theme';
import { commonStyles } from './common_style';

export const environmentStyles = StyleSheet.create({
  ...commonStyles,

  envIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  envHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  envSubLabel: {
    fontSize: 11,
    color: COLORS.inkMuted,
  },

  envIconAmber: {
    backgroundColor: COLORS.amberSoft,
  },

  envIconTeal: {
    backgroundColor: COLORS.tealSoft,
  },

  envPillAmber: {
    backgroundColor: COLORS.amberSoft,
  },

  envPillAmberText: {
    color: COLORS.amber,
    fontWeight: '700',
  },

  envPillTeal: {
    backgroundColor: COLORS.tealSoft,
  },

  envPillTealText: {
    color: COLORS.teal,
    fontWeight: '700',
  },

  envValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 12,
    marginBottom: 8,
  },

  envBigValue: {
    fontSize: 36,
    fontWeight: '900',
    color: COLORS.ink,
  },

  envBigUnit: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.inkMuted,
    marginLeft: 4,
  },

  envStandardText: {
    fontSize: 12,
    color: COLORS.inkSoft,
    marginLeft: 'auto',
  },

  envCardSpacing: {
    marginTop: 14,
  },

  envTipsCard: {
    marginTop: 14,
    backgroundColor: COLORS.surfaceWarm,
  },

  envTipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },

  envTipsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },

  envTipsContent: {
    fontSize: 12,
    color: COLORS.inkSoft,
    lineHeight: 18,
  },

  envBarWarm: {
    backgroundColor: COLORS.amber,
  },

  envBarCool: {
    backgroundColor: COLORS.teal,
  },

  envBarAlert: {
    backgroundColor: COLORS.rose,
  },

  envSysBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 12,
  },

  envSysChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: RADIUS.pill,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },

  envSysDotOn: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.sage,
  },

  envSysDotOff: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.rose,
  },

  envSysText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkSoft,
  },

  envSysStatusOn: {
    color: COLORS.sage,
    fontWeight: '700',
  },

  envSysStatusOff: {
    color: COLORS.rose,
    fontWeight: '700',
  },

});

export default environmentStyles;
