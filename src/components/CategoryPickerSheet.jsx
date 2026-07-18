import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TouchableWithoutFeedback, Dimensions, ScrollView } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, runOnJS } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, SHADOWS, CATEGORY_COLORS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { CATEGORIES, getCategoryTransKey } from '../constants/templates';

const TEMPLATE_ICONS = {
  'Aadhaar': 'card-account-details', 'PAN': 'card-account-details-outline',
  'Passport': 'passport', 'Voter ID': 'vote', 'Driving Licence': 'car',
  'Ration Card': 'food-variant', 'Property Papers': 'home-city',
  'Electricity Bill': 'lightning-bolt', 'Vehicle RC': 'car-key',
  'Pollution Certificate': 'leaf', 'Insurance Policy': 'shield-check',
  'School/College Certificate': 'school', 'Medical Record': 'medical-bag', 'Other': 'file-document',
};

const { height } = Dimensions.get('window');

const CategoryPickerSheet = ({ visible, selectedCategory, onClose, onSelect }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const translateY = useSharedValue(height);

  useEffect(() => {
    if (visible) {
      translateY.value = withTiming(0, { duration: 250 });
    } else {
      translateY.value = withTiming(height, { duration: 250 });
    }
  }, [visible]);

  const handleClose = (category) => {
    translateY.value = withTiming(height, { duration: 250 }, (isFinished) => {
      if (isFinished) {
        runOnJS(onClose)();
        if (category) {
          runOnJS(onSelect)(category);
        }
      }
    });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => handleClose()}>
      <TouchableWithoutFeedback onPress={() => handleClose()}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <Animated.View style={[styles.sheet, animatedStyle]}>
              <View style={styles.handleWrap}>
                <View style={styles.handle} />
              </View>

              <View style={styles.header}>
                <Text style={[styles.title, { fontFamily }]}>{t('documents.chooseType', 'Choose Document Type')}</Text>
              </View>

              <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
                {CATEGORIES.map(cat => {
                  const isSelected = selectedCategory === cat;
                  const color = CATEGORY_COLORS[cat] || COLORS.indigo;
                  const catTransKey = getCategoryTransKey(cat);
                  const catTranslated = t(`documents.categories.${catTransKey}`, cat);
                  
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.templateCard, isSelected && { borderColor: color, borderWidth: 2, backgroundColor: color + '08' }]}
                      onPress={() => handleClose(cat)}
                    >
                      <Icon name={TEMPLATE_ICONS[cat] || 'file-document'} size={24} color={color} />
                      <Text style={[styles.templateLabel, { color: isSelected ? color : COLORS.textPrimary, fontFamily }]} numberOfLines={2}>{catTranslated}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

            </Animated.View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: RADIUS['2xl'],
    borderTopRightRadius: RADIUS['2xl'],
    paddingBottom: 32,
    maxHeight: height * 0.85,
    ...SHADOWS.lg,
  },
  handleWrap: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    justifyContent: 'space-between',
    paddingBottom: 24,
  },
  templateCard: {
    width: '48%',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
    shadowOpacity: 0.03,
  },
  templateLabel: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default CategoryPickerSheet;
