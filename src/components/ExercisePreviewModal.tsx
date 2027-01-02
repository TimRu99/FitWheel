import React from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Exercise } from '../types';
import {
  CATEGORY_LABELS,
  EQUIPMENT_LABELS,
  MUSCLE_LABELS,
  getExerciseImageSource,
} from '../data/defaultExercises';
import { useTheme } from '../context/AppContext';
import { Radius, Spacing } from '../theme';

interface ExercisePreviewModalProps {
  visible: boolean;
  exercise: Exercise | null;
  gymName: string;
  isBlocked: boolean;
  onClose: () => void;
  onToggleBlock: (exerciseId: string) => void;
}

export function ExercisePreviewModal({
  visible,
  exercise,
  gymName,
  isBlocked,
  onClose,
  onToggleBlock,
}: ExercisePreviewModalProps) {
  const colors = useTheme();
  if (!exercise) return null;

  const startSource = getExerciseImageSource(exercise.imageStart);
  const peakSource = getExerciseImageSource(exercise.imagePeak);
  const hasDistinctPeak = Boolean(
    peakSource && exercise.imagePeak && exercise.imagePeak !== exercise.imageStart
  );
  const cat = exercise.category ?? 'strength';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
              {exercise.name}
            </Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Meta Badges */}
            <View style={styles.tagRow}>
              <View
                style={[
                  styles.tag,
                  { backgroundColor: colors.accentDim, borderColor: colors.accentBorder },
                ]}
              >
                <Text style={[styles.tagText, { color: colors.accent }]}>
                  {EQUIPMENT_LABELS[exercise.equipment]}
                </Text>
              </View>
              {cat !== 'strength' && (
                <View
                  style={[
                    styles.tag,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.tagText, { color: colors.textSecondary }]}>
                    {CATEGORY_LABELS[cat]}
                  </Text>
                </View>
              )}
              {exercise.muscleGroups.map((m) => (
                <View
                  key={m}
                  style={[
                    styles.tag,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.tagText, { color: colors.textSecondary }]}>
                    {MUSCLE_LABELS[m]}
                  </Text>
                </View>
              ))}
            </View>

            {/* Illustrations (Start & Peak) */}
            {startSource ? (
              <View style={styles.imageRow}>
                <View
                  style={[
                    styles.imageBox,
                    { borderColor: colors.border },
                    !hasDistinctPeak && styles.singleImageBox,
                  ]}
                >
                  <Image
                    source={startSource}
                    style={styles.illustration}
                    resizeMode="contain"
                  />
                  {hasDistinctPeak && (
                    <View style={styles.imageLabelPill}>
                      <Text style={styles.imageLabelText}>Start</Text>
                    </View>
                  )}
                </View>

                {hasDistinctPeak && peakSource && (
                  <View style={[styles.imageBox, { borderColor: colors.border }]}>
                    <Image
                      source={peakSource}
                      style={styles.illustration}
                      resizeMode="contain"
                    />
                    <View style={styles.imageLabelPill}>
                      <Text style={styles.imageLabelText}>Ende</Text>
                    </View>
                  </View>
                )}
              </View>
            ) : (
              <View
                style={[
                  styles.noImageBox,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                ]}
              >
                <Ionicons name="barbell-outline" size={32} color={colors.textMuted} />
                <Text style={[styles.noImageText, { color: colors.textMuted }]}>Eigene Übung</Text>
              </View>
            )}

            {/* German Instructions */}
            {exercise.instructions && exercise.instructions.length > 0 && (
              <View
                style={[
                  styles.instructionsCard,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.sectionKicker, { color: colors.accent }]}>AUSFÜHRUNG</Text>
                {exercise.instructions.map((step, i) => (
                  <View key={i} style={styles.stepRow}>
                    <View style={[styles.stepNum, { backgroundColor: colors.accentDim }]}>
                      <Text style={[styles.stepNumText, { color: colors.accent }]}>{i + 1}</Text>
                    </View>
                    <Text style={[styles.stepText, { color: colors.text }]}>{step}</Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>

          {/* Footer Unified Block Toggle */}
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <Pressable
              onPress={() => onToggleBlock(exercise.id)}
              style={[
                styles.footerBtn,
                {
                  backgroundColor: isBlocked ? colors.dangerDim : colors.surfaceElevated,
                  borderColor: isBlocked ? colors.danger : colors.border,
                },
              ]}
            >
              <Ionicons
                name={isBlocked ? 'ban' : 'ban-outline'}
                size={16}
                color={isBlocked ? colors.danger : colors.textSecondary}
              />
              <Text
                style={[
                  styles.footerBtnText,
                  { color: isBlocked ? colors.danger : colors.textSecondary },
                ]}
              >
                {isBlocked ? `Geblockt (${gymName}) · Aktivieren` : `Für ${gymName} blocken`}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 11, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '86%',
    borderRadius: Radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 24,
  },
  closeBtn: {
    paddingTop: 2,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: 14,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  tagText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  imageRow: {
    flexDirection: 'row',
    gap: 10,
  },
  imageBox: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: '#DFF4FF',
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  singleImageBox: {
    aspectRatio: 1.35,
  },
  illustration: {
    width: '100%',
    height: '100%',
  },
  imageLabelPill: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: 'rgba(11, 15, 25, 0.72)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  imageLabelText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  noImageBox: {
    height: 110,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  noImageText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  instructionsCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 12,
    gap: 9,
  },
  sectionKicker: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  stepNum: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumText: {
    fontSize: 11,
    fontWeight: '800',
  },
  stepText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  footer: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  footerBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
