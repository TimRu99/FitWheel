import React, { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, G, Path, Polygon, Text as SvgText } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Exercise } from '../types';
import { Colors, WheelAccentPalette, WheelPalette } from '../theme';
import { truncateLabel } from '../utils/format';

interface SpinWheelProps {
  exercises: Exercise[];
  size?: number;
  onResult: (exercise: Exercise) => void;
  disabled?: boolean;
}

const MAX_VISIBLE_SLICES = 16;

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

export function SpinWheel({ exercises, size = 308, onResult, disabled }: SpinWheelProps) {
  const rotation = useRef(new Animated.Value(0)).current;
  const currentRotation = useRef(0);
  const [isSpinning, setIsSpinning] = useState(false);

  const visibleExercises = useMemo(() => {
    if (exercises.length <= MAX_VISIBLE_SLICES) return exercises;
    return exercises.slice(0, MAX_VISIBLE_SLICES);
  }, [exercises]);

  const count = visibleExercises.length;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 10;
  const sliceAngle = count > 0 ? 360 / count : 360;

  const spin = () => {
    if (isSpinning || disabled || count === 0) return;

    setIsSpinning(true);
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }

    // Choose a random exercise from the visible wheel slices so pointer matches the winner 100%
    const winnerIndex = Math.floor(Math.random() * count);
    const winner = visibleExercises[winnerIndex];

    // Slice winnerIndex spans [winnerIndex * sliceAngle, (winnerIndex + 1) * sliceAngle] clockwise from top (0°).
    // Center of that slice is:
    const sliceCenter = winnerIndex * sliceAngle + sliceAngle / 2;
    // Small natural jitter inside the slice so it doesn't always stop dead-center
    const jitter = (Math.random() - 0.5) * sliceAngle * 0.55;
    // Angle needed mod 360 so that sliceCenter sits under the top pointer (0°):
    const targetMod = (360 - ((sliceCenter + jitter) % 360)) % 360;
    const currentMod = ((currentRotation.current % 360) + 360) % 360;
    const deltaToTarget = (targetMod - currentMod + 360) % 360;
    const extraTurns = (5 + Math.floor(Math.random() * 2)) * 360;
    const nextAngle = currentRotation.current + extraTurns + deltaToTarget;

    Animated.timing(rotation, {
      toValue: nextAngle,
      duration: 3400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start(() => {
      currentRotation.current = nextAngle;
      setIsSpinning(false);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      onResult(winner);
    });
  };

  const rotateInterpolate = rotation.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });

  if (count === 0) {
    return (
      <View style={[styles.emptyWrap, { width: size, height: size }]}>
        <Text style={styles.emptyTitle}>Rad ist leer</Text>
        <Text style={styles.emptySubtitle}>
          Passe deine Filter oder den Trainingstag an, damit Übungen im Rad landen.
        </Text>
      </View>
    );
  }

  const labelRadius = radius * 0.63;
  const maxChars = count <= 6 ? 18 : count <= 10 ? 15 : 12;
  const fontSize = count <= 6 ? 11.5 : count <= 10 ? 10 : 8.8;

  return (
    <View style={[styles.container, { width: size, height: size + 16 }]}>
      {/* Top Pointer */}
      <View style={styles.pointerWrap} pointerEvents="none">
        <Svg width={34} height={26} viewBox="0 0 34 26">
          <Polygon
            points="17,24 3,3 31,3"
            fill={Colors.accent}
            stroke={Colors.bg}
            strokeWidth={2.5}
          />
        </Svg>
      </View>

      {/* Wheel */}
      <View style={[styles.wheelShadow, { width: size, height: size, borderRadius: size / 2 }]}>
        <Animated.View
          style={{
            width: size,
            height: size,
            transform: [{ rotate: rotateInterpolate }],
          }}
        >
          <Svg width={size} height={size}>
            {/* Outer Ring */}
            <Circle
              cx={cx}
              cy={cy}
              r={radius + 6}
              fill={Colors.surfaceElevated}
              stroke={Colors.borderLight}
              strokeWidth={2}
            />

            {/* Slices */}
            {count === 1 ? (
              <G>
                <Circle
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill={WheelPalette[0]}
                  stroke={Colors.accent}
                  strokeWidth={2}
                />
                <SvgText
                  x={cx}
                  y={cy - radius * 0.52}
                  fill={Colors.text}
                  fontSize={13}
                  fontWeight="700"
                  textAnchor="middle"
                >
                  {truncateLabel(visibleExercises[0].name, 22)}
                </SvgText>
              </G>
            ) : (
              visibleExercises.map((ex, idx) => {
                const start = idx * sliceAngle;
                const end = (idx + 1) * sliceAngle;
                const mid = start + sliceAngle / 2;
                const labelPos = polarToCartesian(cx, cy, labelRadius, mid);
                // Orient text radially toward center
                const textRotate = mid - 90;
                const fill = WheelPalette[idx % WheelPalette.length];
                const dotColor = WheelAccentPalette[idx % WheelAccentPalette.length];
                const dotPos = polarToCartesian(cx, cy, radius - 10, mid);

                return (
                  <G key={ex.id}>
                    <Path
                      d={describeSlice(cx, cy, radius, start, end)}
                      fill={fill}
                      stroke={Colors.bg}
                      strokeWidth={1.8}
                    />
                    <Circle cx={dotPos.x} cy={dotPos.y} r={3} fill={dotColor} />
                    <SvgText
                      x={labelPos.x}
                      y={labelPos.y}
                      fill={Colors.text}
                      fontSize={fontSize}
                      fontWeight="600"
                      textAnchor="middle"
                      alignmentBaseline="central"
                      transform={`rotate(${textRotate}, ${labelPos.x}, ${labelPos.y})`}
                    >
                      {truncateLabel(ex.name, maxChars)}
                    </SvgText>
                  </G>
                );
              })
            )}

            {/* Inner accent ring */}
            <Circle
              cx={cx}
              cy={cy}
              r={42}
              fill={Colors.bg}
              stroke={Colors.accent}
              strokeWidth={3}
            />
          </Svg>
        </Animated.View>

        {/* Center Spin Button */}
        <Pressable
          onPress={spin}
          disabled={isSpinning || disabled}
          style={({ pressed }) => [
            styles.centerBtn,
            pressed && !isSpinning && styles.centerBtnPressed,
            isSpinning && styles.centerBtnSpinning,
          ]}
        >
          <Text style={styles.centerBtnText}>{isSpinning ? '···' : 'DREH'}</Text>
        </Pressable>
      </View>

      {exercises.length > MAX_VISIBLE_SLICES && (
        <Text style={styles.capNote}>
          Zeigt {MAX_VISIBLE_SLICES} von {exercises.length} gefilterten Übungen
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 14,
  },
  pointerWrap: {
    position: 'absolute',
    top: 0,
    zIndex: 10,
    alignItems: 'center',
  },
  wheelShadow: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 10,
  },
  centerBtn: {
    position: 'absolute',
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.bg,
  },
  centerBtnPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.92,
  },
  centerBtnSpinning: {
    backgroundColor: Colors.surfaceHigh,
  },
  centerBtnText: {
    color: Colors.accentText,
    fontWeight: '900',
    fontSize: 13,
    letterSpacing: 1,
  },
  emptyWrap: {
    borderRadius: 999,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Colors.borderLight,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 36,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
  },
  emptySubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  capNote: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 8,
  },
});
