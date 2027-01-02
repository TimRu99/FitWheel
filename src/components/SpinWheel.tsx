import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Exercise } from '../types';
import { Radius } from '../theme';
import { useApp } from '../context/AppContext';
import { EQUIPMENT_LABELS, getExerciseImageSource } from '../data/defaultExercises';

interface SpinWheelProps {
  exercises: Exercise[];
  size?: number;
  onResult: (exercise: Exercise) => void;
  disabled?: boolean;
}

const MAX_VISIBLE_SLICES = 16;
const BURST_PARTICLE_COUNT = 14;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`,
    'Z',
  ].join(' ');
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

function getSliceIndexAtTop(angleDeg: number, count: number): number {
  if (count <= 0) return 0;
  const sliceAngle = 360 / count;
  const normalized = (((360 - (angleDeg % 360)) % 360) + 360) % 360;
  return Math.floor(normalized / sliceAngle) % count;
}

function shuffleSample<T>(items: T[], maxCount: number): T[] {
  if (items.length <= maxCount) return items;
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, maxCount);
}

const BURST_ANGLES = Array.from(
  { length: BURST_PARTICLE_COUNT },
  (_, i) => (i * 360) / BURST_PARTICLE_COUNT + (i % 2 === 0 ? 0 : 8)
);

export function SpinWheel({ exercises, size = 304, onResult, disabled }: SpinWheelProps) {
  const { colors, state } = useApp();
  const isDark = state.theme.mode === 'dark';

  const rotation = useRef(new Animated.Value(0)).current;
  const currentRotation = useRef(0);
  const pointerKick = useRef(new Animated.Value(0)).current;
  const idlePulse = useRef(new Animated.Value(0)).current;
  const burstProgress = useRef(new Animated.Value(0)).current;
  const teaserPop = useRef(new Animated.Value(1)).current;
  const wheelScale = useRef(new Animated.Value(1)).current;

  const [isSpinning, setIsSpinning] = useState(false);
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [teaserIndex, setTeaserIndex] = useState(0);
  const [shuffleNonce, setShuffleNonce] = useState(0);

  const lastTeaserIndex = useRef(-1);
  const lastHapticAt = useRef(0);
  const isSpinningRef = useRef(false);
  const celebrateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sample a fresh random subset of up to 16 exercises from the full pool (never stuck on A-only!)
  const poolSignature = useMemo(
    () => `${exercises.length}:${exercises[0]?.id ?? ''}:${exercises[exercises.length - 1]?.id ?? ''}`,
    [exercises]
  );

  const visibleExercises = useMemo(
    () => shuffleSample(exercises, MAX_VISIBLE_SLICES),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [poolSignature, shuffleNonce]
  );

  const count = visibleExercises.length;
  const cx = size / 2;
  const cy = size / 2;
  const outerBezelRadius = size / 2 - 4;
  const radius = size / 2 - 16;
  const sliceAngle = count > 0 ? 360 / count : 360;

  // Subtle idle breathing pulse on the center DREH button halo
  useEffect(() => {
    if (isSpinning || isCelebrating) {
      idlePulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(idlePulse, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(idlePulse, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [idlePulse, isSpinning, isCelebrating]);

  useEffect(() => {
    return () => {
      if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
    };
  }, []);

  const triggerPointerTick = useCallback(() => {
    pointerKick.stopAnimation();
    pointerKick.setValue(1);
    Animated.spring(pointerKick, {
      toValue: 0,
      tension: 340,
      friction: 14,
      useNativeDriver: Platform.OS !== 'web',
    }).start();

    if (Platform.OS !== 'web') {
      const now = Date.now();
      if (now - lastHapticAt.current >= 46) {
        lastHapticAt.current = now;
        Haptics.selectionAsync().catch(() => {});
      }
    }
  }, [pointerKick]);

  // Real-time slice tracker + physical pointer kick + haptic click on every passing peg!
  useEffect(() => {
    if (count === 0) return;
    const subId = rotation.addListener(({ value }) => {
      const idx = getSliceIndexAtTop(value, count);
      if (idx !== lastTeaserIndex.current) {
        lastTeaserIndex.current = idx;
        setTeaserIndex(idx);
        if (isSpinningRef.current) {
          triggerPointerTick();
        }
      }
    });
    return () => {
      rotation.removeListener(subId);
    };
  }, [rotation, count, triggerPointerTick]);

  useEffect(() => {
    if (count > 0 && teaserIndex >= count) {
      setTeaserIndex(0);
    }
  }, [count, teaserIndex]);

  const handleReshuffle = () => {
    if (isSpinning || isCelebrating) return;
    setShuffleNonce((n) => n + 1);
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const spin = () => {
    if (isSpinning || isCelebrating || disabled || count === 0) return;

    setIsSpinning(true);
    setIsCelebrating(false);
    isSpinningRef.current = true;
    burstProgress.setValue(0);

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    }

    const winnerIndex = Math.floor(Math.random() * count);
    const winner = visibleExercises[winnerIndex];

    const sliceCenter = winnerIndex * sliceAngle + sliceAngle / 2;
    // Dramatic near-edge suspense jitter (stays cleanly inside the winning wedge)
    const jitter = (Math.random() - 0.5) * sliceAngle * 0.62;
    const targetMod = (360 - ((sliceCenter + jitter) % 360)) % 360;
    const currentMod = ((currentRotation.current % 360) + 360) % 360;
    const deltaToTarget = (targetMod - currentMod + 360) % 360;
    const extraTurns = (6 + Math.floor(Math.random() * 2)) * 360;
    const pullBackAngle = currentRotation.current - 16;
    const nextAngle = currentRotation.current + extraTurns + deltaToTarget;

    // Phase 1: Tactile pull-back anticipation (-16 deg) -> Phase 2: High-speed spin with suspenseful deceleration
    Animated.sequence([
      Animated.parallel([
        Animated.timing(rotation, {
          toValue: pullBackAngle,
          duration: 180,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(wheelScale, {
          toValue: 0.975,
          duration: 180,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
      Animated.parallel([
        Animated.timing(rotation, {
          toValue: nextAngle,
          duration: 4000,
          easing: Easing.bezier(0.12, 0.88, 0.16, 1),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.spring(wheelScale, {
          toValue: 1,
          tension: 120,
          friction: 10,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    ]).start(() => {
      currentRotation.current = nextAngle;
      isSpinningRef.current = false;
      setTeaserIndex(winnerIndex);
      setIsSpinning(false);
      setIsCelebrating(true);

      // Dopamine Jackpot Burst: shockwave + particles + punchy haptic double-tap + teaser pop!
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setTimeout(() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
        }, 120);
      }

      burstProgress.setValue(0);
      Animated.parallel([
        Animated.timing(burstProgress, {
          toValue: 1,
          duration: 640,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.sequence([
          Animated.spring(teaserPop, {
            toValue: 1.045,
            tension: 260,
            friction: 10,
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.spring(teaserPop, {
            toValue: 1,
            tension: 200,
            friction: 12,
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]),
        Animated.sequence([
          Animated.spring(wheelScale, {
            toValue: 1.03,
            tension: 260,
            friction: 11,
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.spring(wheelScale, {
            toValue: 1,
            tension: 180,
            friction: 12,
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]),
      ]).start();

      celebrateTimer.current = setTimeout(() => {
        setIsCelebrating(false);
        onResult(winner);
      }, 660);
    });
  };

  const rotateInterpolate = rotation.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });

  const pointerRotate = pointerKick.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-22deg'],
  });

  const idleHaloScale = idlePulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.18],
  });
  const idleHaloOpacity = idlePulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.42, 0.06],
  });

  const shockwaveScale = burstProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.82, 1.24],
  });
  const shockwaveOpacity = burstProgress.interpolate({
    inputRange: [0, 0.18, 1],
    outputRange: [0, 0.85, 0],
  });

  if (count === 0) {
    return (
      <View
        style={[
          styles.emptyWrap,
          {
            width: size,
            height: size,
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.borderLight,
          },
        ]}
      >
        <Ionicons name="options-outline" size={32} color={colors.textMuted} />
        <Text style={[styles.emptyTitle, { color: colors.text }]}>Rad ist leer</Text>
        <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
          Passe deine Filter oder den Trainingstag an, damit Übungen im Rad landen.
        </Text>
      </View>
    );
  }

  const teaserExercise = visibleExercises[teaserIndex] ?? visibleExercises[0];
  const teaserImgSource = getExerciseImageSource(teaserExercise.imageStart);
  const numberRadius = radius * 0.72;
  const gripArcRadius = radius * 0.50;

  // Cohesive titanium / cyan palette matching C5 Grip-Plate aesthetic
  const slicePalette = isDark
    ? ['#121B2B', '#182438', '#142233', '#1B273C']
    : ['#E6EEF6', '#F1F6FA', '#DDEAF4', '#EDF3F8'];
  const dividerColor = isDark ? '#090D16' : '#CBD5E1';
  const bezelOuter = isDark ? '#2B364B' : '#CBD5E1';
  const bezelInner = isDark ? '#141B29' : '#94A3B8';
  const pegFill = isDark ? '#94A3B8' : '#475569';

  return (
    <View style={styles.outerWrap}>
      {/* Live Teaser Display with Exercise Thumbnail + Jackpot Glow */}
      <Animated.View
        style={[
          styles.teaserBar,
          {
            backgroundColor: isCelebrating ? colors.accentDim : colors.surfaceElevated,
            borderColor: isCelebrating || isSpinning ? colors.accent : colors.borderLight,
            transform: [{ scale: teaserPop }],
          },
        ]}
      >
        <View
          style={[
            styles.teaserThumbBox,
            {
              backgroundColor: teaserImgSource ? '#DFF4FF' : colors.surfaceHigh,
              borderColor: isCelebrating || isSpinning ? colors.accent : colors.border,
            },
          ]}
        >
          {teaserImgSource ? (
            <Image source={teaserImgSource} style={styles.teaserThumbImg} resizeMode="contain" />
          ) : (
            <Ionicons name="barbell-outline" size={18} color={colors.accent} />
          )}
        </View>

        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.teaserKicker,
              { color: isCelebrating || isSpinning ? colors.accent : colors.textMuted },
            ]}
          >
            {isCelebrating
              ? 'TREFFER!'
              : isSpinning
                ? 'WÜRFELT…'
                : 'AKTUELL UNTER DEM ZEIGER'}
          </Text>
          <Text style={[styles.teaserName, { color: colors.text }]} numberOfLines={1}>
            {teaserExercise.name}
          </Text>
        </View>

        <View
          style={[
            styles.teaserEquipBadge,
            {
              backgroundColor: isCelebrating ? colors.accent : colors.surfaceHigh,
            },
          ]}
        >
          <Text
            style={[
              styles.teaserEquipText,
              { color: isCelebrating ? colors.accentText : colors.textSecondary },
            ]}
          >
            {EQUIPMENT_LABELS[teaserExercise.equipment]}
          </Text>
        </View>
      </Animated.View>

      {/* Centerpiece Wheel Stage */}
      <View style={[styles.wheelStage, { width: size + 24, height: size + 24 }]}>
        {/* Ambient Cyan Glow Behind Wheel */}
        <View
          pointerEvents="none"
          style={[
            styles.ambientGlow,
            {
              width: size - 6,
              height: size - 6,
              borderRadius: (size - 6) / 2,
              borderColor: colors.accent,
              opacity: isCelebrating ? 0.55 : isSpinning ? 0.34 : 0.16,
              shadowColor: colors.accent,
            },
          ]}
        />

        {/* Jackpot Shockwave Ring */}
        {isCelebrating && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.shockwaveRing,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderColor: colors.accent,
                opacity: shockwaveOpacity,
                transform: [{ scale: shockwaveScale }],
              },
            ]}
          />
        )}

        {/* Jackpot Radial Sparkle Burst Particles */}
        {isCelebrating &&
          BURST_ANGLES.map((angleDeg, i) => {
            const rad = ((angleDeg - 90) * Math.PI) / 180;
            const travel = size * 0.56 + (i % 3) * 14;
            const tx = burstProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [Math.cos(rad) * (size * 0.36), Math.cos(rad) * travel],
            });
            const ty = burstProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [Math.sin(rad) * (size * 0.36), Math.sin(rad) * travel],
            });
            const pOpacity = burstProgress.interpolate({
              inputRange: [0, 0.15, 0.75, 1],
              outputRange: [0, 1, 0.9, 0],
            });
            const pScale = burstProgress.interpolate({
              inputRange: [0, 0.3, 1],
              outputRange: [0.4, 1.25, 0.2],
            });
            const particleSize = i % 2 === 0 ? 8 : 5.5;
            const pColor = i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? colors.accent : '#38E8FF';

            return (
              <Animated.View
                key={i}
                pointerEvents="none"
                style={[
                  styles.burstParticle,
                  {
                    width: particleSize,
                    height: particleSize,
                    borderRadius: particleSize / 2,
                    backgroundColor: pColor,
                    opacity: pOpacity,
                    transform: [{ translateX: tx }, { translateY: ty }, { scale: pScale }],
                  },
                ]}
              />
            );
          })}

        {/* Spring-Loaded Physical Flapper Pointer at 12 o'clock */}
        <Animated.View
          style={[
            styles.pointerWrap,
            {
              transform: [{ rotate: pointerRotate }],
            },
          ]}
          pointerEvents="none"
        >
          <Svg width={42} height={36} viewBox="0 0 42 36">
            <Defs>
              <LinearGradient id="ptrGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#FFFFFF" />
                <Stop offset="55%" stopColor="#7AEFFF" />
                <Stop offset="100%" stopColor={colors.accent} />
              </LinearGradient>
            </Defs>
            {/* Outer drop shadow triangle */}
            <Polygon
              points="21,34 6,7 36,7"
              fill={colors.bg}
              opacity={0.9}
            />
            {/* Sharp luminous pointer */}
            <Polygon
              points="21,31 9,8 33,8"
              fill="url(#ptrGrad)"
              stroke={colors.bg}
              strokeWidth={2}
              strokeLinejoin="round"
            />
            {/* Metallic mount pin */}
            <Circle cx={21} cy={10} r={4.5} fill={colors.bg} stroke={colors.accent} strokeWidth={1.8} />
          </Svg>
        </Animated.View>

        {/* Rotating Machined Gym-Plate Wheel */}
        <Animated.View
          style={[
            styles.wheelShadow,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: colors.surfaceElevated,
              transform: [{ scale: wheelScale }],
            },
          ]}
        >
          <Animated.View
            style={{
              width: size,
              height: size,
              transform: [{ rotate: rotateInterpolate }],
            }}
          >
            <Svg width={size} height={size}>
              <Defs>
                <LinearGradient id="bezelGrad" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0%" stopColor={bezelOuter} />
                  <Stop offset="50%" stopColor={bezelInner} />
                  <Stop offset="100%" stopColor={bezelOuter} />
                </LinearGradient>
                <RadialGradient id="activeSliceGrad" cx="50%" cy="50%" r="55%">
                  <Stop offset="20%" stopColor="#0891B2" />
                  <Stop offset="75%" stopColor={colors.accent} />
                  <Stop offset="100%" stopColor="#5CEEFF" />
                </RadialGradient>
                <RadialGradient id="hubRingGrad" cx="50%" cy="50%" r="50%">
                  <Stop offset="0%" stopColor={isDark ? '#1A2436' : '#E2E8F0'} />
                  <Stop offset="100%" stopColor={isDark ? '#0B0F19' : '#CBD5E1'} />
                </RadialGradient>
              </Defs>

              {/* Outer Machined Titanium Bezel */}
              <Circle
                cx={cx}
                cy={cy}
                r={outerBezelRadius}
                fill="url(#bezelGrad)"
                stroke={isCelebrating ? colors.accent : colors.borderLight}
                strokeWidth={isCelebrating ? 2.6 : 1.8}
              />
              {/* Subtle Inner Rim Track */}
              <Circle
                cx={cx}
                cy={cy}
                r={radius + 3.5}
                fill="none"
                stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}
                strokeWidth={1}
              />

              {/* Sculpted Wheel Wedges with Live Active Cyan Highlight */}
              {count === 1 ? (
                <Circle
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill="url(#activeSliceGrad)"
                  stroke={dividerColor}
                  strokeWidth={2}
                />
              ) : (
                visibleExercises.map((ex, idx) => {
                  const start = idx * sliceAngle;
                  const end = (idx + 1) * sliceAngle;
                  const mid = start + sliceAngle / 2;
                  const isActive = idx === teaserIndex;
                  const numPos = polarToCartesian(cx, cy, numberRadius, mid);
                  const pegPos = polarToCartesian(cx, cy, radius + 4.5, start);
                  const fill = isActive
                    ? 'url(#activeSliceGrad)'
                    : slicePalette[idx % slicePalette.length];

                  return (
                    <G key={ex.id}>
                      <Path
                        d={describeSlice(cx, cy, radius, start, end)}
                        fill={fill}
                        stroke={dividerColor}
                        strokeWidth={2}
                      />

                      {/* Subtle Grip-Plate Cutout Accent Arc inside each slice (nod to C5 logo) */}
                      <Path
                        d={describeArc(cx, cy, gripArcRadius, start + sliceAngle * 0.24, end - sliceAngle * 0.24)}
                        fill="none"
                        stroke={
                          isActive
                            ? 'rgba(11, 15, 25, 0.28)'
                            : isDark
                              ? 'rgba(255, 255, 255, 0.05)'
                              : 'rgba(15, 23, 42, 0.06)'
                        }
                        strokeWidth={4.5}
                        strokeLinecap="round"
                      />

                      {/* Slice Number */}
                      <SvgText
                        x={numPos.x}
                        y={numPos.y}
                        fill={isActive ? '#061018' : isDark ? '#CBD5E1' : '#334155'}
                        fontSize={isActive ? 13 : 11}
                        fontWeight="900"
                        textAnchor="middle"
                        alignmentBaseline="central"
                      >
                        {idx + 1}
                      </SvgText>

                      {/* Metallic Rim Peg on every divider */}
                      <Circle
                        cx={pegPos.x}
                        cy={pegPos.y}
                        r={isActive ? 3.2 : 2.5}
                        fill={isActive ? '#FFFFFF' : pegFill}
                        stroke={dividerColor}
                        strokeWidth={1}
                      />
                    </G>
                  );
                })
              )}

              {/* Machined Center Barbell Collar Ring */}
              <Circle
                cx={cx}
                cy={cy}
                r={48}
                fill="url(#hubRingGrad)"
                stroke={isCelebrating || isSpinning ? '#5CEEFF' : colors.accent}
                strokeWidth={2.5}
              />
              <Circle
                cx={cx}
                cy={cy}
                r={41.5}
                fill="none"
                stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)'}
                strokeWidth={1}
              />
            </Svg>
          </Animated.View>

          {/* Subtle Breathing Cyan Halo around Center DREH Button when idle */}
          {!isSpinning && !isCelebrating && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.centerPulseHalo,
                {
                  borderColor: colors.accent,
                  opacity: idleHaloOpacity,
                  transform: [{ scale: idleHaloScale }],
                },
              ]}
            />
          )}

          {/* Center Tactile Spin Hub Button */}
          <Pressable
            onPress={spin}
            disabled={isSpinning || isCelebrating || disabled}
            style={({ pressed }) => [
              styles.centerBtn,
              {
                backgroundColor: isCelebrating
                  ? '#FFFFFF'
                  : isSpinning
                    ? colors.surfaceHigh
                    : colors.accent,
                borderColor: isDark ? '#0B0F19' : '#FFFFFF',
                shadowColor: colors.accent,
              },
              pressed && !isSpinning && !isCelebrating && styles.centerBtnPressed,
            ]}
          >
            <Ionicons
              name={isCelebrating ? 'flash' : isSpinning ? 'sync' : 'refresh'}
              size={20}
              color={
                isCelebrating
                  ? '#0891B2'
                  : isSpinning
                    ? colors.accent
                    : colors.accentText
              }
              style={{ marginBottom: 1 }}
            />
            <Text
              style={[
                styles.centerBtnText,
                {
                  color: isCelebrating
                    ? '#061018'
                    : isSpinning
                      ? colors.accent
                      : colors.accentText,
                },
              ]}
            >
              {isCelebrating ? 'HIT!' : isSpinning ? 'SPIN' : 'DREH'}
            </Text>
          </Pressable>
        </Animated.View>
      </View>

      {/* Clean Footer + Quick Reshuffle when pool > 16 */}
      <View style={styles.footerWrap}>
        <Text style={[styles.hintText, { color: colors.textMuted }]}>
          {exercises.length > MAX_VISIBLE_SLICES
            ? `${MAX_VISIBLE_SLICES} von ${exercises.length} Übungen im Rad`
            : `${exercises.length} ${exercises.length === 1 ? 'Übung' : 'Übungen'} im Rad`}
        </Text>
        {exercises.length > MAX_VISIBLE_SLICES && (
          <Pressable
            onPress={handleReshuffle}
            disabled={isSpinning || isCelebrating}
            hitSlop={8}
            style={[
              styles.reshufflePill,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                opacity: isSpinning || isCelebrating ? 0.45 : 1,
              },
            ]}
          >
            <Ionicons name="shuffle-outline" size={13} color={colors.accent} />
            <Text style={[styles.reshuffleText, { color: colors.textSecondary }]}>Mischen</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    width: '100%',
    alignItems: 'center',
    gap: 10,
  },
  teaserBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.2,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  teaserThumbBox: {
    width: 40,
    height: 40,
    borderRadius: 9,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  teaserThumbImg: {
    width: '100%',
    height: '100%',
  },
  teaserKicker: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginBottom: 1,
  },
  teaserName: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  teaserEquipBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  teaserEquipText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  wheelStage: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ambientGlow: {
    position: 'absolute',
    borderWidth: 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 24,
  },
  shockwaveRing: {
    position: 'absolute',
    borderWidth: 3.5,
  },
  burstParticle: {
    position: 'absolute',
    zIndex: 12,
  },
  pointerWrap: {
    position: 'absolute',
    top: -3,
    zIndex: 15,
    alignItems: 'center',
  },
  wheelShadow: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.48,
    shadowRadius: 22,
    elevation: 12,
  },
  centerPulseHalo: {
    position: 'absolute',
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 2.5,
  },
  centerBtn: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
  },
  centerBtnPressed: {
    transform: [{ scale: 0.91 }],
    opacity: 0.94,
  },
  centerBtnText: {
    fontWeight: '900',
    fontSize: 11.5,
    letterSpacing: 1.1,
  },
  footerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingTop: 2,
    paddingBottom: 2,
  },
  hintText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  reshufflePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  reshuffleText: {
    fontSize: 11,
    fontWeight: '700',
  },
  emptyWrap: {
    borderRadius: 999,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 36,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
});
