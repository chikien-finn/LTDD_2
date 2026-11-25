import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  Alert,
  Animated,
  Easing,
  Pressable,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { isFirebaseConfigured } from './src/firebase/config';
import { mqttService } from './src/mqtt/mqttService';
import {
  Product,
  GateStatus,
  EnvironmentData,
  Transaction,
  DEFAULT_PRODUCTS,
  subscribeProducts,
  subscribeTransactions,
  pushTransaction,
  clearTransactions,
  updateProductPayment,
  updateProductInfo,
  subscribeEnvironment,
  subscribeGateStatus,
  pushSecurityLog,
  fetchProductsDirect,
  addProduct,
  deleteProduct,
} from './src/firebase/databaseService';
import { COLORS, styles } from './src/styles';
import { Toast, ToastData, ToastType } from './src/ui/components';
import {
  TabType,
  haptic,
  animateLayout,
  formatCurrency,
} from './src/utils/helpers';
import { TopBar } from './src/components/TopBar';
import { BottomNav, TabItem } from './src/components/BottomNav';
import { AddProductModal } from './src/components/AddProductModal';
import { TheftAlertModal, TheftAlertData } from './src/components/TheftAlertModal';
import { UnpaidTab } from './src/screens/UnpaidTab';
import { PaidTab } from './src/screens/PaidTab';
import { EnvironmentTab } from './src/screens/EnvironmentTab';
import { SecurityTab } from './src/screens/SecurityTab';
import { RevenueTab } from './src/screens/RevenueTab';

const NAV_HEIGHT = 64;

export default function App() {
  return (
    <SafeAreaProvider>
      <SmartStoreScreen />
    </SafeAreaProvider>
  );
}

function SmartStoreScreen() {
  const insets = useSafeAreaInsets();

  const [isConfigured] = useState<boolean>(isFirebaseConfigured());
  const [products, setProducts] = useState<Product[]>(Object.values(DEFAULT_PRODUCTS));
  const [gate, setGate] = useState<GateStatus>({
    status: 'ONLINE',
    lastSeen: 'Vừa xong',
    lastScannedUid: '',
    lastScannedStatus: 'IDLE',
    lastMessage: 'Cổng an ninh sẵn sàng',
  });
  const [environment, setEnvironment] = useState<EnvironmentData>({
    temperature: 28.5,
    humidity: 62.0,
    lastUpdated: 'Vừa xong',
  });
  const [alertCount, setAlertCount] = useState<number>(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isMqttConnected, setIsMqttConnected] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<TabType>('unpaid');
  const [query, setQuery] = useState<string>('');

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Modal Thêm sản phẩm mới
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>('');
  const [newPrice, setNewPrice] = useState<string>('250000');
  const [newUid, setNewUid] = useState<string>('');
  const [newTagLabel, setNewTagLabel] = useState<string>('Móc khóa #3');
  const [newIcon, setNewIcon] = useState<string>('👕');

  // Popup cảnh báo trộm / vi phạm an ninh
  const [theftAlert, setTheftAlert] = useState<TheftAlertData>(null);

  const productsRef = useRef(products);
  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  // Toast
  const [toast, setToast] = useState<ToastData | null>(null);
  const showToast = useCallback(
    (type: ToastType, title: string, message?: string, onPress?: () => void) => {
      setToast({ id: Date.now(), type, title, message, onPress });
    },
    []
  );

  // Hiệu ứng xoay nút đồng bộ
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!isSyncing) {
      spin.stopAnimation();
      spin.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [isSyncing, spin]);
  const spinDeg = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  // Đăng ký lắng nghe Firebase Realtime Database & MQTT Broker
  useEffect(() => {
    const unsubProducts = subscribeProducts((data) => {
      setProducts(data || []);
    });

    const unsubGate = subscribeGateStatus((data) => {
      if (data) {
        setGate(data);
        if (data.lastScannedStatus === 'ALERT') {
          setAlertCount((prev) => prev + 1);
        }
      }
    });

    const unsubEnv = subscribeEnvironment((data) => {
      if (data) setEnvironment(data);
    });

    const unsubTransactions = subscribeTransactions((data) => {
      setTransactions(data);
    });

    // Khởi tạo MQTT lắng nghe trực tiếp từ ESP32
    mqttService.init({
      onConnectionChange: (connected) => {
        setIsMqttConnected(connected);
      },
      onDht: (data) => {
        setEnvironment((prev) => ({
          ...prev,
          temperature: data.temperature,
          humidity: data.humidity,
          lastUpdated: 'Vừa xong (MQTT)',
        }));
      },
      onRfid: (data) => {
        const now = new Date();
        const timeFormatted =
          data.time ||
          `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')} ${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getFullYear()}`;

        const isPaid = data.status === 'PAID';
        const isUnknown =
          data.status === 'UNKNOWN' ||
          !productsRef.current.some(
            (p) => p.tagUid.toUpperCase() === (data.uid || '').toUpperCase()
          );

        setGate((prev) => ({
          ...prev,
          lastSeen: timeFormatted,
          lastScannedUid: data.uid,
          lastScannedStatus: isPaid ? 'PASS' : isUnknown ? 'IDLE' : 'ALERT',
          lastMessage: isUnknown
            ? `Thẻ ${data.uid} chưa được đăng ký`
            : `${data.product}: ${data.note || data.status}`,
        }));

        if (isPaid) {
          haptic.success();
          showToast(
            'success',
            'Cảm ơn đã mua hàng!',
            `"${data.product || 'Sản phẩm'}" đã thanh toán • Mời qua cổng`
          );
        } else if (isUnknown) {
          haptic.warning();
        } else {
          setAlertCount((prev) => prev + 1);
          haptic.error();
          const matched = productsRef.current.find(
            (p) => p.tagUid.toUpperCase() === (data.uid || '').toUpperCase()
          );
          setTheftAlert({
            visible: true,
            productName: data.product || matched?.name || 'Sản phẩm chưa rõ',
            tagUid: data.uid,
            time: timeFormatted,
            price: matched?.price,
            productId: matched?.id,
          });
        }
      },
      onGate: (status) => {
        setGate((prev) => ({
          ...prev,
          status: 'ONLINE',
          lastMessage:
            status === 'OPENED'
              ? 'Cổng Barrier đang mở'
              : status === 'CLOSED'
              ? 'Cổng Barrier đã đóng'
              : prev.lastMessage,
        }));
      },
    });

    return () => {
      unsubProducts();
      unsubGate();
      unsubEnv();
      unsubTransactions();
      mqttService.disconnect();
    };
  }, []);

  /* ------------------------- Dữ liệu dẫn xuất ------------------------- */
  const unpaidProducts = products.filter((p) => !p.isPaid);
  const paidProducts = products.filter((p) => p.isPaid);
  const unpaidTotal = unpaidProducts.reduce((sum, item) => sum + (item.price || 0), 0);
  const totalRevenue = transactions.reduce((sum, tx) => sum + (tx.price || 0), 0);

  const q = query.trim().toLowerCase();
  const matches = (p: Product) =>
    !q ||
    p.name.toLowerCase().includes(q) ||
    p.tagUid.toLowerCase().includes(q) ||
    (p.category || '').toLowerCase().includes(q);
  const visibleUnpaid = unpaidProducts.filter(matches);
  const visiblePaid = paidProducts.filter(matches);

  const isGateOnline = gate.status === 'ONLINE';
  const hasUnknownChip =
    Boolean(gate.lastScannedUid) &&
    !products.some((p) => p.tagUid.toUpperCase() === gate.lastScannedUid.toUpperCase());

  const temp = environment.temperature;
  const hum = environment.humidity;
  const tempStatus = temp > 32 ? 'Hơi nóng' : temp < 18 ? 'Hơi lạnh' : 'Lý tưởng';
  const humStatus = hum > 75 ? 'Độ ẩm cao' : hum < 35 ? 'Hơi khô' : 'Ổn định';

  /* ----------------------------- Hành động ----------------------------- */
  const changeTab = (tab: TabType) => {
    if (tab === activeTab) return;
    haptic.light();
    animateLayout();
    setActiveTab(tab);
  };

  const handleManualSync = async () => {
    haptic.light();
    setIsSyncing(true);
    const freshData = await fetchProductsDirect();
    setIsSyncing(false);
    if (freshData && freshData.length > 0) {
      animateLayout();
      setProducts(freshData);
      haptic.success();
      showToast('success', 'Đã đồng bộ dữ liệu', 'Dữ liệu mới nhất đã được tải từ Firebase.');
    } else {
      haptic.error();
      showToast('error', 'Không thể đồng bộ', 'Vui lòng kiểm tra lại kết nối mạng.');
    }
  };

  const handlePayProduct = async (item: Product) => {
    animateLayout();
    const updatedProducts = products.map((p) => (p.id === item.id ? { ...p, isPaid: true } : p));
    setProducts(updatedProducts);
    const ok = await updateProductPayment(item.id, true);
    if (ok) {
      mqttService.sendGateCommand('SYNC');
      const now = new Date();
      const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')} ${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}`;
      await pushTransaction({
        productId: item.id,
        productName: item.name,
        price: item.price || 0,
        tagLabel: item.tagLabel,
        icon: item.icon || '👕',
        time: timeStr,
        timestamp: Date.now(),
      });
      const newRevenue = totalRevenue + (item.price || 0);
      haptic.success();
      showToast(
        'success',
        `Thanh toán thành công (+${formatCurrency(item.price || 0)})`,
        `${item.name} • Tổng doanh thu: ${formatCurrency(newRevenue)} (Nhấn để xem)`,
        () => changeTab('revenue')
      );
    } else {
      setProducts((prev) => prev.map((p) => (p.id === item.id ? { ...p, isPaid: false } : p)));
      haptic.error();
      showToast('error', 'Lưu thanh toán thất bại', 'Không ghi được lên Firebase. Kiểm tra lại mạng!');
    }
  };

  const handleRefundProduct = async (item: Product) => {
    animateLayout();
    setProducts((prev) => prev.map((p) => (p.id === item.id ? { ...p, isPaid: false } : p)));
    const ok = await updateProductPayment(item.id, false);
    if (ok) {
      mqttService.sendGateCommand('SYNC');
      haptic.warning();
      showToast('info', 'Đã đặt lại chưa thanh toán', `Mang "${item.name}" qua cổng sẽ kích hoạt còi.`);
    } else {
      setProducts((prev) => prev.map((p) => (p.id === item.id ? { ...p, isPaid: true } : p)));
      haptic.error();
      showToast('error', 'Cập nhật thất bại', 'Không ghi được lên Firebase. Kiểm tra lại mạng!');
    }
  };

  const handleCreateProduct = async () => {
    if (!newName.trim()) {
      haptic.error();
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên món đồ!');
      return;
    }

    const parsedPrice = parseInt(newPrice, 10) || 200000;

    // Chế độ SỬA món đồ (đổi tên để tái sử dụng, giảm giá, đổi icon - GIỮ NGUYÊN UID và nhãn)
    if (editingProduct) {
      const targetId = editingProduct.id;
      const updated = {
        name: newName.trim(),
        price: parsedPrice,
        icon: newIcon,
      };
      animateLayout();
      setProducts((prev) =>
        prev.map((p) => (p.id === targetId ? { ...p, ...updated } : p))
      );
      setShowAddModal(false);
      setEditingProduct(null);
      setNewName('');
      setNewPrice('250000');
      setNewUid('');

      const ok = await updateProductInfo(targetId, updated);
      if (ok) {
        mqttService.sendGateCommand('SYNC');
        haptic.success();
        showToast('success', 'Đã cập nhật món đồ', `${updated.name} • ${parsedPrice.toLocaleString('vi-VN')}đ`);
      } else {
        haptic.error();
        showToast('error', 'Lưu thất bại', 'Không cập nhật được lên Firebase!');
      }
      return;
    }

    if (!newUid.trim()) {
      haptic.error();
      Alert.alert('Chưa có mã chip RFID', 'Vui lòng quẹt chip qua đầu đọc ESP32 để nhận mã UID!');
      return;
    }

    const cleanUid = newUid.trim().toUpperCase().replace(/\s+/g, '');
    if (products.some((p) => p.tagUid.toUpperCase() === cleanUid)) {
      haptic.error();
      Alert.alert('Trùng mã UID', `Mã chip "${cleanUid}" đã được gán cho sản phẩm khác!`);
      return;
    }

    const safeTagLabel =
      products.some((p) => p.tagLabel.trim().toLowerCase() === newTagLabel.trim().toLowerCase())
        ? getNextTagLabel(products)
        : newTagLabel.trim();

    if (!safeTagLabel) {
      haptic.error();
      Alert.alert('Đã dùng hết 10 chip', 'Bạn chỉ có tối đa 10 móc khóa (#1 – #10). Hãy xóa bớt món cũ trước!');
      return;
    }

    const newProd: Product = {
      id: Date.now().toString(),
      name: newName.trim(),
      category: 'Thời trang thông minh',
      price: parseInt(newPrice, 10) || 200000,
      tagUid: cleanUid,
      tagLabel: safeTagLabel,
      isPaid: false,
      icon: newIcon,
    };

    animateLayout();
    setProducts((prev) => [...prev, newProd]);
    setShowAddModal(false);
    setActiveTab('unpaid');

    setNewName('');
    setNewPrice('250000');
    setNewUid('');
    setNewTagLabel(`Móc khóa #${products.length + 2}`);

    haptic.success();
    showToast('success', 'Đã thêm món đồ mới', `${newProd.name} • UID ${newProd.tagUid}`);
    await addProduct(newProd);
    mqttService.sendGateCommand('SYNC');
  };

  const handleDeleteProduct = (item: Product) => {
    haptic.warning();
    Alert.alert('Xóa sản phẩm?', `"${item.name}" (UID: ${item.tagUid}) sẽ bị xóa khỏi hệ thống.`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          animateLayout();
          setProducts((prev) => prev.filter((p) => p.id !== item.id));
          showToast('info', 'Đã xóa sản phẩm', item.name);
          await deleteProduct(item.id);
          mqttService.sendGateCommand('SYNC');
        },
      },
    ]);
  };

  const openEditModal = (item: Product) => {
    haptic.light();
    setEditingProduct(item);
    setNewName(item.name);
    setNewPrice(String(item.price || 0));
    setNewUid(item.tagUid);
    setNewTagLabel(item.tagLabel);
    setNewIcon(item.icon || '👕');
    setShowAddModal(true);
  };

  const simulateGateScan = async (product: Product) => {
    const timeStr = new Date().toTimeString().split(' ')[0];
    const isSuccess = product.isPaid;

    const logEntry = {
      time: timeStr,
      productName: product.name,
      tagUid: product.tagUid,
      status: isSuccess ? ('PASS' as const) : ('ALERT' as const),
      message: isSuccess
        ? 'ĐÃ THANH TOÁN - Cho phép qua cổng'
        : 'CẢNH BÁO: CHƯA THANH TOÁN! Kích hoạt còi báo động',
    };

    if (!isSuccess) {
      setAlertCount((prev) => prev + 1);
    }

    mqttService.sendGateCommand(isSuccess ? 'PASS' : 'ALERT');

    if (isSuccess) {
      haptic.success();
      showToast('success', 'Cổng an toàn', `${product.name} • OLED hiển thị "Cảm ơn"`);
    } else {
      haptic.error();
      showToast('error', 'Cảnh báo báo động!', `${product.name} chưa thanh toán • Còi Buzzer hú`);
      setTheftAlert({
        visible: true,
        productName: product.name,
        tagUid: product.tagUid,
        time: timeStr,
        price: product.price,
        productId: product.id,
      });
    }
    await pushSecurityLog(logEntry);
  };

  const handleTheftPayNow = async () => {
    if (!theftAlert) return;
    const prod = products.find(
      (p) =>
        p.id === theftAlert.productId ||
        p.tagUid.toUpperCase() === (theftAlert.tagUid || '').toUpperCase()
    );
    setTheftAlert(null);
    if (prod) {
      await handlePayProduct(prod);
    } else {
      showToast('info', 'Đã đóng cảnh báo');
    }
  };

  const sendGate = (cmd: 'OPEN' | 'CLOSE') => {
    const sent = mqttService.sendGateCommand(cmd);
    if (sent) {
      haptic.success();
      showToast(
        'success',
        cmd === 'OPEN' ? 'Đã gửi lệnh mở cổng' : 'Đã gửi lệnh đóng cổng',
        'Lệnh đã được gửi qua MQTT tới ESP32.'
      );
    } else {
      haptic.error();
      showToast('error', 'Chưa kết nối MQTT', 'App chưa kết nối được tới MQTT broker.');
    }
  };

  const getNextTagLabel = (list: Product[]): string | null => {
    const usedNumbers = new Set<number>();
    list.forEach((p) => {
      const m = (p.tagLabel || '').match(/#(\d+)/);
      if (m) {
        usedNumbers.add(parseInt(m[1], 10));
      }
    });
    for (let i = 1; i <= 10; i++) {
      if (!usedNumbers.has(i)) {
        return `Móc khóa #${i}`;
      }
    }
    return null;
  };

  const openAddModal = (prefillUid?: string) => {
    const nextLabel = getNextTagLabel(productsRef.current);
    if (!nextLabel) {
      haptic.error();
      Alert.alert(
        'Đã dùng hết 10 chip',
        'Bạn chỉ có tối đa 10 móc khóa (#1 – #10). Hãy xóa bớt sản phẩm cũ trước khi thêm mới!'
      );
      return;
    }
    haptic.light();
    setEditingProduct(null);
    setNewName('');
    setNewPrice('250000');
    if (prefillUid) {
      setNewUid(prefillUid);
    } else if (hasUnknownChip) {
      setNewUid(gate.lastScannedUid);
    } else {
      setNewUid('');
    }
    setNewTagLabel(nextLabel);
    setShowAddModal(true);
  };

  /* ------------------------------ Render ------------------------------ */
  const TABS: TabItem[] = [
    { key: 'unpaid', label: 'Chưa trả', icon: 'cart-outline', iconActive: 'cart', count: unpaidProducts.length },
    { key: 'paid', label: 'Đã trả', icon: 'bag-check-outline', iconActive: 'bag-check', count: paidProducts.length },
    { key: 'environment', label: 'Môi trường', icon: 'leaf-outline', iconActive: 'leaf', count: 0 },
    { key: 'security', label: 'An ninh', icon: 'shield-outline', iconActive: 'shield-checkmark', count: alertCount },
    { key: 'revenue', label: 'Doanh thu', icon: 'bar-chart-outline', iconActive: 'bar-chart', count: 0 },
  ];

  const navBottom = Math.max(insets.bottom, 14) + 2;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: NAV_HEIGHT + navBottom + 28 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top bar */}
        <TopBar
          isConfigured={isConfigured}
          isSyncing={isSyncing}
          onSync={handleManualSync}
          spinDeg={spinDeg}
          hasUnknownChip={hasUnknownChip}
          lastScannedUid={gate.lastScannedUid}
          onRegisterChip={(uid) => openAddModal(uid)}
        />

        {/* Thanh tìm kiếm (tab Chưa trả / Đã trả) */}
        {(activeTab === 'unpaid' || activeTab === 'paid') && (
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={COLORS.inkMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Tìm kiếm sản phẩm hoặc mã thẻ UID..."
              placeholderTextColor={COLORS.inkMuted}
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={10}>
                <Ionicons name="close-circle" size={18} color={COLORS.inkMuted} />
              </Pressable>
            ) : null}
          </View>
        )}

        {/* ================= TAB 1: CHƯA THANH TOÁN ================= */}
        {activeTab === 'unpaid' && (
          <UnpaidTab
            visibleUnpaid={visibleUnpaid}
            query={query}
            onEditProduct={openEditModal}
            onPayProduct={handlePayProduct}
            onSimulateGate={simulateGateScan}
            onDeleteProduct={handleDeleteProduct}
          />
        )}

        {/* ================= TAB 2: ĐÃ THANH TOÁN ================= */}
        {activeTab === 'paid' && (
          <PaidTab
            visiblePaid={visiblePaid}
            query={query}
            onEditProduct={openEditModal}
            onRefundProduct={handleRefundProduct}
            onSimulateGate={simulateGateScan}
            onDeleteProduct={handleDeleteProduct}
          />
        )}

        {/* ================= TAB 3: MÔI TRƯỜNG KHO ================= */}
        {activeTab === 'environment' && (
          <EnvironmentTab
            temp={temp}
            hum={hum}
            tempStatus={tempStatus}
            humStatus={humStatus}
            lastUpdated={environment.lastUpdated}
            isMqttConnected={isMqttConnected}
            isCloudConnected={isConfigured}
            isEspOnline={isGateOnline}
          />
        )}

        {/* ================= TAB 4: AN NINH & CỔNG BARRIER ================= */}
        {activeTab === 'security' && (
          <SecurityTab
            gate={gate}
            isMqttConnected={isMqttConnected}
            onSendGate={sendGate}
            onClearLogs={() => {
              animateLayout();
              setAlertCount(0);
            }}
          />
        )}

        {/* ================= TAB 5: BÁO CÁO DOANH THU ================= */}
        {activeTab === 'revenue' && (
          <RevenueTab
            isMqttConnected={isMqttConnected}
            totalRevenue={totalRevenue}
            unpaidTotal={unpaidTotal}
            transactions={transactions}
            products={products}
            alertCount={alertCount}
            onClearTransactions={async () => {
              animateLayout();
              setTransactions([]);
              await clearTransactions();
              showToast('info', 'Đã đặt lại doanh thu', 'Lịch sử doanh thu đã được đưa về 0đ.');
            }}
          />
        )}
      </ScrollView>

      {/* Điều hướng đáy màn hình */}
      <BottomNav
        tabs={TABS}
        activeTab={activeTab}
        onChangeTab={changeTab}
        bottomInset={insets.bottom}
      />

      {/* Toast thông báo */}
      <Toast toast={toast} top={insets.top + 8} onHide={() => setToast(null)} />

      {/* Modal Thêm / Sửa món đồ */}
      <AddProductModal
        visible={showAddModal}
        isEditMode={Boolean(editingProduct)}
        onClose={() => {
          setShowAddModal(false);
          setEditingProduct(null);
        }}
        onSubmit={handleCreateProduct}
        newName={newName}
        setNewName={setNewName}
        newPrice={newPrice}
        setNewPrice={setNewPrice}
        newUid={newUid}
        setNewUid={setNewUid}
        newTagLabel={newTagLabel}
        setNewTagLabel={setNewTagLabel}
        newIcon={newIcon}
        setNewIcon={setNewIcon}
        lastScannedUid={gate.lastScannedUid}
        bottomInset={insets.bottom}
      />

      {/* Popup màu đỏ cảnh báo chống trộm */}
      <TheftAlertModal
        alert={theftAlert}
        onPayNow={handleTheftPayNow}
        onDismiss={() => setTheftAlert(null)}
      />
    </View>
  );
}
