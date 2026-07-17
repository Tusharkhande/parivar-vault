import React, { useState, useEffect, useMemo, forwardRef, useImperativeHandle } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Modal, TouchableWithoutFeedback } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSpring, runOnJS } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';
import MonthYearPicker from './MonthYearPicker';

const { width, height } = Dimensions.get('window');
const CELL_SIZE = Math.floor((width - 48) / 7);

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const CalendarPicker = forwardRef(({ initialDate, minDate, maxDate, onSelect, onClose }, ref) => {
  const fontFamily = useLanguageFont();
  const { t } = useTranslation();

  const [visible, setVisible] = useState(false);
  const [currentDate, setCurrentDate] = useState(initialDate || new Date());
  const [selectedDate, setSelectedDate] = useState(initialDate || null);
  
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' | 'monthYear'

  const translateY = useSharedValue(height);

  useImperativeHandle(ref, () => ({
    present: () => {
      setVisible(true);
      if (initialDate) {
        setCurrentDate(new Date(initialDate));
        setSelectedDate(new Date(initialDate));
      }
      setViewMode('calendar');
    },
    dismiss: () => {
      handleClose();
    }
  }));

  useEffect(() => {
    if (visible) {
      translateY.value = withTiming(0, { duration: 250 });
    } else {
      translateY.value = withTiming(height, { duration: 250 });
    }
  }, [visible]);

  const handleClose = () => {
    translateY.value = withTiming(height, { duration: 250 }, (isFinished) => {
      if (isFinished) {
        runOnJS(setVisible)(false);
        if (onClose) runOnJS(onClose)();
      }
    });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const month = currentDate.getMonth();
  const year = currentDate.getFullYear();

  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const handleDayPress = (date) => {
    if (isDisabled(date)) return;
    setSelectedDate(date);
  };

  const handleConfirm = () => {
    if (selectedDate) {
      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const day = String(selectedDate.getDate()).padStart(2, '0');
      onSelect(`${year}-${month}-${day}`);
      handleClose();
    }
  };

  const isToday = (date) => {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  };

  const isSelected = (date) => {
    if (!selectedDate) return false;
    return date.getDate() === selectedDate.getDate() &&
           date.getMonth() === selectedDate.getMonth() &&
           date.getFullYear() === selectedDate.getFullYear();
  };

  const isDisabled = (date) => {
    const time = date.getTime();
    if (minDate && time < minDate.getTime() && !isSameDay(date, minDate)) return true;
    if (maxDate && time > maxDate.getTime() && !isSameDay(date, maxDate)) return true;
    return false;
  };

  const isSameDay = (d1, d2) => {
    return d1.getDate() === d2.getDate() && d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear();
  };

  const getDaysInMonth = (m, y) => {
    const days = [];
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const daysInPrevMonth = new Date(y, m, 0).getDate();

    for (let i = firstDay - 1; i >= 0; i--) {
      days.push({ date: new Date(y, m - 1, daysInPrevMonth - i), day: daysInPrevMonth - i, isCurrentMonth: false });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ date: new Date(y, m, i), day: i, isCurrentMonth: true });
    }
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({ date: new Date(y, m + 1, i), day: i, isCurrentMonth: false });
    }
    return days;
  };

  const daysGrid = useMemo(() => getDaysInMonth(month, year), [month, year]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.container}>
        <TouchableWithoutFeedback onPress={handleClose}>
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>
        <Animated.View style={[styles.sheetContainer, animatedStyle]}>
        <View style={styles.indicatorContainer}>
          <View style={styles.indicator} />
        </View>

        {viewMode === 'calendar' ? (
          <>
            <View style={styles.header}>
              <TouchableOpacity onPress={handlePrevMonth} style={styles.navBtn}>
                <Icon name="chevron-left" size={28} color={COLORS.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setViewMode('monthYear')} style={styles.monthYearBtn}>
                <Text style={[styles.monthText, { fontFamily }]}>{MONTHS[month]}</Text>
                <Text style={[styles.yearText, { fontFamily }]}>{year}</Text>
                <Icon name="menu-down" size={24} color={COLORS.primary} style={{ marginLeft: 2 }} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleNextMonth} style={styles.navBtn}>
                <Icon name="chevron-right" size={28} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.weekdaysRow}>
              {WEEKDAYS.map(wd => (
                <View key={wd} style={styles.weekdayCell}>
                  <Text style={[styles.weekdayText, { fontFamily }]}>{wd}</Text>
                </View>
              ))}
            </View>

            <View style={styles.grid}>
              {daysGrid.map((item, index) => {
                const disabled = isDisabled(item.date);
                const today = isToday(item.date);
                const selected = isSelected(item.date);

                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.dayCell,
                      today && !selected && styles.dayCellToday,
                      selected && styles.dayCellSelected
                    ]}
                    onPress={() => handleDayPress(item.date)}
                    activeOpacity={0.7}
                    disabled={disabled}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        { fontFamily },
                        !item.isCurrentMonth && styles.dayTextOut,
                        today && !selected && styles.dayTextToday,
                        selected && styles.dayTextSelected,
                        disabled && styles.dayTextDisabled
                      ]}
                    >
                      {item.day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={handleClose}>
                <Text style={[styles.cancelText, { fontFamily }]}>{t('common.cancel', 'Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.confirmBtn, !selectedDate && styles.confirmBtnDisabled]} 
                onPress={handleConfirm}
                disabled={!selectedDate}
              >
                <Text style={[styles.confirmText, { fontFamily }]}>{t('common.confirm', 'Confirm')}</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={styles.monthYearContainer}>
            <MonthYearPicker 
              minYear={minDate ? minDate.getFullYear() : 1900}
              maxYear={maxDate ? maxDate.getFullYear() : 2099}
              selectedMonth={month}
              selectedYear={year}
              onConfirm={(m, y) => {
                setCurrentDate(new Date(y, m, 1));
                setViewMode('calendar');
              }}
              onCancel={() => setViewMode('calendar')}
            />
          </View>
        )}
      </Animated.View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheetContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 8,
    ...SHADOWS.lg,
  },
  indicatorContainer: {
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: 8,
  },
  indicator: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  navBtn: {
    padding: 8,
  },
  monthYearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: COLORS.primary + '10',
    borderRadius: RADIUS.md,
  },
  monthText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
    marginRight: 6,
  },
  yearText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  weekdaysRow: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    marginBottom: 8,
  },
  weekdayCell: {
    width: CELL_SIZE,
    alignItems: 'center',
  },
  weekdayText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 24,
  },
  dayCell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: CELL_SIZE / 2,
    marginVertical: 2,
  },
  dayCellToday: {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  dayCellSelected: {
    backgroundColor: COLORS.saffron,
  },
  dayText: {
    fontSize: 16,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  dayTextOut: {
    color: COLORS.textMuted,
  },
  dayTextToday: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  dayTextSelected: {
    color: COLORS.white,
    fontWeight: '700',
  },
  dayTextDisabled: {
    color: COLORS.border,
  },
  actionRow: {
    flexDirection: 'row',
    padding: 24,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  cancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  confirmBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: RADIUS.lg,
  },
  confirmBtnDisabled: {
    backgroundColor: COLORS.border,
  },
  confirmText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
  monthYearContainer: {
    height: 400,
  }
});

export default CalendarPicker;
