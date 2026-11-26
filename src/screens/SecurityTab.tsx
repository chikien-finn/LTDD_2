import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ActivityIndicator, Alert, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GateStatus, ScanLog, fetchLogPage, clearFirebaseLogs } from '../firebase/databaseService';
import { COLORS } from '../styles/theme';
import { securityStyles as styles } from '../styles/security_style';
import { PulseDot, EmptyState, ScalePress, IconName } from '../ui/components';
import { SectionHeader } from '../components/SectionHeader';
import { formatLogTime } from '../utils/helpers';

const PAGE_SIZE = 10;

type SecurityTabProps = {
  gate: GateStatus;
  isMqttConnected: boolean;
  onSendGate: (cmd: 'OPEN' | 'CLOSE') => void;
  logs?: ScanLog[];
  onClearLogs?: () => void;
  readLogIds?: Record<string, boolean>;
  onReadLog?: (log: ScanLog) => void;
  onReadAllLogs?: () => void;
  onTotalLogsChange?: (total: number) => void;
};

export function SecurityTab({
  gate,
  isMqttConnected,
  onSendGate,
  onClearLogs,
  readLogIds = {},
  onReadLog,
  onReadAllLogs,
  onTotalLogsChange,
}: SecurityTabProps) {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalLogs, setTotalLogs] = useState<number>(0);
  const [pageLogs, setPageLogs] = useState<ScanLog[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const onTotalLogsChangeRef = React.useRef(onTotalLogsChange);
  onTotalLogsChangeRef.current = onTotalLogsChange;

  const loadPage = useCallback(async (page: number) => {
    setIsLoading(true);
    const result = await fetchLogPage(page, PAGE_SIZE);
    setPageLogs(result.logs);
    setTotalPages(result.totalPages);
    setTotalLogs(result.totalLogs);
    setCurrentPage(result.currentPage);
    onTotalLogsChangeRef.current?.(result.totalLogs);
    setIsLoading(false);
  }, []);

  // Tải trang 1 khi màn hình an ninh được mở
  useEffect(() => {
    loadPage(1);
  }, [loadPage]);

  // Tự động tải lại trang 1 khi có lượt quét thẻ mới từ ESP32
  useEffect(() => {
    if (gate.lastScannedUid) {
      loadPage(1);
    }
  }, [gate.lastScannedUid, loadPage]);

  const handleClearLogs = () => {
    Alert.alert(
      'Xóa lịch sử quét',
      'Bạn có chắc chắn muốn xóa toàn bộ lịch sử quét trên máy chủ?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa hết',
          style: 'destructive',
          onPress: async () => {
            setIsLoading(true);
            await clearFirebaseLogs();
            await loadPage(1);
            onClearLogs?.();
          },
        },
      ]
    );
  };

  const s = gate.lastScannedStatus;
  const tone =
    s === 'ALERT'
      ? { c: COLORS.rose, icon: 'warning-outline' as IconName, label: 'CẢNH BÁO AN NINH' }
      : s === 'PASS'
      ? { c: COLORS.sage, icon: 'shield-checkmark-outline' as IconName, label: 'HỢP LỆ' }
      : { c: COLORS.primary, icon: 'scan-outline' as IconName, label: 'SẴN SÀNG' };

  const isFirstPage = currentPage <= 1;
  const isLastPage = currentPage >= totalPages;

  return (
    <View>
      <SectionHeader
        title="Cổng kiểm soát RFID & Barrier"
        subtitle="Hệ thống RC522 & Servo SG90 thời gian thực"
      />

      {/* Trạng thái cổng */}
      <View style={styles.gateCard}>
        <View
          style={[
            styles.gateIcon,
            s === 'ALERT' ? styles.gateIconAlert : s === 'PASS' ? styles.gateIconPass : styles.gateIconReady,
          ]}
        >
          <Ionicons name={tone.icon} size={24} color={tone.c} />
        </View>
        <View style={styles.gateInfo}>
          <View
            style={[
              styles.pill,
              s === 'ALERT' ? styles.gatePillAlert : s === 'PASS' ? styles.gatePillPass : styles.gatePillReady,
            ]}
          >
            <Text
              style={[
                styles.pillText,
                s === 'ALERT' ? styles.gatePillTextAlert : s === 'PASS' ? styles.gatePillTextPass : styles.gatePillTextReady,
              ]}
            >
              {tone.label}
            </Text>
          </View>
          <Text style={styles.gateMsg} numberOfLines={2}>
            {gate.lastMessage || 'Cổng an ninh sẵn sàng'}
          </Text>
          {Boolean(gate.lastScannedUid) && (
            <View style={styles.gateMeta}>
              <Ionicons name="hardware-chip-outline" size={12} color={COLORS.inkMuted} />
              <Text style={styles.gateUid}>{gate.lastScannedUid}</Text>
              <View style={styles.dotSep} />
              <Ionicons name="time-outline" size={12} color={COLORS.inkMuted} />
              <Text style={styles.gateTime} numberOfLines={1}>
                {gate.lastSeen}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Điều khiển MQTT */}
      <View style={styles.mqttCard}>
        <View style={styles.mqttHead}>
          <View style={styles.mqttHeadIcon}>
            <Ionicons name="git-network-outline" size={18} color={COLORS.primary} />
          </View>
          <View style={styles.flex1}>
            <Text style={styles.mqttTitle}>Điều khiển Barrier</Text>
            <Text style={styles.mqttSub}>ESP32 Servo • Realtime MQTT</Text>
          </View>
          <View
            style={[
              styles.pill,
              isMqttConnected ? styles.pillPaid : styles.pillUnpaid,
            ]}
          >
            {isMqttConnected ? <PulseDot color={COLORS.sage} size={6} /> : null}
            <Text
              style={[
                styles.pillText,
                isMqttConnected ? styles.pillTextPaid : styles.actionTextMuted,
              ]}
            >
              {isMqttConnected ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>

        <View style={styles.mqttBtns}>
          <ScalePress style={[styles.mqttBtn, styles.mqttBtnOpen]} onPress={() => onSendGate('OPEN')}>
            <Ionicons name="lock-open-outline" size={18} color="#FFFFFF" />
            <Text style={styles.mqttBtnText}>Mở cổng</Text>
          </ScalePress>
          <ScalePress style={[styles.mqttBtn, styles.mqttBtnClose]} onPress={() => onSendGate('CLOSE')}>
            <Ionicons name="lock-closed-outline" size={18} color="#FFFFFF" />
            <Text style={styles.mqttBtnText}>Đóng cổng</Text>
          </ScalePress>
        </View>
      </View>

      {/* Lịch sử quét */}
      <View style={styles.logHead}>
        <View style={styles.flex1}>
          <Text style={styles.sectionTitle}>Lịch sử quét</Text>
          {totalLogs > 0 && (
            <Text style={styles.paginationMetaText}>
              Trang {currentPage}/{totalPages} • {totalLogs} lượt quét
            </Text>
          )}
        </View>
        <View style={styles.logActionRow}>
          <ScalePress
            style={styles.refreshBtn}
            onPress={() => loadPage(currentPage)}
            disabled={isLoading}
          >
            <Ionicons name="refresh-outline" size={13} color={COLORS.inkSoft} />
            <Text style={styles.refreshBtnText}>Làm mới</Text>
          </ScalePress>
          {totalLogs > 0 && (
            <>
              <ScalePress
                style={styles.refreshBtn}
                onPress={onReadAllLogs}
                disabled={isLoading}
              >
                <Ionicons name="checkmark-done-outline" size={13} color={COLORS.inkSoft} />
                <Text style={styles.refreshBtnText}>Đọc tất cả</Text>
              </ScalePress>
              <ScalePress style={styles.clearBtn} onPress={handleClearLogs} disabled={isLoading}>
                <Ionicons name="trash-outline" size={13} color={COLORS.inkSoft} />
                <Text style={styles.clearBtnText}>Xóa</Text>
              </ScalePress>
            </>
          )}
        </View>
      </View>

      {/* Danh sách nhật ký quét theo phân trang */}
      {isLoading ? (
        <View style={styles.pageLoadingBox}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.pageLoadingText}>Đang tải trang {currentPage}...</Text>
        </View>
      ) : pageLogs.length === 0 ? (
        <EmptyState
          icon="shield-outline"
          title="Chưa có lượt quét nào"
          desc="Khi bạn quẹt thẻ qua đầu đọc RC522 của ESP32, nhật ký sẽ hiển thị tại đây."
        />
      ) : (
        <View>
          {pageLogs.map((log, idx, arr) => {
            const isAlert = log.status === 'ALERT';
            const isRead = Boolean(readLogIds[log.id]);
            return (
              <View key={log.id} style={styles.tlRow}>
                <View style={styles.tlRail}>
                  <View style={[styles.tlDot, isAlert ? styles.tlDotAlert : styles.tlDotPass]}>
                    <Ionicons name={isAlert ? 'warning' : 'checkmark'} size={11} color="#FFFFFF" />
                  </View>
                  {idx < arr.length - 1 ? <View style={styles.tlLine} /> : null}
                </View>
                <Pressable
                  style={[
                    styles.tlCard,
                    isRead
                      ? styles.tlCardRead
                      : isAlert
                        ? styles.tlCardUnreadAlert
                        : styles.tlCardUnread,
                  ]}
                  onPress={() => onReadLog?.(log)}
                >
                  <View style={styles.tlTop}>
                    <View style={styles.tlStatusRow}>
                      {!isRead && <View style={styles.tlUnreadDot} />}
                      <Text style={[styles.tlStatus, isAlert ? styles.tlStatusAlert : styles.tlStatusPass]}>
                        {isAlert ? 'Cảnh báo trộm' : 'Qua cổng hợp lệ'}
                      </Text>
                    </View>
                    <Text style={styles.tlTime} numberOfLines={1}>
                      {formatLogTime(log.time)}
                    </Text>
                  </View>
                  <Text style={styles.tlProduct} numberOfLines={1}>
                    {log.productName}
                  </Text>
                  <View style={styles.tlMeta}>
                    <Ionicons name="radio-outline" size={12} color={COLORS.inkMuted} />
                    <Text style={styles.tlUid}>{log.tagUid}</Text>
                  </View>
                  {log.message ? (
                    <Text style={styles.tlMsg} numberOfLines={2}>
                      {log.message}
                    </Text>
                  ) : null}
                </Pressable>
              </View>
            );
          })}

          {/* Thanh chuyển trang (Pagination Controls) */}
          {totalPages > 1 && (
            <View style={styles.paginationWrap}>
              <View style={styles.paginationControls}>
                <ScalePress
                  style={[styles.pageBtnNav, isFirstPage && styles.pageBtnDisabled]}
                  onPress={() => loadPage(1)}
                  disabled={isFirstPage || isLoading}
                >
                  <Ionicons name="play-back" size={13} color={isFirstPage ? COLORS.inkMuted : COLORS.ink} />
                </ScalePress>

                <ScalePress
                  style={[styles.pageBtn, isFirstPage && styles.pageBtnDisabled]}
                  onPress={() => loadPage(currentPage - 1)}
                  disabled={isFirstPage || isLoading}
                >
                  <Ionicons name="chevron-back" size={14} color={isFirstPage ? COLORS.inkMuted : COLORS.ink} />
                  <Text style={[styles.pageBtnText, isFirstPage && styles.pageBtnTextDisabled]}>Trước</Text>
                </ScalePress>

                <View style={styles.pageBadge}>
                  <Text style={styles.pageBadgeText}>{currentPage} / {totalPages}</Text>
                </View>

                <ScalePress
                  style={[styles.pageBtn, isLastPage && styles.pageBtnDisabled]}
                  onPress={() => loadPage(currentPage + 1)}
                  disabled={isLastPage || isLoading}
                >
                  <Text style={[styles.pageBtnText, isLastPage && styles.pageBtnTextDisabled]}>Sau</Text>
                  <Ionicons name="chevron-forward" size={14} color={isLastPage ? COLORS.inkMuted : COLORS.ink} />
                </ScalePress>

                <ScalePress
                  style={[styles.pageBtnNav, isLastPage && styles.pageBtnDisabled]}
                  onPress={() => loadPage(totalPages)}
                  disabled={isLastPage || isLoading}
                >
                  <Ionicons name="play-forward" size={13} color={isLastPage ? COLORS.inkMuted : COLORS.ink} />
                </ScalePress>
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );
}
