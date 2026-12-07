import React from 'react'; // Nạp thư viện React để dùng cú pháp JSX
import { View } from 'react-native'; // Nạp View (khung chứa cơ bản, kiểu Component)
import { Product } from '../firebase/databaseService'; // Nạp type Product (kiểu object sản phẩm)
import { EmptyState } from '../ui/components'; // Nạp component hiển thị khi danh sách trống
import { SectionHeader } from '../components/SectionHeader'; // Nạp component tiêu đề mục
import { ProductCard } from '../components/ProductCard'; // Nạp component thẻ từng sản phẩm

// Khai báo kiểu object Props truyền vào UnpaidTab
type UnpaidTabProps = {
  visibleUnpaid: Product[]; // Mảng sản phẩm chưa trả tiền (Product[])
  query: string; // Chuỗi từ khóa tìm kiếm (string)
  onEditProduct: (item: Product) => void; // Hàm mở sửa sản phẩm, trả về void
  onPayProduct: (item: Product) => void; // Hàm xử lý thanh toán, trả về void
  onSimulateGate: (item: Product) => void; // Hàm giả lập mang qua cổng kiểm tra, trả về void
  onDeleteProduct: (item: Product) => void; // Hàm xóa sản phẩm, trả về void
};

// Export component UnpaidTab, dùng destructuring {...} lấy các props
export function UnpaidTab({
  visibleUnpaid,
  query,
  onEditProduct,
  onPayProduct,
  onSimulateGate,
  onDeleteProduct,
}: UnpaidTabProps) {
  // .trim() xóa khoảng trắng 2 đầu, .toLowerCase() chuyển chữ thường -> string
  const q = query.trim().toLowerCase();

  return (
    <View>
      <SectionHeader
        title="Chờ thanh toán" // Tiêu đề mục (string)
        subtitle="Mang qua cổng ESP32 sẽ kích hoạt còi báo động" // Phụ đề (string)
        count={visibleUnpaid.length} // .length trả về số phần tử mảng (number)
        tone="rose" // Tông màu đỏ hồng cảnh báo (string)
      />
      {/* === kiểm tra mảng rỗng nghiêm ngặt (boolean); ? : rẽ 2 nhánh (rỗng / có dữ liệu) */}
      {visibleUnpaid.length === 0 ? (
        <EmptyState
          // ? : nếu q khác rỗng (đang tìm kiếm) -> icon kính lúp, ngược lại -> icon dấu tick
          icon={q ? 'search-outline' : 'checkmark-circle-outline'}
          // ? : đổi tiêu đề theo trạng thái đang tìm kiếm hay không (string)
          title={q ? 'Không tìm thấy sản phẩm' : 'Tất cả đã thanh toán'}
          desc={
            // ? : chèn chuỗi ${query} bằng template literal `` nếu đang tìm, ngược lại hiện hướng dẫn mặc định
            q
              ? `Không có món nào khớp với "${query}".`
              : 'Không còn món đồ nào chưa trả tiền. Nhấn nút + để thêm món đồ mới.'
          }
        />
      ) : (
        // .map() duyệt từng phần tử item (Product) trong mảng -> trả về mảng JSX.Element[]
        visibleUnpaid.map((item) => (
          <ProductCard
            key={item.id} // Khóa duy nhất (string) giúp React nhận diện từng thẻ trong danh sách
            item={item} // Truyền object sản phẩm hiện tại (Product)
            mode="unpaid" // Chế độ chưa thanh toán (string literal 'unpaid')
            onEdit={() => onEditProduct(item)} // Arrow function bọc lệnh gọi sửa đúng item này
            onPrimary={() => onPayProduct(item)} // Nút chính: Thanh toán item này
            onSecondary={() => onSimulateGate(item)} // Nút phụ: Test vi phạm cổng cho item này
            onDelete={() => onDeleteProduct(item)} // Nút Xóa item này
          />
        ))
      )}
    </View>
  );
}
