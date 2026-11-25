import React from 'react';
import { View, Text } from 'react-native';
import { commonStyles as styles } from '../styles/common_style';

export function SectionHeader({
  title,
  subtitle,
  count,
  tone,
}: {
  title: string;
  subtitle: string;
  count?: number;
  tone?: 'rose' | 'sage';
}) {
  const isRose = tone === 'rose';
  return (
    <View style={styles.sectionHead}>
      <View style={styles.flex1}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSub}>{subtitle}</Text>
      </View>
      {typeof count === 'number' && (
        <View style={[styles.countChip, isRose ? styles.countChipRose : styles.countChipSage]}>
          <Text style={[styles.countChipText, isRose ? styles.countChipTextRose : styles.countChipTextSage]}>
            {count}
          </Text>
        </View>
      )}
    </View>
  );
}
