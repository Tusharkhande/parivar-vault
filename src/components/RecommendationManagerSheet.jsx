import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, Switch } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import BottomSheetContainer from './ui/BottomSheetContainer';
import PrimaryButton from './ui/PrimaryButton';
import { CATEGORIES } from '../constants/templates';
import { getDefaultRecommendations } from '../config/recommendations';

const RecommendationManagerSheet = ({ visible, onClose, member, onSave }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  const [disabled, setDisabled] = useState(new Set());
  const [enabled, setEnabled] = useState(new Set());

  useEffect(() => {
    if (visible && member) {
      const overrides = member.healthOverrides || { disabled: [], enabled: [] };
      setDisabled(new Set(overrides.disabled || []));
      setEnabled(new Set(overrides.enabled || []));
    }
  }, [visible, member]);

  if (!member) return null;

  const baseRecommendations = getDefaultRecommendations(member.relation);

  const toggleCategory = (category, isBaseRecommended) => {
    if (isBaseRecommended) {
      const newDisabled = new Set(disabled);
      if (newDisabled.has(category)) {
        newDisabled.delete(category);
      } else {
        newDisabled.add(category);
      }
      setDisabled(newDisabled);
    } else {
      const newEnabled = new Set(enabled);
      if (newEnabled.has(category)) {
        newEnabled.delete(category);
      } else {
        newEnabled.add(category);
      }
      setEnabled(newEnabled);
    }
  };

  const handleSave = () => {
    onSave({
      disabled: Array.from(disabled),
      enabled: Array.from(enabled)
    });
    onClose();
  };

  const applicableCategories = [];
  const optionalCategories = [];

  CATEGORIES.forEach(cat => {
    const isBaseRecommended = baseRecommendations.includes(cat);
    const isActive = isBaseRecommended ? !disabled.has(cat) : enabled.has(cat);
    
    if (isActive) {
      applicableCategories.push({ name: cat, isBaseRecommended, isActive });
    } else {
      optionalCategories.push({ name: cat, isBaseRecommended, isActive });
    }
  });

  const renderCategoryRow = ({ name, isBaseRecommended, isActive }) => {
    const catName = t(`documents.categories.${name.toLowerCase().replace(/[^a-zA-Z]/g, '')}`, name);
    return (
      <TouchableOpacity 
        key={name}
        style={styles.categoryRow} 
        onPress={() => toggleCategory(name, isBaseRecommended)}
        activeOpacity={0.7}
      >
        <Text style={[styles.categoryName, { fontFamily }]}>{catName}</Text>
        <Switch
          value={isActive}
          onValueChange={() => toggleCategory(name, isBaseRecommended)}
          trackColor={{ false: COLORS.borderLight, true: COLORS.primary + '80' }}
          thumbColor={isActive ? COLORS.primary : '#f4f3f4'}
        />
      </TouchableOpacity>
    );
  };

  return (
    <BottomSheetContainer visible={visible} onClose={onClose}>
      <View style={styles.header}>
        <View style={styles.headerTitleContainer}>
          <Text style={[styles.title, { fontFamily }]}>
            {t('health.manageRecommendations', 'Manage Recommendations')}
          </Text>
          <Text style={[styles.subtitle, { fontFamily }]}>
            {member.name} • {t(`relations.${member.relation.toLowerCase()}`, member.relation)}
          </Text>
        </View>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Icon name="close" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.sectionTitle, { fontFamily }]}>
          {t('health.applicableDocs', 'Applicable Documents')}
        </Text>
        <Text style={[styles.sectionDesc, { fontFamily }]}>
          {t('health.applicableDesc', 'Documents recommended for this relationship and currently tracked for Vault Health.')}
        </Text>
        <View style={styles.listContainer}>
          {applicableCategories.map(renderCategoryRow)}
          {applicableCategories.length === 0 && (
            <Text style={[styles.emptyText, { fontFamily }]}>
              {t('health.noApplicable', 'No documents currently tracked.')}
            </Text>
          )}
        </View>

        <Text style={[styles.sectionTitle, { fontFamily, marginTop: 24 }]}>
          {t('health.optionalDocs', 'Optional Documents')}
        </Text>
        <Text style={[styles.sectionDesc, { fontFamily }]}>
          {t('health.optionalDesc', 'Enable these if they are relevant for this family member.')}
        </Text>
        <View style={styles.listContainer}>
          {optionalCategories.map(renderCategoryRow)}
        </View>
        <View style={{ height: 24 }} />
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton 
          title={t('common.save', 'Save')} 
          onPress={handleSave} 
          icon="check" 
        />
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  headerTitleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  closeBtn: {
    padding: 8,
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: 20,
  },
  content: {
    maxHeight: '80%',
    padding: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  sectionDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  listContainer: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    overflow: 'hidden',
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  categoryName: {
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textMuted,
    padding: 16,
    textAlign: 'center',
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  }
});

export default RecommendationManagerSheet;
