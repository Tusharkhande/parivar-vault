import React from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Text, Dimensions, Image, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useAppContext, storage } from '../store';
import { calculateTotalStorage } from '../utils/storageUtils';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, RELATION_COLORS } from '../constants/theme';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48 - 12) / 2;

const HomeScreen = ({ navigation }) => {
  const { members, documents } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();

  const [storageUsed, setStorageUsed] = React.useState('...');

  React.useEffect(() => {
    const cachedData = storage.getString('storageBreakdown');
    if (cachedData) {
      try {
        const parsed = JSON.parse(cachedData);
        setStorageUsed(parsed.formattedTotal);
        return;
      } catch (e) {}
    }
    calculateTotalStorage().then(res => setStorageUsed(res.formatted));
  }, [documents]);

  const getInitials = (name) => {
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  };

  const getDocCount = (memberId) => documents.filter(d => d.memberId === memberId).length;

  const StatCard = ({ icon, value, label, color, onPress }) => (
    <TouchableOpacity style={[styles.statCard, SHADOWS.sm]} activeOpacity={onPress ? 0.7 : 1} onPress={onPress}>
      <Icon name={icon} size={20} color={color} />
      <Text style={[styles.statValue, { color, fontFamily }]}>{value}</Text>
      <Text style={[styles.statLabel, { fontFamily }]}>{label}</Text>
    </TouchableOpacity>
  );

  const MemberCard = ({ item }) => {
    const docCount = getDocCount(item.id);
    const relationColor = RELATION_COLORS[item.relation] || COLORS.indigo;
    const relationTranslated = t(`member.relations.${item.relation.toLowerCase()}`, item.relation);
    return (
      <TouchableOpacity
        style={[styles.memberCard, SHADOWS.md]}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('MemberDetail', { memberId: item.id })}
      >
        {item.avatarPath ? (
          <View style={styles.avatarContainer}>
            <View style={[styles.avatarRing, { borderColor: relationColor }]}>
              <View style={styles.avatarImageWrap}>
                <Image source={{ uri: item.avatarPath }} style={styles.avatarImage} />
              </View>
            </View>
          </View>
        ) : (
          <LinearGradient
            colors={[relationColor, relationColor + 'CC']}
            style={styles.avatarGradient}
          >
            <Text style={[styles.avatarInitials, { fontFamily }]}>{getInitials(item.name)}</Text>
          </LinearGradient>
        )}
        <Text style={[styles.memberName, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
        <View style={[styles.relationPill, { backgroundColor: relationColor + '18' }]}>
          <Text style={[styles.relationText, { color: relationColor, fontFamily }]}>{relationTranslated}</Text>
        </View>
        <Text style={[styles.docCountText, { fontFamily }]}>{t('storage.documents', { count: docCount })}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      {/* Header */}
      <LinearGradient colors={['#4F46E5', '#3730A3']} style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.headerTitle, { fontFamily }]}>{t('home.title')}</Text>
            <Text style={[styles.headerSub, { fontFamily }]}>{t('onboarding.slide1Subtitle')}</Text>
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => navigation.navigate('MemberForm')}
          >
            <Icon name="plus" size={22} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Stats Bar */}
      <View style={styles.statsRow}>
        <StatCard icon="account-group" value={members.length} label={t('home.members')} color={COLORS.indigo} />
        <StatCard icon="file-document" value={documents.length} label={t('home.documents')} color={COLORS.saffron} />
        <StatCard 
          icon="database" 
          value={storageUsed} 
          label={t('home.storageUsed')} 
          color={COLORS.success} 
          onPress={() => navigation.navigate('Settings')}
        />
      </View>

      {/* Members Grid */}
      {members.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Icon name="account-plus-outline" size={56} color={COLORS.textMuted} />
          <Text style={[styles.emptyTitle, { fontFamily }]}>{t('home.noMembers')}</Text>
          <Text style={[styles.emptySubtitle, { fontFamily }]}>{t('home.noMembersSubtitle')}</Text>
        </View>
      ) : (
        <FlatList
          data={members}
          keyExtractor={(item) => item.id}
          numColumns={2}
          renderItem={({ item }) => <MemberCard item={item} />}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.gridRow}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingBottom: 20, paddingHorizontal: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: '700', color: COLORS.white },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  addBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: -12,
    gap: 10,
  },
  statCard: {
    flex: 1, backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg, padding: 12,
    alignItems: 'center',
  },
  statValue: { fontSize: 22, fontWeight: '700', marginTop: 4 },
  statLabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  grid: { padding: 16, paddingBottom: 100 },
  gridRow: { gap: 12 },
  memberCard: {
    width: CARD_WIDTH, backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl, padding: 16,
    alignItems: 'center', marginBottom: 12,
  },
  avatarGradient: {
    width: 60, height: 60, borderRadius: 30,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarContainer: { marginBottom: 0 },
  avatarRing: { width: 64, height: 64, borderRadius: 32, borderWidth: 2, justifyContent: 'center', alignItems: 'center' },
  avatarImageWrap: { width: 56, height: 56, borderRadius: 28, overflow: 'hidden' },
  avatarImage: { flex: 1, backgroundColor: COLORS.indigoSoft, justifyContent: 'center', alignItems: 'center' },
  avatarInitials: { fontSize: 22, fontWeight: '700', color: COLORS.white },
  memberName: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary, marginTop: 10 },
  relationPill: { paddingHorizontal: 12, paddingVertical: 3, borderRadius: 999, marginTop: 6 },
  relationText: { fontSize: 12, fontWeight: '600' },
  docCountText: { fontSize: 12, color: COLORS.textMuted, marginTop: 6 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: COLORS.textSecondary, marginTop: 12 },
  emptySubtitle: { fontSize: 13, color: COLORS.textMuted, marginTop: 4 },
});

export default HomeScreen;
