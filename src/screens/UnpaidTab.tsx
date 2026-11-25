import React from 'react';
import { View } from 'react-native';
import { Product } from '../firebase/databaseService';
import { EmptyState } from '../ui/components';
import { SectionHeader } from '../components/SectionHeader';
import { ProductCard } from '../components/ProductCard';

type UnpaidTabProps = {
  visibleUnpaid: Product[];
  query: string;
  editingId: string | null;
  tempUid: string;
  setTempUid: (v: string) => void;
  onStartEdit: (id: string, uid: string) => void;
  onCancelEdit: () => void;
  onSaveUid: (id: string) => void;
  onPayProduct: (item: Product) => void;
  onSimulateGate: (item: Product) => void;
  onDeleteProduct: (item: Product) => void;
};

export function UnpaidTab({
  visibleUnpaid,
  query,
  editingId,
  tempUid,
  setTempUid,
  onStartEdit,
  onCancelEdit,
  onSaveUid,
  onPayProduct,
  onSimulateGate,
  onDeleteProduct,
}: UnpaidTabProps) {
  const q = query.trim().toLowerCase();

  return (
    <View>
      <SectionHeader
        title="Chờ thanh toán"
        subtitle="Mang qua cổng ESP32 sẽ kích hoạt còi báo động"
        count={visibleUnpaid.length}
        tone="rose"
      />
      {visibleUnpaid.length === 0 ? (
        <EmptyState
          icon={q ? 'search-outline' : 'checkmark-circle-outline'}
          title={q ? 'Không tìm thấy sản phẩm' : 'Tất cả đã thanh toán'}
          desc={
            q
              ? `Không có món nào khớp với "${query}".`
              : 'Không còn món đồ nào chưa trả tiền. Nhấn nút + để thêm món đồ mới.'
          }
        />
      ) : (
        visibleUnpaid.map((item) => (
          <ProductCard
            key={item.id}
            item={item}
            mode="unpaid"
            isEditing={editingId === item.id}
            tempUid={tempUid}
            onChangeTempUid={setTempUid}
            onStartEdit={() => onStartEdit(item.id, item.tagUid)}
            onCancelEdit={onCancelEdit}
            onSaveUid={() => onSaveUid(item.id)}
            onPrimary={() => onPayProduct(item)}
            onSecondary={() => onSimulateGate(item)}
            onDelete={() => onDeleteProduct(item)}
          />
        ))
      )}
    </View>
  );
}
