import React, { useState, useRef, useEffect, useMemo } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Keyboard } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';
import CalendarPicker from './CalendarPicker';

// Helper to format ISO to "21 Jun 1990"
const formatReadableDate = (isoString) => {
  if (!isoString) return '';
  const [y, m, d] = isoString.split('-');
  const date = new Date(y, parseInt(m) - 1, d);
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

const DateInputField = ({ mode, value, onChange, label, required, error, hideBorder, hideLabel, hideIconLeft, hideIconRight, inputStyle }) => {
  const fontFamily = useLanguageFont();
  const { t } = useTranslation();
  const calendarRef = useRef(null);

  // Local state for the text input
  const [inputText, setInputText] = useState('');
  const [localError, setLocalError] = useState(null);
  const [isFocused, setIsFocused] = useState(false);

  // Setup Min/Max dates based on mode
  const { minDate, maxDate, defaultDate } = useMemo(() => {
    const today = new Date();
    today.setHours(0,0,0,0);
    
    if (mode === 'dob') {
      return { 
        minDate: new Date(1900, 0, 1), 
        maxDate: today, 
        defaultDate: new Date(1990, 0, 1) 
      };
    } else if (mode === 'expiry') {
      const nextYear = new Date(today);
      nextYear.setFullYear(today.getFullYear() + 1);
      return { 
        minDate: new Date(1900, 0, 1), 
        maxDate: new Date(2099, 11, 31), 
        defaultDate: nextYear 
      };
    } else {
      // 'field' mode
      return { 
        minDate: new Date(1900, 0, 1), 
        maxDate: new Date(2099, 11, 31), 
        defaultDate: today 
      };
    }
  }, [mode]);

  // Sync prop value to local text when changed externally
  useEffect(() => {
    if (value) {
      const [y, m, d] = value.split('-');
      setInputText(`${d} / ${m} / ${y}`);
      setLocalError(null);
    } else if (!isFocused) {
      setInputText('');
    }
  }, [value, isFocused]);

  const formatDateInput = (text) => {
    const digits = text.replace(/\D/g, '').slice(0, 8);
    let formatted = '';
    if (digits.length >= 1) formatted = digits.slice(0, 2);
    if (digits.length >= 3) formatted += ' / ' + digits.slice(2, 4);
    if (digits.length >= 5) formatted += ' / ' + digits.slice(4, 8);
    return formatted;
  };

  const handleTextChange = (text) => {
    // If they press backspace across the slash, we want natural behaviour, but simple replace handles most
    // A slightly better approach is to only format if they are typing forward, but standard replace works well enough
    if (localError) setLocalError(null);
    const formatted = formatDateInput(text);
    setInputText(formatted);
  };

  const isValidDateStr = (d, m, y) => {
    const day = parseInt(d, 10);
    const month = parseInt(m, 10);
    const year = parseInt(y, 10);
    
    if (month < 1 || month > 12) return false;
    const dateObj = new Date(year, month - 1, day);
    return dateObj.getDate() === day && dateObj.getMonth() === month - 1 && dateObj.getFullYear() === year;
  };

  const handleBlur = () => {
    setIsFocused(false);
    
    if (!inputText) {
      if (required) setLocalError(t('common.pleaseSelectDate', 'Please select a date'));
      onChange(null);
      return;
    }

    const cleaned = inputText.replace(/[^0-9]/g, '');
    
    if (cleaned.length !== 8) {
      setLocalError(t('common.invalidDate', 'Invalid date format'));
      onChange(null);
      return;
    }

    const d = parseInt(cleaned.slice(0, 2), 10);
    const m = parseInt(cleaned.slice(2, 4), 10);
    const y = parseInt(cleaned.slice(4, 8), 10);

    const isValidDate = (day, month, year) => {
      if (month < 1 || month > 12) return false;
      const daysInMonth = new Date(year, month, 0).getDate();
      if (day < 1 || day > daysInMonth) return false;
      
      const dt = new Date(year, month - 1, day);
      return dt.getDate() === day && dt.getMonth() === month - 1 && dt.getFullYear() === year;
    };

    if (!isValidDate(d, m, y)) {
      setLocalError(t('common.invalidDate', 'Invalid date format'));
      onChange(null);
      return;
    }

    const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dateObj = new Date(y, m - 1, d);
    
    if (dateObj.getTime() < minDate.getTime()) {
      setLocalError('Date is too far in the past');
      return;
    }
    
    if (dateObj.getTime() > maxDate.getTime()) {
      setLocalError(mode === 'dob' ? 'Date of birth cannot be in the future' : 'Date is too far in the future');
      return;
    }

    setLocalError(null);
    onChange(dateStr);
  };

  const openCalendar = () => {
    Keyboard.dismiss();
    calendarRef.current?.present();
  };

  const displayError = error || localError;

  return (
    <View style={styles.container}>
      {!hideLabel && (
        <Text style={[styles.label, { fontFamily }]}>
          {label} {required && <Text style={styles.requiredStar}>*</Text>}
        </Text>
      )}
      
      <View style={[
        styles.inputContainer,
        hideBorder && styles.inputContainerNoBorder,
        displayError && styles.inputError,
        isFocused && !hideBorder && styles.inputFocused,
        value && !isFocused && !displayError && !hideBorder && styles.inputHasValue
      ]}>
        {!hideIconLeft && <Icon name="calendar-blank" size={20} color={COLORS.primary} style={styles.iconLeft} />}
        
        {isFocused ? (
          <TextInput
            style={[styles.input, { fontFamily }, inputStyle]}
            value={inputText}
            onChangeText={handleTextChange}
            onFocus={() => setIsFocused(true)}
            onBlur={handleBlur}
            keyboardType="numeric"
            placeholder="DD / MM / YYYY"
            placeholderTextColor={COLORS.textMuted}
            maxLength={14}
          />
        ) : (
          <TouchableOpacity 
            style={styles.mockInput} 
            activeOpacity={1} 
            onPress={() => setIsFocused(true)}
          >
            <Text style={[styles.inputText, !value && styles.placeholderText, { fontFamily }, inputStyle]}>
              {value ? formatReadableDate(value) : "DD / MM / YYYY"}
            </Text>
          </TouchableOpacity>
        )}

        {!hideIconRight && (
          <TouchableOpacity style={styles.iconRight} onPress={openCalendar} hitSlop={{top:10, bottom:10, left:10, right:10}}>
            <Icon name="calendar-month" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        )}
      </View>

      {!!displayError && (
        <Text style={[styles.errorText, { fontFamily }]}>{displayError}</Text>
      )}

      <CalendarPicker
        ref={calendarRef}
        initialDate={value ? new Date(value) : defaultDate}
        minDate={minDate}
        maxDate={maxDate}
        onSelect={(isoDate) => {
          setLocalError(null);
          onChange(isoDate);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    // Parent should handle spacing
  },
  label: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 8,
  },
  requiredStar: {
    color: COLORS.error,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  inputContainerNoBorder: {
    borderWidth: 0,
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  inputFocused: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    paddingHorizontal: 15,
  },
  inputHasValue: {
    borderColor: COLORS.primary,
  },
  inputError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.errorSoft + '30',
  },
  iconLeft: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    padding: 0,
    fontWeight: '500',
  },
  mockInput: {
    flex: 1,
    justifyContent: 'center',
  },
  inputText: {
    fontSize: 15,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  placeholderText: {
    color: COLORS.textMuted,
  },
  iconRight: {
    marginLeft: 12,
    padding: 4,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 12,
    marginTop: 6,
  },
});

export default DateInputField;
