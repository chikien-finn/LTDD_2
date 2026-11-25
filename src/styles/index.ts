import { StyleSheet } from 'react-native';
export * from './theme';
export * from './common_style';
export * from './paid_style';
export * from './unpaid_style';
export * from './security_style';
export * from './environment_style';
export * from './revenue_style';
export * from './modal_style';
export * from './ui_style';

import { commonStyles } from './common_style';
import { paidStyles } from './paid_style';
import { unpaidStyles } from './unpaid_style';
import { securityStyles } from './security_style';
import { environmentStyles } from './environment_style';
import { revenueStyles } from './revenue_style';
import { modalStyles } from './modal_style';
import { uiStyles } from './ui_style';

export const styles = StyleSheet.create({
  ...commonStyles,
  ...paidStyles,
  ...unpaidStyles,
  ...securityStyles,
  ...environmentStyles,
  ...revenueStyles,
  ...modalStyles,
  ...uiStyles,
});

export default styles;
