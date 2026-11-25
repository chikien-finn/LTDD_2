import { StyleSheet } from 'react-native';
import { paidStyles } from './paid_style';

export const unpaidStyles = StyleSheet.create({
  ...paidStyles,
});

export default unpaidStyles;
