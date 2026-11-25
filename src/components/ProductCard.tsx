import React from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../firebase/databaseService';
import { COLORS } from '../styles/theme';
import { paidStyles as styles } from '../styles/paid_style';
import { ScalePress } from '../ui/components';
import { getCategoryIcon, formatCurrency } from '../utils/helpers';

export type ProductCardProps = {
  item: Product;
  mode: 'unpaid' | 'paid';
  isEditing: boolean;
  tempUid: string;
  onChangeTempUid: (v: string) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveUid: () => void;
  onPrimary: () => void;
  onSecondary: () => void;
  onDelete: () => void;
};

export function ProductCard({
  item,
  mode,
  isEditing,
  tempUid,
  onChangeTempUid,
  onStartEdit,
  onCancelEdit,
  onSaveUid,
  onPrimary,
  onSecondary,
  onDelete,
}: ProductCardProps) {
  const isPaid = mode === 'paid';

  return (
    <View style={styles.card}>
      {/* Hàng trên */}
      <View style={styles.cardTop}>
        <View style={styles.cardIcon}>
          <Ionicons
            name={getCategoryIcon(item.icon || item.category || item.name)}
            size={22}
            color={COLORS.mocha}
          />
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.cardName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.cardCategory} numberOfLines={1}>
            {item.category}
          </Text>
          <View style={styles.cardPriceRow}>
            <Text style={styles.cardPrice}>{formatCurrency(item.price)}</Text>
            <View
              style={[
                styles.pill,
                isPaid ? styles.pillPaid : styles.pillUnpaid,
              ]}
            >
              <View
                style={[styles.pillDot, isPaid ? styles.pillDotPaid : styles.pillDotUnpaid]}
              />
              <Text style={[styles.pillText, isPaid ? styles.pillTextPaid : styles.pillTextUnpaid]}>
                {isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}
              </Text>
            </View>
          </View>
        </View>
        <ScalePress style={styles.cardDelete} onPress={onDelete} scaleTo={0.88} hitSlop={8}>
          <Ionicons name="trash-outline" size={15} color={COLORS.inkMuted} />
        </ScalePress>
      </View>

      {/* Dải RFID */}
      <View style={styles.rfid}>
        <View style={styles.rfidLeft}>
          <View style={styles.rfidIcon}>
            <Ionicons name="radio-outline" size={14} color={COLORS.bronze} />
          </View>
          <Text style={styles.rfidLabel} numberOfLines={1}>
            {item.tagLabel}
          </Text>
        </View>

        {isEditing ? (
          <View style={styles.rfidEdit}>
            <TextInput
              style={styles.rfidInput}
              value={tempUid}
              onChangeText={onChangeTempUid}
              placeholder="UID HEX"
              placeholderTextColor={COLORS.inkMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              autoFocus
              onSubmitEditing={onSaveUid}
            />
            <ScalePress style={styles.rfidSave} onPress={onSaveUid} scaleTo={0.9}>
              <Ionicons name="checkmark" size={16} color={COLORS.champagne} />
            </ScalePress>
            <ScalePress style={styles.rfidCancel} onPress={onCancelEdit} scaleTo={0.9}>
              <Ionicons name="close" size={16} color={COLORS.inkSoft} />
            </ScalePress>
          </View>
        ) : (
          <Pressable
            style={styles.rfidRight}
            onPress={isPaid ? undefined : onStartEdit}
            disabled={isPaid}
            hitSlop={6}
          >
            <Text style={styles.rfidUid}>{item.tagUid}</Text>
            {!isPaid && <Ionicons name="create-outline" size={14} color={COLORS.bronze} />}
          </Pressable>
        )}
      </View>

      {/* Hành động */}
      <View style={styles.cardActions}>
        {isPaid ? (
          <>
            <ScalePress style={[styles.actionBtn, styles.actionAmber]} onPress={onPrimary}>
              <Ionicons name="arrow-undo-outline" size={15} color={COLORS.inkSoft} />
              <Text style={[styles.actionText, styles.actionTextMuted]} numberOfLines={1}>Hủy thanh toán</Text>
            </ScalePress>
            <ScalePress style={[styles.actionBtn, styles.actionSage]} onPress={onSecondary}>
              <Ionicons name="scan-outline" size={15} color={COLORS.sage} />
              <Text style={[styles.actionText, styles.actionTextSage]} numberOfLines={1}>Test qua cổng</Text>
            </ScalePress>
          </>
        ) : (
          <>
            <ScalePress style={[styles.actionBtn, styles.actionPrimary]} onPress={onPrimary}>
              <Ionicons name="card-outline" size={15} color="#FFFFFF" />
              <Text style={[styles.actionText, styles.actionTextWhite]} numberOfLines={1}>Thanh toán</Text>
            </ScalePress>
            <ScalePress style={[styles.actionBtn, styles.actionRose]} onPress={onSecondary}>
              <Ionicons name="warning-outline" size={15} color={COLORS.rose} />
              <Text style={[styles.actionText, styles.actionTextRose]} numberOfLines={1}>Test vi phạm</Text>
            </ScalePress>
          </>
        )}
      </View>
    </View>
  );
}
