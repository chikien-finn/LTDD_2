import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  Alert,
  Animated,
  Easing,
  Pressable,
  Text,
  Keyboard,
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
  payProductAndRecordTransaction,
  clearTransactions,
  updateProductPayment,
  updateProductInfo,
  subscribeEnvironment,
  subscribeGateStatus,
  pushSecurityLog,
  fetchProductsDirect,
  fetchAllLogIds,
  fetchTotalLogCount,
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
  const [totalLogCount, setTotalLogCount] = useState<number>(0);
  const [readLogIds, setReadLogIds] = useState<Record<string, boolean>>({});
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isMqttConnected, setIsMqttConnected] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<TabType>('unpaid');
  const [unpaidQuery, setUnpaidQuery] = useState<string>('');
  const [paidQuery, setPaidQuery] = useState<string>('');
  const [isSearchFocused, setIsSearchFocused] = useState<boolean>(false);
  const [dismissedUnknownUid, setDismissedUnknownUid] = useState<string>(''); // Lưu UID thẻ lạ đã bấm bỏ qua (string)

  const [editingProduct, setEditingProduct] = useState<Product | null>(null); // Sản phẩm đang SỬA (Product); null = chế độ THÊM MỚI
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Modal Thêm / Sửa sản phẩm (Phần 2)
  const [showAddModal, setShowAddModal] = useState<boolean>(false); // Cờ bật/tắt AddProductModal (boolean)
  const [newName, setNewName] = useState<string>(''); // Tên món đồ đang nhập (string)
  const [newPrice, setNewPrice] = useState<string>('250000'); // Giá bán dạng string để gắn với TextInput
  const [newUid, setNewUid] = useState<string>(''); // Mã UID chip RFID (string)
  const [newTagLabel, setNewTagLabel] = useState<string>('Móc khóa #3'); // Nhãn móc khóa #1-#10 (string)
  const [newIcon, setNewIcon] = useState<string>('👕'); // Key phân loại/icon đang chọn (string)

  // Popup cảnh báo trộm / vi phạm an ninh (object TheftAlertData hoặc null khi ẩn)
  const [theftAlert, setTheftAlert] = useState<TheftAlertData>(null);

  // useRef giữ bản mới nhất của mảng products để các callback luôn đọc được dữ liệu mới nhất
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

    fetchTotalLogCount().then(setTotalLogCount);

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
          setTotalLogCount((prev) => prev + 1);
          haptic.success();
        } else if (isUnknown) {
          setDismissedUnknownUid('');
          haptic.warning();
        } else {
          setTotalLogCount((prev) => prev + 1);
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

  const toAsciiNoAccent = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .trim();

  const normalizeSearchText = (text: string) =>
    toAsciiNoAccent(text).toLowerCase();

  const isSubsequence = (needle: string, haystack: string) => {
    if (needle.length < 2) return false;
    let i = 0;
    for (let j = 0; j < haystack.length && i < needle.length; j++) {
      if (haystack[j] === needle[i]) i++;
    }
    return i === needle.length;
  };

  const matchesQuery = (p: Product, rawQuery: string) => {
    const qNorm = normalizeSearchText(rawQuery);
    if (!qNorm) return true;

    const target = normalizeSearchText(
      `${p.name} ${p.tagUid} ${p.tagLabel || ''} ${p.category || ''}`
    );
    const compactTarget = target.replace(/\s+/g, '');
    const compactQ = qNorm.replace(/\s+/g, '');

    if (target.includes(qNorm) || compactTarget.includes(compactQ)) {
      return true;
    }

    const tokens = qNorm.split(/\s+/).filter(Boolean);
    if (tokens.length > 1 && tokens.every((t) => target.includes(t))) {
      return true;
    }

    const compactName = normalizeSearchText(p.name).replace(/\s+/g, '');
    return compactQ.length >= 3 && isSubsequence(compactQ, compactName);
  };

  const visibleUnpaid = unpaidProducts.filter((p) => matchesQuery(p, unpaidQuery));
  const visiblePaid = paidProducts.filter((p) => matchesQuery(p, paidQuery));
  const activeQuery = activeTab === 'paid' ? paidQuery : unpaidQuery;
  const setActiveQuery = activeTab === 'paid' ? setPaidQuery : setUnpaidQuery;
  const seenSuggestionNames = new Set<string>();
  const activeSuggestions = (activeTab === 'paid' ? visiblePaid : visibleUnpaid)
    .filter((p) => {
      const normName = normalizeSearchText(p.name);
      if (!normName || normName === normalizeSearchText(activeQuery)) return false;
      if (seenSuggestionNames.has(normName)) return false;
      seenSuggestionNames.add(normName);
      return true;
    })
    .slice(0, 5);

  const isGateOnline = gate.status === 'ONLINE';
  // Kiểm tra có chip lạ vừa quét qua cổng không (boolean):
  // (1) có lastScannedUid && (2) khác (!==) UID đã bỏ qua && (3) chưa tồn tại (!) trong mảng products
  const hasUnknownChip =
    Boolean(gate.lastScannedUid) &&
    gate.lastScannedUid.toUpperCase() !== dismissedUnknownUid.toUpperCase() &&
    !products.some((p) => p.tagUid.toUpperCase() === gate.lastScannedUid.toUpperCase());

  const temp = environment.temperature;
  const hum = environment.humidity;
  const tempStatus = temp > 32 ? 'Hơi nóng' : temp < 18 ? 'Hơi lạnh' : 'Lý tưởng';
  const humStatus = hum > 75 ? 'Độ ẩm cao' : hum < 35 ? 'Hơi khô' : 'Ổn định';

  /* ----------------------------- Hành động ----------------------------- */
  const changeTab = (tab: TabType) => {
    if (tab === activeTab) return;
    haptic.light();
    setIsSearchFocused(false);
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

  // Thanh toán 1 sản phẩm (async trả về Promise<void>)
  const handlePayProduct = async (item: Product) => {
    animateLayout(); // Hiệu ứng chuyển mượt danh sách
    // Optimistic UI Update: .map() tạo mảng mới, đổi isPaid: true cho đúng sản phẩm có p.id === item.id (Product[])
    const updatedProducts = products.map((p) => (p.id === item.id ? { ...p, isPaid: true } : p));
    setProducts(updatedProducts);

    // Tạo chuỗi thời gian định dạng 'HH:MM DD/MM' (string), padStart(2, '0') thêm '0' đầu nếu < 10
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')} ${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}`;
    // Ghi atomic lên Firebase (chờ trả về boolean ok: true = thành công, false = lỗi)
    const ok = await payProductAndRecordTransaction(item.id, {
      productId: item.id,
      productName: item.name,
      price: item.price || 0, // || 0 dự phòng nếu price chưa có (number)
      tagLabel: item.tagLabel,
      icon: item.icon || '👕', // || '👕' dự phòng nếu icon rỗng (string)
      time: timeStr,
      timestamp: Date.now(), // Mốc thời gian mili-giây (number)
    });

    if (ok) {
      mqttService.sendGateCommand('SYNC'); // Báo ESP32 đồng bộ lại danh sách
      // Bỏ dấu tiếng Việt và thay ký tự '|' để tránh làm hỏng format gói tin MQTT
      const asciiName = toAsciiNoAccent(item.name).replace(/\|/g, ' ');
      const priceStr = `${item.price || 0}d`; // Chuỗi giá, VD: "250000d" (string)
      mqttService.sendGateCommand(`PAID|${asciiName}|${priceStr}`); // Gửi hóa đơn lên màn hình OLED ESP32
      const newRevenue = totalRevenue + (item.price || 0); // Cộng dồn doanh thu (number)
      haptic.success();
      showToast(
        'success',
        `Thanh toán thành công (+${formatCurrency(item.price || 0)})`,
        `${item.name} • Tổng doanh thu: ${formatCurrency(newRevenue)} (Nhấn để xem)`,
        () => changeTab('revenue') // Bấm vào Toast sẽ chuyển sang tab Doanh thu
      );
    } else {
      // Rollback: nếu ghi Firebase thất bại (!ok) thì trả isPaid về false
      setProducts((prev) => prev.map((p) => (p.id === item.id ? { ...p, isPaid: false } : p)));
      haptic.error();
      showToast('error', 'Lưu thanh toán thất bại', 'Không ghi được lên Firebase. Kiểm tra lại mạng!');
    }
  };

  // Đặt lại trạng thái CHƯA thanh toán (Refund/Reset)
  const handleRefundProduct = async (item: Product) => {
    animateLayout();
    // Optimistic UI Update: chuyển isPaid thành false ngay trên giao diện
    setProducts((prev) => prev.map((p) => (p.id === item.id ? { ...p, isPaid: false } : p)));
    const ok = await updateProductPayment(item.id, false); // Cập nhật lên Firebase (boolean)
    if (ok) {
      mqttService.sendGateCommand('SYNC'); // Đồng bộ xuống ESP32 để bật lại cảnh báo nếu qua cổng
      haptic.warning();
      showToast('info', 'Đã đặt lại chưa thanh toán', `Mang "${item.name}" qua cổng sẽ kích hoạt còi.`);
    } else {
      // Rollback về isPaid: true nếu lỗi mạng
      setProducts((prev) => prev.map((p) => (p.id === item.id ? { ...p, isPaid: true } : p)));
      haptic.error();
      showToast('error', 'Cập nhật thất bại', 'Không ghi được lên Firebase. Kiểm tra lại mạng!');
    }
  };

  // Xử lý nút Lưu trong AddProductModal (dùng chung cho cả Sửa và Thêm mới)
  const handleCreateProduct = async () => {
    // !newName.trim(): nếu chuỗi tên rỗng hoặc toàn khoảng trắng -> báo lỗi và return thoát sớm
    if (!newName.trim()) {
      haptic.error();
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên món đồ!');
      return;
    }

    // parseInt(newPrice, 10) ép chuỗi sang số nguyên hệ 10; || 200000 lấy giá mặc định nếu NaN (number)
    const parsedPrice = parseInt(newPrice, 10) || 200000;

    // Chế độ SỬA món đồ (khi editingProduct khác null — GIỮ NGUYÊN UID và nhãn chip)
    if (editingProduct) {
      const targetId = editingProduct.id; // ID sản phẩm cần sửa (string)
      const updated = {
        name: newName.trim(), // Tên mới (string)
        price: parsedPrice, // Giá mới (number)
        icon: newIcon, // Icon mới (string)
      };
      animateLayout();
      // Spread {...p, ...updated} giữ nguyên các field cũ của p, chỉ ghi đè name, price, icon
      setProducts((prev) =>
        prev.map((p) => (p.id === targetId ? { ...p, ...updated } : p))
      );
      setShowAddModal(false); // Đóng modal
      setEditingProduct(null); // Thoát chế độ sửa
      setNewName('');
      setNewPrice('250000');
      setNewUid('');

      const ok = await updateProductInfo(targetId, updated); // Lưu lên Firebase (boolean)
      if (ok) {
        mqttService.sendGateCommand('SYNC'); // Đồng bộ xuống ESP32
        haptic.success();
        showToast('success', 'Đã cập nhật món đồ', `${updated.name} • ${parsedPrice.toLocaleString('vi-VN')}đ`);
      } else {
        haptic.error();
        showToast('error', 'Lưu thất bại', 'Không cập nhật được lên Firebase!');
      }
      return; // Kết thúc hàm tại đây, không chạy xuống nhánh Thêm mới
    }

    // Nhánh THÊM MỚI: bắt buộc phải có mã UID chip RFID
    if (!newUid.trim()) {
      haptic.error();
      Alert.alert('Chưa có mã chip RFID', 'Vui lòng quẹt chip qua đầu đọc ESP32 để nhận mã UID!');
      return;
    }

    // Chuẩn hóa UID: cắt khoảng trắng 2 đầu, viết hoa, xóa mọi khoảng trắng giữa bằng Regex /\s+/g (string)
    const cleanUid = newUid.trim().toUpperCase().replace(/\s+/g, '');
    // .some() trả về true nếu có bất kỳ sản phẩm nào đã dùng cleanUid này
    if (products.some((p) => p.tagUid.toUpperCase() === cleanUid)) {
      haptic.error();
      Alert.alert('Trùng mã UID', `Mã chip "${cleanUid}" đã được gán cho sản phẩm khác!`);
      return;
    }

    // ? : nếu newTagLabel bị trùng thì gọi getNextTagLabel(products) lấy nhãn trống tiếp theo (string | null)
    const safeTagLabel =
      products.some((p) => p.tagLabel.trim().toLowerCase() === newTagLabel.trim().toLowerCase())
        ? getNextTagLabel(products)
        : newTagLabel.trim();

    // !safeTagLabel: nếu trả về null nghĩa là đã dùng hết cả 10 móc khóa (#1 - #10)
    if (!safeTagLabel) {
      haptic.error();
      Alert.alert('Đã dùng hết 10 chip', 'Bạn chỉ có tối đa 10 móc khóa (#1 – #10). Hãy xóa bớt món cũ trước!');
      return;
    }

    // Tạo object sản phẩm mới kiểu Product
    const newProd: Product = {
      id: Date.now().toString(), // Tạo ID duy nhất từ timestamp (string)
      name: newName.trim(),
      category: 'Thời trang thông minh',
      price: parseInt(newPrice, 10) || 200000,
      tagUid: cleanUid,
      tagLabel: safeTagLabel,
      isPaid: false, // Mặc định sản phẩm mới chưa thanh toán (boolean)
      icon: newIcon,
    };

    animateLayout();
    // [...prev, newProd]: copy mảng cũ và nối thêm newProd vào cuối (Product[])
    setProducts((prev) => [...prev, newProd]);
    setShowAddModal(false);
    setActiveTab('unpaid'); // Chuyển sang tab Chưa trả để thấy món vừa thêm

    setNewName('');
    setNewPrice('250000');
    setNewUid('');
    setNewTagLabel(`Móc khóa #${products.length + 2}`);

    haptic.success();
    showToast('success', 'Đã thêm món đồ mới', `${newProd.name} • UID ${newProd.tagUid}`);
    await addProduct(newProd); // Lưu sản phẩm mới lên Firebase
    mqttService.sendGateCommand('SYNC'); // Đồng bộ xuống ESP32
  };

  // Xóa sản phẩm có hộp thoại xác nhận
  const handleDeleteProduct = (item: Product) => {
    haptic.warning();
    Alert.alert('Xóa sản phẩm?', `"${item.name}" (UID: ${item.tagUid}) sẽ bị xóa khỏi hệ thống.`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          animateLayout();
          // .filter() giữ lại các phần tử có p.id !== item.id (loại bỏ item khỏi mảng)
          setProducts((prev) => prev.filter((p) => p.id !== item.id));
          showToast('info', 'Đã xóa sản phẩm', item.name);
          await deleteProduct(item.id); // Xóa trên Firebase
          mqttService.sendGateCommand('SYNC'); // Đồng bộ lại xuống ESP32
        },
      },
    ]);
  };

  // Mở modal ở chế độ SỬA: đổ dữ liệu item vào các state form rồi bật showAddModal
  const openEditModal = (item: Product) => {
    haptic.light();
    setEditingProduct(item); // Đánh dấu đang sửa item này
    setNewName(item.name);
    setNewPrice(String(item.price || 0)); // Ép số sang string cho TextInput
    setNewUid(item.tagUid);
    setNewTagLabel(item.tagLabel);
    setNewIcon(item.icon || '👕');
    setShowAddModal(true);
  };

  // Giả lập mang sản phẩm chưa trả qua cổng ESP32 (test báo động)
  const simulateGateScan = async (product: Product) => {
    const timeStr = new Date().toTimeString().split(' ')[0]; // Lấy chuỗi giờ 'HH:MM:SS' (string)
    const logEntry = {
      time: timeStr,
      productName: product.name,
      tagUid: product.tagUid,
      status: 'ALERT' as const, // 'as const' ép kiểu chính xác chuỗi literal 'ALERT'
      message: 'CẢNH BÁO: CHƯA THANH TOÁN! Kích hoạt còi báo động',
    };

    setAlertCount((prev) => prev + 1); // Tăng bộ đếm cảnh báo thêm 1 (number)
    mqttService.sendGateCommand('ALERT'); // Gửi lệnh hú còi xuống ESP32
    haptic.error();
    showToast('error', 'Cảnh báo báo động!', `${product.name} chưa thanh toán • Còi Buzzer hú`);
    // Bật popup TheftAlertModal toàn màn hình
    setTheftAlert({
      visible: true,
      productName: product.name,
      tagUid: product.tagUid,
      time: timeStr,
      price: product.price,
      productId: product.id,
    });
    await pushSecurityLog(logEntry); // Ghi log vi phạm lên Firebase
  };

  // Thanh toán nhanh từ popup cảnh báo trộm
  const handleTheftPayNow = async () => {
    if (!theftAlert) return; // Nếu không có cảnh báo thì thoát sớm
    // .find() tìm sản phẩm khớp productId hoặc tagUid (trả về Product | undefined)
    const prod = products.find(
      (p) =>
        p.id === theftAlert.productId ||
        p.tagUid.toUpperCase() === (theftAlert.tagUid || '').toUpperCase()
    );
    setTheftAlert(null); // Đóng popup cảnh báo
    if (prod) {
      await handlePayProduct(prod); // Gọi hàm thanh toán cho sản phẩm vừa tìm được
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

  // Thuật toán cấp phát nhãn chip tự động (#1..#10): trả về string hoặc null nếu hết chip
  const getNextTagLabel = (list: Product[]): string | null => {
    const usedNumbers = new Set<number>(); // Set<number> lưu tập các số móc khóa đang được dùng
    list.forEach((p) => {
      // Regex /#(\d+)/ tìm dấu '#' kèm các chữ số đứng sau
      const m = (p.tagLabel || '').match(/#(\d+)/);
      if (m) {
        usedNumbers.add(parseInt(m[1], 10)); // Thêm số tìm được (m[1]) vào Set
      }
    });
    // Duyệt từ 1 đến 10, chọn số nhỏ nhất chưa có trong Set (!usedNumbers.has(i))
    for (let i = 1; i <= 10; i++) {
      if (!usedNumbers.has(i)) {
        return `Móc khóa #${i}`;
      }
    }
    return null; // Đã dùng hết cả 10 chip
  };

  // Mở modal ở chế độ THÊM MỚI (prefillUid? là UID truyền sẵn nếu bấm từ banner chip lạ)
  const openAddModal = (prefillUid?: string) => {
    const nextLabel = getNextTagLabel(productsRef.current); // Xin nhãn trống tiếp theo (string | null)
    if (!nextLabel) {
      haptic.error();
      Alert.alert(
        'Đã dùng hết 10 chip',
        'Bạn chỉ có tối đa 10 móc khóa (#1 – #10). Hãy xóa bớt sản phẩm cũ trước khi thêm mới!'
      );
      return;
    }
    haptic.light();
    setEditingProduct(null); // null = chế độ Thêm mới
    setNewName('');
    setNewPrice('250000');
    // Tự động điền UID theo thứ tự ưu tiên: prefillUid -> chip lạ vừa quét -> rỗng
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
  const unreadSecurityCount = Math.max(0, totalLogCount - Object.keys(readLogIds).length);

  const TABS: TabItem[] = [
    { key: 'unpaid', label: 'Chưa trả', icon: 'cart-outline', iconActive: 'cart', count: unpaidProducts.length },
    { key: 'paid', label: 'Đã trả', icon: 'bag-check-outline', iconActive: 'bag-check', count: paidProducts.length },
    { key: 'environment', label: 'Môi trường', icon: 'leaf-outline', iconActive: 'leaf', count: 0 },
    { key: 'security', label: 'An ninh', icon: 'shield-outline', iconActive: 'shield-checkmark', count: unreadSecurityCount },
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
          onDismissUnknownChip={() => setDismissedUnknownUid(gate.lastScannedUid)}
        />

        {/* Thanh tìm kiếm (tab Chưa trả / Đã trả - search mềm + gợi ý riêng mỗi tab) */}
        {(activeTab === 'unpaid' || activeTab === 'paid') && (
          <View>
            <View style={styles.searchBar}>
              <Ionicons name="search" size={18} color={COLORS.inkMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder={
                  activeTab === 'paid'
                    ? 'Tìm trong danh sách đã thanh toán...'
                    : 'Tìm trong danh sách chưa thanh toán...'
                }
                placeholderTextColor={COLORS.inkMuted}
                value={activeQuery}
                onChangeText={(text) => {
                  setActiveQuery(text);
                  setIsSearchFocused(true);
                }}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 150)}
                autoCorrect={false}
              />
              {activeQuery ? (
                <Pressable
                  onPress={() => {
                    setActiveQuery('');
                    setIsSearchFocused(true);
                  }}
                  hitSlop={10}
                >
                  <Ionicons name="close-circle" size={18} color={COLORS.inkMuted} />
                </Pressable>
              ) : null}
            </View>

            {isSearchFocused && activeQuery.trim().length > 0 && activeSuggestions.length > 0 && (
              <View style={styles.searchSuggestionsBox}>
                {activeSuggestions.map((item, idx) => (
                  <Pressable
                    key={item.id}
                    style={[
                      styles.searchSuggestionItem,
                      idx === activeSuggestions.length - 1 && { borderBottomWidth: 0 },
                    ]}
                    onPress={() => {
                      haptic.light();
                      setActiveQuery(item.name);
                      setIsSearchFocused(false);
                      Keyboard.dismiss();
                    }}
                  >
                    <Text style={styles.searchSuggestionIcon}>{item.icon || '🏷️'}</Text>
                    <View style={styles.searchSuggestionTextWrap}>
                      <Text style={styles.searchSuggestionTitle} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.searchSuggestionSub} numberOfLines={1}>
                        {item.tagLabel} • {item.tagUid}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ================= TAB 1: CHƯA THANH TOÁN ================= */}
        {activeTab === 'unpaid' && (
          <UnpaidTab
            visibleUnpaid={visibleUnpaid}
            query={unpaidQuery}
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
            query={paidQuery}
            onEditProduct={openEditModal}
            onRefundProduct={handleRefundProduct}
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
              setReadLogIds({});
              setTotalLogCount(0);
              setAlertCount(0);
            }}
            readLogIds={readLogIds}
            onReadLog={(log) => {
              if (readLogIds[log.id]) return;
              haptic.light();
              setReadLogIds((prev) => ({ ...prev, [log.id]: true }));
              setAlertCount((prev) => Math.max(0, prev - 1));
            }}
            onReadAllLogs={async () => {
              haptic.light();
              const allIds = await fetchAllLogIds();
              if (allIds.length > 0) {
                const nextRead: Record<string, boolean> = {};
                allIds.forEach((id) => {
                  nextRead[id] = true;
                });
                setReadLogIds(nextRead);
                setTotalLogCount(allIds.length);
              }
              setAlertCount(0);
            }}
            onTotalLogsChange={setTotalLogCount}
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
