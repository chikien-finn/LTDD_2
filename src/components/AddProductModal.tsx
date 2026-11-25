import React from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../styles/theme';
import { modalStyles as styles } from '../styles/modal_style';
import { ScalePress } from '../ui/components';
import { CATEGORY_OPTIONS, getCategoryIcon, formatCurrency, haptic } from '../utils/helpers';

type AddProductModalProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: () => void;
  newName: string;
  setNewName: (v: string) => void;
  newPrice: string;
  setNewPrice: (v: string) => void;
  newUid: string;
  setNewUid: (v: string) => void;
  newTagLabel: string;
  setNewTagLabel: (v: string) => void;
  newIcon: string;
  setNewIcon: (v: string) => void;
  lastScannedUid?: string;
  bottomInset: number;
};

export function AddProductModal({
  visible,
  onClose,
  onSubmit,
  newName,
  setNewName,
  newPrice,
  setNewPrice,
  newUid,
  setNewUid,
  newTagLabel,
  setNewTagLabel,
  newIcon,
  setNewIcon,
  lastScannedUid,
  bottomInset,
}: AddProductModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetOverlay}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(bottomInset, 16) + 8 }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHead}>
            <View style={styles.flex1}>
              <Text style={styles.sheetTitle}>Thêm món đồ mới</Text>
              <Text style={styles.sheetSub}>Gán chip RFID để theo dõi qua cổng an ninh</Text>
            </View>
            <ScalePress style={styles.sheetClose} onPress={onClose} scaleTo={0.9}>
              <Ionicons name="close" size={18} color={COLORS.inkSoft} />
            </ScalePress>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Preview */}
            <View style={styles.previewCard}>
              <View style={styles.previewIcon}>
                <Ionicons name={getCategoryIcon(newIcon)} size={26} color={COLORS.mocha} />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.previewName} numberOfLines={1}>
                  {newName.trim() || 'Tên món đồ'}
                </Text>
                <Text style={styles.previewPrice}>
                  {formatCurrency(parseInt(newPrice, 10) || 0)}
                </Text>
              </View>
              <View style={styles.previewUid}>
                <Text style={styles.previewUidText} numberOfLines={1}>
                  {newUid.trim().toUpperCase() || 'UID'}
                </Text>
              </View>
            </View>

            <Text style={styles.fieldLabel}>Phân loại mặt hàng</Text>
            <View style={styles.iconGrid}>
              {CATEGORY_OPTIONS.map((opt) => {
                const selected = newIcon === opt.key;
                return (
                  <ScalePress
                    key={opt.key}
                    style={[styles.iconChoice, selected && styles.iconChoiceSelected]}
                    onPress={() => {
                      haptic.light();
                      setNewIcon(opt.key);
                    }}
                    scaleTo={0.93}
                  >
                    <Ionicons
                      name={opt.icon}
                      size={18}
                      color={selected ? COLORS.champagne : COLORS.inkSoft}
                    />
                    <Text
                      style={[
                        styles.iconChoiceLabel,
                        selected && { color: COLORS.champagne, fontWeight: '600' },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </ScalePress>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Tên món đồ</Text>
            <View style={styles.field}>
              <Ionicons name="shirt-outline" size={18} color={COLORS.inkMuted} />
              <TextInput
                style={styles.fieldInput}
                placeholder="Ví dụ: Áo Khoác Gió Nam"
                placeholderTextColor={COLORS.inkMuted}
                value={newName}
                onChangeText={setNewName}
              />
            </View>

            <Text style={styles.fieldLabel}>Giá bán</Text>
            <View style={styles.field}>
              <Ionicons name="cash-outline" size={18} color={COLORS.inkMuted} />
              <TextInput
                style={styles.fieldInput}
                placeholder="250000"
                placeholderTextColor={COLORS.inkMuted}
                keyboardType="numeric"
                value={newPrice}
                onChangeText={(v) => setNewPrice(v.replace(/[^0-9]/g, ''))}
              />
              <Text style={styles.fieldSuffix}>VNĐ</Text>
            </View>

            <View style={styles.fieldLabelRow}>
              <Text style={[styles.fieldLabel, styles.fieldLabelNoMargin]}>Mã UID chip RFID</Text>
              {Boolean(lastScannedUid) && (
                <ScalePress style={styles.quickFill} onPress={() => setNewUid(lastScannedUid || '')}>
                  <Ionicons name="flash" size={11} color={COLORS.amber} />
                  <Text style={styles.quickFillText}>Dùng {lastScannedUid}</Text>
                </ScalePress>
              )}
            </View>
            <View style={styles.field}>
              <Ionicons name="radio-outline" size={18} color={COLORS.inkMuted} />
              <TextInput
                style={[styles.fieldInput, styles.fieldMono]}
                placeholder="A1B2C3D4"
                placeholderTextColor={COLORS.inkMuted}
                autoCapitalize="characters"
                autoCorrect={false}
                value={newUid}
                onChangeText={setNewUid}
              />
            </View>
            <Text style={styles.fieldHint}>Quẹt chip qua cổng ESP32 để tự động nhận mã.</Text>

            <Text style={styles.fieldLabel}>Nhãn móc khóa</Text>
            <View style={styles.field}>
              <Ionicons name="pricetag-outline" size={18} color={COLORS.inkMuted} />
              <TextInput
                style={styles.fieldInput}
                placeholder="Ví dụ: Móc khóa #3"
                placeholderTextColor={COLORS.inkMuted}
                value={newTagLabel}
                onChangeText={setNewTagLabel}
              />
            </View>

            <View style={styles.sheetBtns}>
              <ScalePress style={styles.btnGhost} onPress={onClose}>
                <Text style={styles.btnGhostText}>Hủy</Text>
              </ScalePress>
              <ScalePress style={styles.btnPrimaryWrap} onPress={onSubmit}>
                <LinearGradient
                  colors={[COLORS.mocha, COLORS.espresso]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.btnPrimary}
                >
                  <Ionicons name="cloud-upload-outline" size={18} color={COLORS.champagne} />
                  <Text style={styles.btnPrimaryText}>Lưu lên hệ thống</Text>
                </LinearGradient>
              </ScalePress>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
