import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Mask, Path, Polygon, Stop } from 'react-native-svg';
import { useApp } from '../context/AppContext';

interface GripPlateLogoProps {
  size?: number;
}

/**
 * Pure crisp vector version of the C5 Grip-Plate Fit/Gym Randomizer logo.
 * 100% transparent background (no box/border), razor-sharp at every DPI in Dark & Light mode.
 */
export function GripPlateLogo({ size = 36 }: GripPlateLogoProps) {
  const { colors, state } = useApp();
  const isDark = state.theme.mode === 'dark';

  const plateFill = isDark ? '#2A3548' : '#334155';
  const plateRim = isDark ? '#3D4C66' : '#475569';
  const pointerFill = isDark ? '#FFFFFF' : '#0F172A';

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="c5CyanGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#38E8FF" />
          <Stop offset="100%" stopColor={colors.accent} />
        </LinearGradient>
        <LinearGradient id="c5PlateGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={plateRim} />
          <Stop offset="100%" stopColor={plateFill} />
        </LinearGradient>

        {/* Mask cuts out the 3 curved grip handles, center barbell hole, and 3 clean 120° radial gaps */}
        <Mask id="gripCutouts">
          <Circle cx="50" cy="54" r="42" fill="#FFFFFF" />
          {/* Center barbell hole */}
          <Circle cx="50" cy="54" r="10.5" fill="#000000" />
          {/* Inner sleeve ring groove */}
          <Circle cx="50" cy="54" r="17.5" fill="none" stroke="#000000" strokeWidth="2.8" />
          {/* 3 radial 120-degree divider gaps */}
          <Path
            d="M 50 54 L 13.6 33 M 50 54 L 86.4 33 M 50 54 L 50 96"
            stroke="#000000"
            strokeWidth="3.2"
            strokeLinecap="butt"
          />
          {/* Top curved grip cutout */}
          <Path
            d="M 38.5 29.5 A 26.5 26.5 0 0 1 61.5 29.5"
            fill="none"
            stroke="#000000"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Bottom-left curved grip cutout */}
          <Path
            d="M 27 51.5 A 26.5 26.5 0 0 0 38.5 76"
            fill="none"
            stroke="#000000"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Bottom-right curved grip cutout */}
          <Path
            d="M 73 51.5 A 26.5 26.5 0 0 1 61.5 76"
            fill="none"
            stroke="#000000"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Clean notch under pointer */}
          <Polygon points="50,24 41.5,8 58.5,8" fill="#000000" />
        </Mask>
      </Defs>

      {/* Base 3-grip plate (lower 2/3 slate + top 1/3 electric cyan) */}
      <Circle cx="50" cy="54" r="42" fill="url(#c5PlateGrad)" mask="url(#gripCutouts)" />
      {/* Top 120° cyan wedge (-150° to -30° around center 50,54) */}
      <Path
        d="M 50 54 L 13.6 33 A 42 42 0 0 1 86.4 33 Z"
        fill="url(#c5CyanGrad)"
        mask="url(#gripCutouts)"
      />
      {/* Subtle center collar ring */}
      <Circle cx="50" cy="54" r="14" fill="none" stroke={plateFill} strokeWidth="5.2" />
      {/* Subtle rim highlight */}
      <Circle
        cx="50"
        cy="54"
        r="41.2"
        fill="none"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1.2"
        mask="url(#gripCutouts)"
      />

      {/* Razor-sharp pointer triangle at 12 o'clock */}
      <Polygon points="50,21.5 43.2,9 56.8,9" fill={pointerFill} />
    </Svg>
  );
}
