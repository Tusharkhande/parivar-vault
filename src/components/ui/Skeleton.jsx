import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';

// Shared native opacity pulse animation hook (low CPU, layout-preserving)
export const usePulseAnimation = () => {
  const opacityAnim = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacityAnim, {
          toValue: 0.85,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0.45,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacityAnim]);

  return opacityAnim;
};

// 1. Reusable Primitive Components
export const SkeletonBox = React.memo(({ width = '100%', height = 16, borderRadius = RADIUS.sm, style, ...props }) => {
  const opacity = usePulseAnimation();
  return (
    <Animated.View
      style={[
        styles.skeletonBox,
        { width, height, borderRadius, opacity },
        style,
      ]}
      {...props}
    />
  );
});

export const SkeletonCircle = React.memo(({ size = 40, style, ...props }) => {
  const opacity = usePulseAnimation();
  return (
    <Animated.View
      style={[
        styles.skeletonBox,
        { width: size, height: size, borderRadius: size / 2, opacity },
        style,
      ]}
      {...props}
    />
  );
});

export const SkeletonText = React.memo(({ lines = 1, lineHeight = 14, width = '100%', lastLineWidth = '65%', gap = 8, style }) => {
  return (
    <View style={style}>
      {Array.from({ length: lines }).map((_, index) => (
        <SkeletonBox
          key={index}
          width={lines > 1 && index === lines - 1 ? lastLineWidth : width}
          height={lineHeight}
          borderRadius={4}
          style={index > 0 ? { marginTop: gap } : undefined}
        />
      ))}
    </View>
  );
});

export const SkeletonCard = React.memo(({ style, children, padding = 16 }) => {
  return (
    <View style={[styles.skeletonCard, { padding }, style]}>
      {children}
    </View>
  );
});

export const SkeletonListItem = React.memo(({ style }) => {
  return (
    <SkeletonCard style={[styles.listItemCard, style]}>
      <View style={styles.listItemRow}>
        <SkeletonCircle size={44} style={{ marginRight: 16 }} />
        <View style={styles.listItemText}>
          <SkeletonBox width="60%" height={16} borderRadius={4} style={{ marginBottom: 6 }} />
          <SkeletonBox width="40%" height={12} borderRadius={4} />
        </View>
        <SkeletonBox width={50} height={22} borderRadius={RADIUS.full} style={{ marginRight: 12 }} />
        <SkeletonBox width={20} height={20} borderRadius={10} />
      </View>
    </SkeletonCard>
  );
});

// 2. Prebuilt Screen Skeletons

export const HomeSkeleton = React.memo(() => (
  <View style={styles.homeContainer}>
    {/* Hero Header Skeleton */}
    <View style={styles.homeHeader}>
      <View style={styles.homeHeaderTop}>
        <View>
          <SkeletonBox width={160} height={28} borderRadius={6} style={{ marginBottom: 8 }} />
          <SkeletonBox width={200} height={14} borderRadius={4} />
        </View>
        <SkeletonCircle size={48} />
      </View>
      <SkeletonBox width="100%" height={56} borderRadius={28} style={{ marginTop: 24 }} />
    </View>

    {/* Overview Section Skeleton */}
    <View style={styles.section}>
      <SkeletonBox width={100} height={20} borderRadius={4} style={styles.sectionTitle} />
      <View style={styles.gridRow}>
        <SkeletonCard style={styles.gridCell}>
          <SkeletonCircle size={24} style={{ marginBottom: 12 }} />
          <SkeletonBox width="50%" height={26} borderRadius={4} style={{ marginBottom: 6 }} />
          <SkeletonBox width="70%" height={12} borderRadius={4} />
        </SkeletonCard>
        <SkeletonCard style={styles.gridCell}>
          <SkeletonCircle size={24} style={{ marginBottom: 12 }} />
          <SkeletonBox width="50%" height={26} borderRadius={4} style={{ marginBottom: 6 }} />
          <SkeletonBox width="70%" height={12} borderRadius={4} />
        </SkeletonCard>
      </View>
    </View>

    {/* Family Members Horizontal Skeleton */}
    <View style={styles.section}>
      <SkeletonBox width={140} height={20} borderRadius={4} style={styles.sectionTitle} />
      <View style={styles.horizontalRow}>
        {[1, 2, 3].map(i => (
          <View key={i} style={styles.memberChip}>
            <SkeletonCircle size={44} style={{ marginRight: 12 }} />
            <View>
              <SkeletonBox width={70} height={14} borderRadius={4} style={{ marginBottom: 4 }} />
              <SkeletonBox width={45} height={11} borderRadius={4} />
            </View>
          </View>
        ))}
      </View>
    </View>

    {/* Recent Documents Skeleton */}
    <View style={styles.section}>
      <SkeletonBox width={150} height={20} borderRadius={4} style={styles.sectionTitle} />
      <View style={styles.recentBox}>
        {[1, 2, 3].map(i => (
          <View key={i} style={styles.recentItem}>
            <SkeletonCircle size={40} style={{ marginRight: 14 }} />
            <View style={{ flex: 1 }}>
              <SkeletonBox width="65%" height={15} borderRadius={4} style={{ marginBottom: 6 }} />
              <SkeletonBox width="40%" height={12} borderRadius={4} />
            </View>
            <SkeletonBox width={18} height={18} borderRadius={9} />
          </View>
        ))}
      </View>
    </View>
  </View>
));

export const DocumentListSkeleton = React.memo(({ count = 5 }) => (
  <View style={styles.listContainer}>
    {Array.from({ length: count }).map((_, idx) => (
      <SkeletonListItem key={idx} style={{ marginBottom: 12 }} />
    ))}
  </View>
));

export const DocumentViewerSkeleton = React.memo(() => (
  <View style={styles.viewerContainer}>
    {/* Preview Area Skeleton */}
    <SkeletonBox width="100%" height={260} borderRadius={RADIUS.lg} style={{ marginBottom: 20 }} />

    {/* Quick Action Row */}
    <View style={styles.actionRow}>
      {[1, 2, 3, 4].map(i => (
        <View key={i} style={styles.actionBtnCol}>
          <SkeletonCircle size={48} style={{ marginBottom: 6 }} />
          <SkeletonBox width={44} height={11} borderRadius={4} />
        </View>
      ))}
    </View>

    {/* Metadata Section */}
    <SkeletonCard style={{ marginTop: 24, padding: 20 }}>
      <SkeletonBox width="70%" height={22} borderRadius={4} style={{ marginBottom: 8 }} />
      <SkeletonBox width={80} height={24} borderRadius={RADIUS.full} style={{ marginBottom: 20 }} />
      <View style={styles.metaRow}>
        <SkeletonBox width="40%" height={14} borderRadius={4} />
        <SkeletonBox width="30%" height={14} borderRadius={4} />
      </View>
      <View style={[styles.metaRow, { marginTop: 14 }]}>
        <SkeletonBox width="45%" height={14} borderRadius={4} />
        <SkeletonBox width="35%" height={14} borderRadius={4} />
      </View>
    </SkeletonCard>
  </View>
));

export const DocumentFormSkeleton = React.memo(() => (
  <View style={styles.formContainer}>
    <SkeletonBox width="100%" height={160} borderRadius={RADIUS.lg} style={{ marginBottom: 24 }} />
    <SkeletonBox width="35%" height={14} borderRadius={4} style={{ marginBottom: 8 }} />
    <SkeletonBox width="100%" height={50} borderRadius={RADIUS.md} style={{ marginBottom: 20 }} />
    <SkeletonBox width="35%" height={14} borderRadius={4} style={{ marginBottom: 8 }} />
    <SkeletonBox width="100%" height={50} borderRadius={RADIUS.md} style={{ marginBottom: 20 }} />
    <SkeletonBox width="35%" height={14} borderRadius={4} style={{ marginBottom: 8 }} />
    <SkeletonBox width="100%" height={50} borderRadius={RADIUS.md} style={{ marginBottom: 32 }} />
    <SkeletonBox width="100%" height={52} borderRadius={RADIUS.full} />
  </View>
));

export const MemberListSkeleton = React.memo(({ count = 4 }) => (
  <View style={styles.listContainer}>
    {Array.from({ length: count }).map((_, idx) => (
      <SkeletonCard key={idx} style={{ marginBottom: 12 }}>
        <View style={styles.listItemRow}>
          <SkeletonCircle size={48} style={{ marginRight: 16 }} />
          <View style={styles.listItemText}>
            <SkeletonBox width="50%" height={16} borderRadius={4} style={{ marginBottom: 6 }} />
            <SkeletonBox width="35%" height={12} borderRadius={4} />
          </View>
          <SkeletonBox width={24} height={24} borderRadius={12} />
        </View>
      </SkeletonCard>
    ))}
  </View>
));

export const MemberDetailSkeleton = React.memo(() => (
  <View style={styles.viewerContainer}>
    {/* Avatar & Title */}
    <View style={{ alignItems: 'center', marginVertical: 24 }}>
      <SkeletonCircle size={80} style={{ marginBottom: 12 }} />
      <SkeletonBox width={140} height={22} borderRadius={4} style={{ marginBottom: 8 }} />
      <SkeletonBox width={80} height={22} borderRadius={RADIUS.full} />
    </View>
    <SkeletonBox width={120} height={18} borderRadius={4} style={{ marginBottom: 12 }} />
    <DocumentListSkeleton count={3} />
  </View>
));

export const MemberFormSkeleton = React.memo(() => (
  <View style={styles.formContainer}>
    <View style={{ alignItems: 'center', marginBottom: 24 }}>
      <SkeletonCircle size={88} />
    </View>
    <SkeletonBox width="30%" height={14} borderRadius={4} style={{ marginBottom: 8 }} />
    <SkeletonBox width="100%" height={50} borderRadius={RADIUS.md} style={{ marginBottom: 20 }} />
    <SkeletonBox width="30%" height={14} borderRadius={4} style={{ marginBottom: 8 }} />
    <View style={styles.chipGrid}>
      {[1, 2, 3, 4].map(i => (
        <SkeletonBox key={i} width={76} height={38} borderRadius={RADIUS.full} style={{ marginRight: 8, marginBottom: 8 }} />
      ))}
    </View>
    <SkeletonBox width="100%" height={52} borderRadius={RADIUS.full} style={{ marginTop: 24 }} />
  </View>
));

export const SearchSkeleton = React.memo(() => (
  <View style={styles.searchContainer}>
    <SkeletonBox width="100%" height={52} borderRadius={26} style={{ marginBottom: 20 }} />
    <SkeletonBox width={120} height={16} borderRadius={4} style={{ marginBottom: 12 }} />
    <View style={styles.chipRow}>
      {[1, 2, 3].map(i => (
        <SkeletonBox key={i} width={90} height={34} borderRadius={RADIUS.full} style={{ marginRight: 8 }} />
      ))}
    </View>
    <SkeletonBox width={110} height={16} borderRadius={4} style={{ marginTop: 20, marginBottom: 12 }} />
    <View style={styles.chipRow}>
      {[1, 2, 3, 4].map(i => (
        <SkeletonBox key={i} width={80} height={34} borderRadius={RADIUS.full} style={{ marginRight: 8 }} />
      ))}
    </View>
  </View>
));

export const ReminderListSkeleton = React.memo(({ count = 4 }) => (
  <View style={styles.listContainer}>
    {Array.from({ length: count }).map((_, idx) => (
      <SkeletonCard key={idx} style={{ marginBottom: 12 }}>
        <View style={styles.listItemRow}>
          <SkeletonCircle size={44} style={{ marginRight: 14 }} />
          <View style={styles.listItemText}>
            <SkeletonBox width="65%" height={16} borderRadius={4} style={{ marginBottom: 6 }} />
            <SkeletonBox width="45%" height={12} borderRadius={4} />
          </View>
          <SkeletonBox width={24} height={24} borderRadius={12} />
        </View>
      </SkeletonCard>
    ))}
  </View>
));

const styles = StyleSheet.create({
  skeletonBox: {
    backgroundColor: COLORS.surfaceVariant,
  },
  skeletonCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
    ...SHADOWS.sm,
  },
  listItemCard: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  listItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listItemText: {
    flex: 1,
  },
  // Screen Skeleton styles
  homeContainer: {
    flex: 1,
  },
  homeHeader: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
    backgroundColor: COLORS.gray900,
  },
  homeHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  section: {
    marginBottom: 28,
    paddingHorizontal: 24,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  gridCell: {
    flex: 1,
    padding: 14,
  },
  horizontalRow: {
    flexDirection: 'row',
    gap: 12,
  },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 10,
    paddingRight: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
  },
  recentBox: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
    paddingVertical: 8,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  listContainer: {
    padding: 16,
  },
  viewerContainer: {
    padding: 20,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 8,
  },
  actionBtnCol: {
    alignItems: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  formContainer: {
    padding: 20,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  searchContainer: {
    padding: 20,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
