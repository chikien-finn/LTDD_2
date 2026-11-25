import React from 'react';
import { View } from 'react-native';
import { Product } from '../firebase/databaseService';
import { EmptyState } from '../ui/components';
import { SectionHeader } from '../components/SectionHeader';
import { ProductCard } from '../components/ProductCard';

type PaidTabProps = {
  visiblePaid: Product[];
  query: string;
  onRefundProduct: (item: Product) => void;
  onSimulateGate: (item: Product) => void;
  onDeleteProduct: (item: Product) => void;
};

export function PaidTab({
  visiblePaid,
  query,
  onRefundProduct,
  onSimulateGate,
  onDeleteProduct,
}: PaidTabProps) {
  const q = query.trim().toLowerCase();

  return (
    <View>
      <SectionHeader
        title="Đã thanh toán"
        subtitle="Hợp lệ và được phép đi qua cổng an ninh"
        count={visiblePaid.length}
        tone="sage"
      />
      {visiblePaid.length === 0 ? (
        <EmptyState
          icon={q ? 'search-outline' : 'bag-handle-outline'}
          title={q ? 'Không tìm thấy sản phẩm' : 'Chưa có món nào được trả tiền'}
          desc={
            q
              ? `Không có món nào khớp với "${query}".`
              : 'Chuyển sang mục "Chưa trả" và nhấn "Thanh toán" để hoàn tất đơn hàng.'
          }
        />
      ) : (
        visiblePaid.map((item) => (
          <ProductCard
            key={item.id}
            item={item}
            mode="paid"
            isEditing={false}
            tempUid=""
            onChangeTempUid={() => {}}
            onStartEdit={() => {}}
            onCancelEdit={() => {}}
            onSaveUid={() => {}}
            onPrimary={() => onRefundProduct(item)}
            onSecondary={() => onSimulateGate(item)}
            onDelete={() => onDeleteProduct(item)}
          />
        ))
      )}
    </View>
  );
}
