import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import Svg, {
  ClipPath,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

/** Exact vector silhouette of the bold AppForge 2D A + Anvil emblem */
const LOGO_OUTLINE_PATH =
  'M42 18 L58 18 L70 48 L82 48 L82 56 L72 64 L79 74 L82 74 L82 82 L63 82 L59 74 L41 74 L37 82 L18 82 L18 74 L21 74 L28 64 L18 56 L18 48 L30 48 Z';

/** Crisp 4-point diamond spark core inside the A + Anvil */
const SPARK_CORE_PATH = 'M50 32 L54 45 L62 49 L54 53 L50 66 L46 53 L38 49 L46 45 Z';

const PERIMETER_LEN = 380;

interface AnimatedSplashProps {
  onFinish: () => void;
}

export function AnimatedSplash({ onFinish }: AnimatedSplashProps) {
  const strokeProgress = useRef(new Animated.Value(PERIMETER_LEN)).current;
  const fillOpacity = useRef(new Animated.Value(0)).current;
  const sparkOpacity = useRef(new Animated.Value(0)).current;
  const sheenX = useRef(new Animated.Value(-80)).current;
  const wordOpacity = useRef(new Animated.Value(0)).current;
  const wordY = useRef(new Animated.Value(8)).current;
  const containerOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const smoothOut = Easing.bezier(0.22, 1, 0.36, 1);

    Animated.sequence([
      Animated.parallel([
        // 1. Precision vector stroke draw (no bounce)
        Animated.timing(strokeProgress, {
          toValue: 0,
          duration: 720,
          easing: smoothOut,
          useNativeDriver: false,
        }),
        // 2. Gradient fill smoothly illuminates inside
        Animated.timing(fillOpacity, {
          toValue: 1,
          duration: 600,
          delay: 360,
          easing: smoothOut,
          useNativeDriver: false,
        }),
        // 3. Soft diagonal light sheen sweeps across once
        Animated.timing(sheenX, {
          toValue: 120,
          duration: 780,
          delay: 520,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: false,
        }),
        // 4. Diamond spark core softly ignites
        Animated.timing(sparkOpacity, {
          toValue: 1,
          duration: 420,
          delay: 640,
          easing: smoothOut,
          useNativeDriver: false,
        }),
        // 5. Wordmark fades & glides smoothly up 8px
        Animated.timing(wordOpacity, {
          toValue: 1,
          duration: 440,
          delay: 760,
          easing: smoothOut,
          useNativeDriver: true,
        }),
        Animated.timing(wordY, {
          toValue: 0,
          duration: 440,
          delay: 760,
          easing: smoothOut,
          useNativeDriver: true,
        }),
      ]),
      // Hold briefly so the finished mark reads crisply
      Animated.delay(480),
      // Smooth cross-fade into the app
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 420,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      onFinish();
    });
  }, [
    containerOpacity,
    fillOpacity,
    onFinish,
    sheenX,
    sparkOpacity,
    strokeProgress,
    wordOpacity,
    wordY,
  ]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 999,
        backgroundColor: '#0a0a0c',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 18,
        opacity: containerOpacity,
      }}>
      <View style={{ width: 128, height: 128, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={128} height={128} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="forgeGrad" x1="12%" y1="15%" x2="88%" y2="85%">
              <Stop offset="0%" stopColor="#ff584d" />
              <Stop offset="48%" stopColor="#ff3b8e" />
              <Stop offset="100%" stopColor="#4f7cff" />
            </LinearGradient>
            <LinearGradient id="sheenGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <Stop offset="50%" stopColor="#ffffff" stopOpacity="0.45" />
              <Stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </LinearGradient>
            <ClipPath id="logoClip">
              <Path d={LOGO_OUTLINE_PATH} />
            </ClipPath>
          </Defs>

          {/* Animated gradient fill */}
          <AnimatedPath
            d={LOGO_OUTLINE_PATH}
            fill="url(#forgeGrad)"
            opacity={fillOpacity}
          />

          {/* Sweeping diagonal light sheen clipped inside logo */}
          <AnimatedRect
            x={sheenX}
            y={0}
            width={40}
            height={100}
            fill="url(#sheenGrad)"
            clipPath="url(#logoClip)"
            opacity={fillOpacity}
          />

          {/* Drawing vector stroke outline */}
          <AnimatedPath
            d={LOGO_OUTLINE_PATH}
            fill="none"
            stroke="url(#forgeGrad)"
            strokeWidth={2.2}
            strokeLinejoin="round"
            strokeDasharray={PERIMETER_LEN}
            strokeDashoffset={strokeProgress}
          />

          {/* Crisp negative-space diamond spark core */}
          <AnimatedPath
            d={SPARK_CORE_PATH}
            fill="#0a0a0c"
            opacity={sparkOpacity}
          />
        </Svg>
      </View>

      <Animated.View
        style={{
          opacity: wordOpacity,
          transform: [{ translateY: wordY }],
        }}>
        <Text
          style={{
            color: '#f4f4f5',
            fontSize: 22,
            fontWeight: '700',
            letterSpacing: 0.4,
          }}>
          AppForge
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

