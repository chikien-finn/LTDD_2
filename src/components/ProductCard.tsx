import React from 'react'; // Nạp React để dùng JSX
import { View, Text } from 'react-native'; // Nạp View (khung) và Text (chữ)
import { Ionicons } from '@expo/vector-icons'; // Nạp bộ icon Ionicons
import { Product } from '../firebase/databaseService'; // Nạp type Product (object sản phẩm)
import { COLORS } from '../styles/theme'; // Nạp bảng màu COLORS (object)
import { paidStyles as styles } from '../styles/paid_style'; // Nạp paidStyles, đổi tên thành styles cho ngắn gọn
import { ScalePress } from '../ui/components'; // Nạp nút bấm có hiệu ứng co giãn ScalePress
import { getCategoryIcon, formatCurrency } from '../utils/helpers'; // Nạp 2 hàm helper lấy icon & định dạng tiền

// Export type ProductCardProps (kiểu object props truyền vào ProductCard)
export type ProductCardProps = {
  item: Product; // Dữ liệu 1 sản phẩm (object kiểu Product)
  mode: 'unpaid' | 'paid'; // Union type: chỉ nhận chuỗi 'unpaid' hoặc 'paid'
  onEdit: () => void; // Hàm sửa sản phẩm (void)
  onPrimary: () => void; // Hàm hành động chính: Thanh toán hoặc Đặt lại (void)
  onSecondary?: () => void; // '?' nghĩa là optional (không bắt buộc): hàm Test vi phạm (void)
  onDelete: () => void; // Hàm xóa sản phẩm (void)
};

// Export component ProductCard dùng chung cho cả 2 tab
export function ProductCard({
  item,
  mode,
  onEdit,
  onPrimary,
  onSecondary,
  onDelete,
}: ProductCardProps) {
  // === so sánh nghiêm ngặt xem mode có bằng 'paid' không -> biến cờ boolean (true/false)
  const isPaid = mode === 'paid';

  return (
    <View style={styles.card}>
      {/* Hàng trên: icon + tên/danh mục + nút Sửa/Xóa */}
      <View style={styles.cardTop}>
        <View style={styles.cardIcon}>
          <Ionicons
            // || dự phòng nối tiếp: ưu tiên item.icon, rỗng thì lấy item.category, rồi tới item.name -> string
            name={getCategoryIcon(item.icon || item.category || item.name)}
            size={22} // Kích thước icon (number)
            color={COLORS.mocha} // Màu nâu (string)
          />
        </View>
        <View style={styles.cardInfo}>
          {/* numberOfLines={1} (number): ép chữ tối đa 1 dòng, dài quá tự cắt '...' */}
          <Text style={styles.cardName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.cardCategory} numberOfLines={1}>
            {item.category}
          </Text>
        </View>
        <View style={styles.cardHeadActions}>
          {/* scaleTo={0.88} (number): co nhỏ 88% khi nhấn; hitSlop={8}: mở rộng vùng chạm thêm 8px */}
          <ScalePress style={styles.cardEdit} onPress={onEdit} scaleTo={0.88} hitSlop={8}>
            <Ionicons name="create-outline" size={15} color={COLORS.primary} />
          </ScalePress>
          <ScalePress style={styles.cardDelete} onPress={onDelete} scaleTo={0.88} hitSlop={8}>
            <Ionicons name="trash-outline" size={15} color={COLORS.inkMuted} />
          </ScalePress>
        </View>
      </View>

      {/* Giá và trạng thái thanh toán nằm ngang 1 hàng */}
      <View style={styles.cardPriceRow}>
        {/* formatCurrency(item.price) biến số (number) thành chuỗi tiền (string, VD: "250.000đ") */}
        <Text style={styles.cardPrice}>{formatCurrency(item.price)}</Text>
        {/* Mảng style [base, conditional]: dùng ? : chọn nền xanh (pillPaid) hoặc hồng (pillUnpaid) */}
        <View style={[styles.pill, isPaid ? styles.pillPaid : styles.pillUnpaid]}>
          {/* Chấm tròn nhỏ đổi màu theo biến boolean isPaid */}
          <View style={[styles.pillDot, isPaid ? styles.pillDotPaid : styles.pillDotUnpaid]} />
          {/* Đổi màu chữ và nội dung string theo isPaid */}
          <Text style={[styles.pillText, isPaid ? styles.pillTextPaid : styles.pillTextUnpaid]}>
            {isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}
          </Text>
        </View>
      </View>

      {/* Dải thông tin Móc khóa & Trạng thái bảo vệ */}
      <View style={styles.rfid}>
        <View style={styles.rfidLeft}>
          <View style={styles.rfidIcon}>
            <Ionicons name="pricetag-outline" size={14} color={COLORS.bronze} />
          </View>
          {/* Hiển thị nhãn móc khóa, VD: "Móc khóa #1" (string) */}
          <Text style={styles.rfidLabel} numberOfLines={1}>
            {item.tagLabel}
          </Text>
        </View>

        {/* ? : đổi đồng bộ style khung, icon, màu và chữ theo isPaid */}
        <View style={isPaid ? styles.rfidStatusPaid : styles.rfidStatusUnpaid}>
          <Ionicons
            name={isPaid ? 'shield-checkmark-outline' : 'lock-closed-outline'}
            size={12}
            color={isPaid ? COLORS.sage : COLORS.rose}
          />
          <Text style={isPaid ? styles.rfidStatusTextPaid : styles.rfidStatusTextUnpaid}>
            {isPaid ? 'Cho phép qua cổng' : 'Đang bảo vệ'}
          </Text>
        </View>
      </View>

      {/* Hàng nút hành động dưới cùng */}
      <View style={styles.cardActions}>
        {/* ? : nếu isPaid=true chỉ hiện nút Đặt lại (Reset); nếu false hiện cụm nút Thanh toán + Test vi phạm */}
        {isPaid ? (
          <ScalePress style={[styles.actionBtn, styles.actionAmber]} onPress={onPrimary}>
            <Ionicons name="arrow-undo-outline" size={15} color={COLORS.inkSoft} />
            <Text style={[styles.actionText, styles.actionTextMuted]} numberOfLines={1}>Đặt lại (Reset)</Text>
          </ScalePress>
        ) : (
          // <>...</> (Fragment) gom nhiều phần tử JSX mà không sinh thêm thẻ View dư thừa
          <>
            <ScalePress style={[styles.actionBtn, styles.actionPrimary]} onPress={onPrimary}>
              <Ionicons name="card-outline" size={15} color="#FFFFFF" />
              <Text style={[styles.actionText, styles.actionTextWhite]} numberOfLines={1}>Thanh toán</Text>
            </ScalePress>
            {/* && chỉ render nút "Test vi phạm" khi prop onSecondary có được truyền vào (truthy) */}
            {onSecondary && (
              <ScalePress style={[styles.actionBtn, styles.actionRose]} onPress={onSecondary}>
                <Ionicons name="warning-outline" size={15} color={COLORS.rose} />
                <Text style={[styles.actionText, styles.actionTextRose]} numberOfLines={1}>Test vi phạm</Text>
              </ScalePress>
            )}
          </>
        )}
      </View>
    </View>
  );
}
