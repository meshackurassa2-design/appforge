import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

/** Exact rounded house with a horizontal pill cutout (matches bottom nav left icon) */
export function HomeIcon({ size = 24, color = '#ffffff' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M11.1 2.8a1.5 1.5 0 0 1 1.8 0l7.5 5.9a1.5 1.5 0 0 1 .6 1.2v8.6a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5V9.9a1.5 1.5 0 0 1 .6-1.2l7.5-5.9ZM9 15.2a1 1 0 0 1 1-1h4a1 1 0 1 1 0 2h-4a1 1 0 0 1-1-1Z"
        fill={color}
      />
    </Svg>
  );
}

/** Exact outline house when inactive */
export function HomeOutlineIcon({ size = 24, color = '#ffffff' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 10.1a1.5 1.5 0 0 1 .6-1.2l6.5-5.1a1.5 1.5 0 0 1 1.8 0l6.5 5.1a1.5 1.5 0 0 1 .6 1.2v8.4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8.4Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path d="M10 15.2h4" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

/** Exact 4-shape grid: 3 rounded squares + 1 rotated diamond at top-right */
export function ProjectsGridIcon({
  size = 24,
  color = '#ffffff',
  filled = false,
}: IconProps & { filled?: boolean }) {
  const fill = filled ? color : 'none';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Top-left square */}
      <Rect
        x={3.6}
        y={3.6}
        width={6.8}
        height={6.8}
        rx={2}
        stroke={color}
        strokeWidth={1.9}
        fill={fill}
      />
      {/* Top-right rotated diamond */}
      <Rect
        x={14.6}
        y={4.2}
        width={5.6}
        height={5.6}
        rx={1.5}
        transform="rotate(45 17.4 7)"
        stroke={color}
        strokeWidth={1.9}
        fill={fill}
      />
      {/* Bottom-left square */}
      <Rect
        x={3.6}
        y={13.6}
        width={6.8}
        height={6.8}
        rx={2}
        stroke={color}
        strokeWidth={1.9}
        fill={fill}
      />
      {/* Bottom-right square */}
      <Rect
        x={13.6}
        y={13.6}
        width={6.8}
        height={6.8}
        rx={2}
        stroke={color}
        strokeWidth={1.9}
        fill={fill}
      />
    </Svg>
  );
}

/** Exact rounded speech bubble outline with bottom-left tail */
export function ChatBubbleIcon({ size = 24, color = '#ffffff' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5.5 18.2V6.8A2.8 2.8 0 0 1 8.3 4h9.4a2.8 2.8 0 0 1 2.8 2.8v7.4a2.8 2.8 0 0 1-2.8 2.8H8.6l-3.1 2.5a.45.45 0 0 1-.73-.35Z"
        stroke={color}
        strokeWidth={1.9}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Exact slim mobile phone outline with home indicator */
export function PhonePillIcon({ size = 16, color = '#ffffff' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x={6.2}
        y={2.8}
        width={11.6}
        height={18.4}
        rx={2.6}
        stroke={color}
        strokeWidth={1.9}
      />
      <Path d="M10.5 18.2h3" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
    </Svg>
  );
}

/** Exact clapperboard outline (matches "Videos and images" pill icon) */
export function ClapperIcon({ size = 16, color = '#ffffff' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x={3.2}
        y={5}
        width={17.6}
        height={14.6}
        rx={2.6}
        stroke={color}
        strokeWidth={1.9}
      />
      <Path d="M3.4 9.8h17.2" stroke={color} strokeWidth={1.8} />
      <Path d="M8.6 5l-1.8 4.8M13.6 5l-1.8 4.8M18.4 5l-1.8 4.8" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
    </Svg>
  );
}

export function MicIcon({ size = 20, color = '#ffffff' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={8.6} y={3} width={6.8} height={11.4} rx={3.4} stroke={color} strokeWidth={2.3} />
      <Path
        d="M5.4 11.4a6.6 6.6 0 0 0 13.2 0M12 18v3M8.8 21h6.4"
        stroke={color}
        strokeWidth={2.3}
        strokeLinecap="round"
      />
    </Svg>
  );
}

