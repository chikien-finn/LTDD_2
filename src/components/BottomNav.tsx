import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../styles/theme';
import { commonStyles as styles } from '../styles/common_style';
import { ScalePress, IconName } from '../ui/components';
import { TabType } from '../utils/helpers';

export type TabItem = {
  key: TabType;
  label: string;
  icon: IconName;
  iconActive: IconName;
  count: number;
};

type BottomNavProps = {
  tabs: TabItem[];
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
  bottomInset: number;
  onOpenAddModal: () => void;
};

export function BottomNav({
  tabs,
  activeTab,
  onChangeTab,
  bottomInset,
  onOpenAddModal,
}: BottomNavProps) {
  const bottomPadding = Math.max(bottomInset, 10);

  return (
    <>
      <View style={[styles.bottomNav, { paddingBottom: bottomPadding }]}>
        {tabs.map((t) => {
          const active = activeTab === t.key;
          return (
            <ScalePress
              key={t.key}
              onPress={() => onChangeTab(t.key)}
              style={styles.tabBtn}
              scaleTo={0.94}
            >
              <View style={styles.tabIconWrap}>
                <Ionicons
                  name={active ? t.iconActive : t.icon}
                  size={22}
                  color={active ? COLORS.primary : COLORS.inkMuted}
                />
                {t.count > 0 ? (
                  <View
                    style={[
                      styles.tabBadge,
                      t.key === 'security' && { backgroundColor: COLORS.rose },
                    ]}
                  >
                    <Text style={styles.tabBadgeText}>{t.count > 99 ? '99+' : t.count}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]} numberOfLines={1}>
                {t.label}
              </Text>
            </ScalePress>
          );
        })}
      </View>

      {/* Floating Action Button (+) */}
      {(activeTab === 'unpaid' || activeTab === 'paid') && (
        <ScalePress
          style={[styles.floatingFab, { bottom: bottomPadding + 68 }]}
          onPress={onOpenAddModal}
          scaleTo={0.9}
        >
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </ScalePress>
      )}
    </>
  );
}
