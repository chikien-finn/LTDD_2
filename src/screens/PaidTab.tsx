import React from 'react'; // Nạp thư viện React để dùng JSX
import { View } from 'react-native'; // Nạp View (khung chứa cơ bản)
import { Product } from '../firebase/databaseService'; // Nạp type Product (object sản phẩm)
import { EmptyState } from '../ui/components'; // Nạp component hiển thị trạng thái rỗng
import { SectionHeader } from '../components/SectionHeader'; // Nạp component tiêu đề mục
import { ProductCard } from '../components/ProductCard'; // Nạp component thẻ sản phẩm

// Khai báo kiểu object Props truyền vào PaidTab (không có onSimulateGate vì đồ đã trả)
type PaidTabProps = {
  visiblePaid: Product[]; // Mảng sản phẩm đã thanh toán (Product[])
  query: string; // Chuỗi từ khóa tìm kiếm (string)
  onEditProduct: (item: Product) => void; // Callback sửa sản phẩm (void)
  onRefundProduct: (item: Product) => void; // Callback đặt lại chưa thanh toán (void)
  onDeleteProduct: (item: Product) => void; // Callback xóa sản phẩm (void)
};

// Export component PaidTab, destructuring các props đầu vào
export function PaidTab({
  visiblePaid,
  query,
  onEditProduct,
  onRefundProduct,
  onDeleteProduct,
}: PaidTabProps) {
  // Chuẩn hóa chuỗi tìm kiếm: cắt khoảng trắng + viết thường (kiểu string)
  const q = query.trim().toLowerCase();

  return (
    <View>
      <SectionHeader
        title="Đã thanh toán" // Tiêu đề mục (string)
        subtitle="Hợp lệ và được phép đi qua cổng an ninh" // Phụ đề (string)
        count={visiblePaid.length} // Số lượng sản phẩm đã trả (number)
        tone="sage" // Tông màu xanh lá an toàn (string)
      />
      {/* === 0 kiểm tra mảng có rỗng không (boolean); ? : rẽ nhánh rỗng / có thẻ */}
      {visiblePaid.length === 0 ? (
        <EmptyState
          // ? : nếu q có chữ (truthy) hiện icon tìm kiếm, không thì hiện icon túi đồ
          icon={q ? 'search-outline' : 'bag-handle-outline'}
          // ? : đổi tiêu đề theo q (string)
          title={q ? 'Không tìm thấy sản phẩm' : 'Chưa có món nào được trả tiền'}
          desc={
            // Template literal `${query}` nối từ khóa vào câu thông báo (string)
            q
              ? `Không có món nào khớp với "${query}".`
              : 'Chuyển sang mục "Chưa trả" và nhấn "Thanh toán" để hoàn tất đơn hàng.'
          }
        />
      ) : (
        // .map() biến mỗi item (Product) thành 1 thẻ <ProductCard /> (JSX.Element[])
        visiblePaid.map((item) => (
          <ProductCard
            key={item.id} // Key duy nhất (string) cho mỗi phần tử danh sách
            item={item} // Object sản phẩm (Product)
            mode="paid" // Chế độ đã thanh toán ('paid')
            onEdit={() => onEditProduct(item)} // Arrow function gọi sửa đúng item
            onPrimary={() => onRefundProduct(item)} // Nút chính ở mode paid là Đặt lại (Reset)
            onDelete={() => onDeleteProduct(item)} // Arrow function gọi xóa đúng item
          />
        ))
      )}
    </View>
  );
}
