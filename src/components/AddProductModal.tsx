import React from 'react'; // Nạp React để dùng JSX
import {
  View, // Khung chứa cơ bản
  Text, // Hiển thị chữ
  Modal, // Cửa sổ nổi đè lên màn hình
  ScrollView, // Vùng cuộn dọc
  TextInput, // Ô nhập văn bản
  KeyboardAvoidingView, // Tự đẩy giao diện lên khi bàn phím ảo bật
  Platform, // Lấy thông tin hệ điều hành ('ios' | 'android' | 'web')
  Pressable, // Vùng có thể bấm chạm
  StyleSheet, // Dùng StyleSheet.absoluteFill để phủ kín nền
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient'; // Tạo nền chuyển sắc màu
import { Ionicons } from '@expo/vector-icons'; // Bộ icon Ionicons
import { COLORS } from '../styles/theme'; // Bảng màu COLORS (object)
import { modalStyles as styles } from '../styles/modal_style'; // Style modal, đặt bí danh styles
import { ScalePress } from '../ui/components'; // Nút bấm co giãn mượt
import { CATEGORY_OPTIONS, getCategoryIcon, formatCurrency, haptic } from '../utils/helpers'; // Danh sách phân loại & hàm tiện ích

// Kiểu object Props truyền vào AddProductModal
type AddProductModalProps = {
  visible: boolean; // Bật/tắt modal (boolean: true/false)
  isEditMode?: boolean; // Optional (?): true là Sửa, false là Thêm mới (boolean)
  onClose: () => void; // Callback đóng modal (void)
  onSubmit: () => void; // Callback bấm nút Lưu (void)
  newName: string; // Giá trị ô tên món đồ (string)
  setNewName: (v: string) => void; // Hàm cập nhật newName (nhận string, trả về void)
  newPrice: string; // Giá trị ô giá tiền dạng chuỗi để gắn TextInput (string)
  setNewPrice: (v: string) => void; // Hàm cập nhật newPrice
  newUid: string; // Mã UID thẻ RFID (string)
  setNewUid: (v: string) => void; // Hàm cập nhật newUid
  newTagLabel: string; // Nhãn móc khóa VD: "Móc khóa #1" (string)
  setNewTagLabel: (v: string) => void; // Hàm cập nhật newTagLabel
  newIcon: string; // Key phân loại/icon đang chọn (string)
  setNewIcon: (v: string) => void; // Hàm cập nhật newIcon
  lastScannedUid?: string; // Optional (?): UID vừa quét gần nhất từ ESP32 (string)
  bottomInset: number; // Chiều cao vùng an toàn đáy màn hình (number)
};

// Export component AddProductModal (dùng chung cho Thêm và Sửa)
export function AddProductModal({
  visible,
  isEditMode = false, // Giá trị mặc định là false nếu không truyền prop này
  onClose,
  onSubmit,
  newName,
  setNewName,
  newPrice,
  setNewPrice,
  newUid,
  setNewUid,
  newTagLabel,
  newIcon,
  setNewIcon,
  lastScannedUid,
  bottomInset,
}: AddProductModalProps) {
  return (
    <Modal
      visible={visible} // true -> hiện modal, false -> ẩn (boolean)
      transparent // Cho phép nhìn xuyên qua nền mờ phía sau (boolean = true)
      animationType="slide" // Hiệu ứng trượt từ dưới lên (string)
      onRequestClose={onClose} // Chạy khi bấm nút Back vật lý trên Android
    >
      <KeyboardAvoidingView
        // Platform.OS trả về 'ios'|'android'|'web'; '===' so sánh nghiêm ngặt với 'ios';
        // '? :' nếu đúng (iOS) dùng 'padding' (string) để đẩy form lên, sai thì undefined (Android tự xử lý)
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetOverlay} // object ViewStyle: lớp phủ tối mờ và căn sheet xuống đáy
      >
        {/* Lớp bấm vô hình phủ kín màn hình (absoluteFill) để chạm ra ngoài thì đóng modal */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        {/* Mảng style kết hợp styles.sheet + object động tính khoảng đệm đáy theo bottomInset (number) */}
        <View style={[styles.sheet, { paddingBottom: Math.max(bottomInset, 16) + 8 }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHead}>
            <View style={styles.flex1}>
              {/* ? : đổi tiêu đề string theo biến boolean isEditMode */}
              <Text style={styles.sheetTitle}>
                {isEditMode ? 'Sửa thông tin món đồ' : 'Thêm món đồ mới'}
              </Text>
              {/* ? : đổi phụ đề giải thích chức năng theo isEditMode */}
              <Text style={styles.sheetSub}>
                {isEditMode
                  ? 'Đổi tên, giảm giá hoặc tái sử dụng chip RFID'
                  : 'Gán chip RFID để theo dõi qua cổng an ninh'}
              </Text>
            </View>
            <ScalePress style={styles.sheetClose} onPress={onClose} scaleTo={0.9}>
              <Ionicons name="close" size={18} color={COLORS.inkSoft} />
            </ScalePress>
          </View>

          {/* keyboardShouldPersistTaps="handled" giúp bấm nút bên trong mà không bị bàn phím nuốt thao tác */}
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Thẻ Preview xem trước trực tiếp khi đang nhập */}
            <View style={styles.previewCard}>
              <View style={styles.previewIcon}>
                <Ionicons name={getCategoryIcon(newIcon)} size={26} color={COLORS.mocha} />
              </View>
              <View style={styles.flex1}>
                {/* || dự phòng: nếu newName.trim() rỗng ('') thì hiện 'Tên món đồ' (string) */}
                <Text style={styles.previewName} numberOfLines={1}>
                  {newName.trim() || 'Tên món đồ'}
                </Text>
                {/* parseInt(newPrice, 10) ép chuỗi sang số nguyên hệ 10; || 0 lấy 0 nếu NaN, rồi format tiền */}
                <Text style={styles.previewPrice}>
                  {formatCurrency(parseInt(newPrice, 10) || 0)}
                </Text>
              </View>
              <View style={styles.previewUid}>
                <Text style={styles.previewUidText} numberOfLines={1}>
                  {newTagLabel}
                </Text>
              </View>
            </View>

            <Text style={styles.fieldLabel}>Phân loại mặt hàng</Text>
            <View style={styles.iconGrid}>
              {/* .map() duyệt qua từng lựa chọn opt trong mảng CATEGORY_OPTIONS */}
              {CATEGORY_OPTIONS.map((opt) => {
                // === kiểm tra nút này có đang được chọn không -> boolean
                const selected = newIcon === opt.key;
                return (
                  <ScalePress
                    key={opt.key} // Key duy nhất (string)
                    // && chỉ thêm style iconChoiceSelected khi selected === true
                    style={[styles.iconChoice, selected && styles.iconChoiceSelected]}
                    onPress={() => {
                      haptic.light(); // Rung nhẹ phản hồi chạm
                      setNewIcon(opt.key); // Cập nhật state newIcon thành opt.key (string)
                    }}
                    scaleTo={0.93}
                  >
                    <Ionicons
                      name={opt.icon}
                      size={18}
                      // ? : đổi màu icon sáng/tối tùy trạng thái selected (boolean)
                      color={selected ? COLORS.champagne : COLORS.inkSoft}
                    />
                    <Text
                      style={[
                        styles.iconChoiceLabel,
                        // && thêm object style chữ vàng nhạt & in đậm '600' khi được chọn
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
                value={newName} // Gắn giá trị ô nhập với state newName (string)
                onChangeText={setNewName} // Mỗi lần gõ chữ gọi thẳng setNewName(text)
              />
            </View>

            <Text style={styles.fieldLabel}>Giá bán</Text>
            <View style={styles.field}>
              <Ionicons name="cash-outline" size={18} color={COLORS.inkMuted} />
              <TextInput
                style={styles.fieldInput}
                placeholder="250000"
                placeholderTextColor={COLORS.inkMuted}
                keyboardType="numeric" // Bật bàn phím số trên điện thoại
                value={newPrice} // Giá trị chuỗi số (string)
                // Regex /[^0-9]/g xóa mọi ký tự không phải số 0-9 trước khi lưu vào newPrice
                onChangeText={(v) => setNewPrice(v.replace(/[^0-9]/g, ''))}
              />
              <Text style={styles.fieldSuffix}>VNĐ</Text>
            </View>

            {/* Hàng 2 nút Hủy và Lưu */}
            <View style={styles.sheetBtns}>
              <ScalePress style={styles.btnGhost} onPress={onClose}>
                <Text style={styles.btnGhostText}>Hủy</Text>
              </ScalePress>
              <ScalePress style={styles.btnPrimaryWrap} onPress={onSubmit}>
                <LinearGradient
                  colors={[COLORS.mocha, COLORS.espresso]} // Mảng 2 mã màu chuyển sắc (string[])
                  start={{ x: 0, y: 0 }} // Điểm bắt đầu gradient (object {x, y})
                  end={{ x: 1, y: 1 }} // Điểm kết thúc gradient góc dưới phải
                  style={styles.btnPrimary}
                >
                  <Ionicons name="cloud-upload-outline" size={18} color={COLORS.champagne} />
                  {/* ? : đổi chữ nút theo isEditMode */}
                  <Text style={styles.btnPrimaryText}>
                    {isEditMode ? 'Lưu thay đổi' : 'Lưu lên hệ thống'}
                  </Text>
                </LinearGradient>
              </ScalePress>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
