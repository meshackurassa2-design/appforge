import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { AttachSheet } from '@/components/attach-sheet';
import { MicIcon } from '@/components/lovable-icons';
import { useAppForge } from '@/context/appforge-context';
import { bundleProjectToHtml } from '@/lib/bundler';
import { tapLight, tapSelection } from '@/lib/haptics';
import { formatRelativeTime } from '@/lib/storage';
import { useVoiceInput } from '@/lib/voice';

const COVER_GRADIENTS = [
  'linear-gradient(135deg, #1d4ed8 0%, #7c3aed 52%, #ec4899 100%)',
  'linear-gradient(135deg, #0f766e 0%, #0284c7 52%, #6366f1 100%)',
  'linear-gradient(135deg, #ea580c 0%, #e11d48 55%, #7c3aed 100%)',
  'linear-gradient(135deg, #1e293b 0%, #334155 50%, #4f46e5 100%)',
];

function MenuLinesIcon({ color = '#ffffff' }: { color?: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3.5 6.5h12M3.5 12h17M3.5 17.5h13.5"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function WaveformIcon({ color = '#ffffff' }: { color?: string }) {
  return (
    <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 10.5v3M8 7v10M12 4.5v15M16 7v10M20 10.5v3"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { projects, selectProject, deleteProject, sendMessage, startNewChat } = useAppForge();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<'Chat' | 'Build'>('Chat');
  const voice = useVoiceInput({ onTranscript: (text) => setPrompt(text) });

  const auroraOpacity = useRef(new Animated.Value(0)).current;
  const typingGlow = useRef(new Animated.Value(0)).current;
  const breath = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration: 2800,
          useNativeDriver: true,
        }),
        Animated.timing(breath, {
          toValue: 0,
          duration: 2800,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [breath]);

  const orbScale = breath.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.12] });
  const orbOpacity = breath.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.95] });

  useEffect(() => {
    Animated.timing(auroraOpacity, {
      toValue: mode === 'Build' ? 1 : 0,
      duration: 520,
      useNativeDriver: true,
    }).start();
  }, [mode, auroraOpacity]);

  useEffect(() => {
    Animated.timing(typingGlow, {
      toValue: prompt.trim().length > 0 ? 1 : 0,
      duration: 360,
      useNativeDriver: true,
    }).start();
  }, [prompt, typingGlow]);

  const latestProject = projects[0] || null;

  const drawerWidth = Math.round(width * 0.8);
  const shiftX = useRef(new Animated.Value(0)).current;
  const cornerRadius = shiftX.interpolate({
    inputRange: [0, drawerWidth],
    outputRange: [0, 38],
    extrapolate: 'clamp',
  });

  useEffect(() => {
    Animated.spring(shiftX, {
      toValue: drawerOpen ? drawerWidth : 0,
      useNativeDriver: false,
      damping: 26,
      stiffness: 240,
      mass: 0.9,
    }).start();
  }, [drawerOpen, drawerWidth, shiftX]);

  const handleSubmit = async (textOverride?: string) => {
    const cleaned = (textOverride ?? prompt).trim();
    if (!cleaned) return;
    Keyboard.dismiss();
    tapLight();
    setPrompt('');
    const pid = await sendMessage(cleaned, undefined, true);
    if (pid) {
      router.push(`/chat/${pid}` as never);
    }
  };

  const filtered = query.trim()
    ? projects.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
    : projects;

  return (
    <View style={{ flex: 1, backgroundColor: '#161618' }}>
      {/* ═══ LEFT SLIDE-OVER DRAWER (Screenshot 3) ═══ */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: drawerWidth,
          paddingTop: insets.top + 36,
          paddingBottom: Math.max(insets.bottom, 20),
          paddingHorizontal: 22,
          justifyContent: 'space-between',
        }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 20 }}>
          <Text style={{ color: '#71717a', fontSize: 15, fontWeight: '500' }}>Working on</Text>
          <View style={{ gap: 18 }}>
            {projects.length === 0 ? (
              <Text style={{ color: '#52525b', fontSize: 15 }}>No apps yet</Text>
            ) : (
              projects.map((proj) => (
                <View
                  key={proj.id}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Pressable
                    onPress={() => {
                      tapLight();
                      setDrawerOpen(false);
                      selectProject(proj.id);
                      router.push(`/chat/${proj.id}` as never);
                    }}
                    style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                    <View
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 7,
                        backgroundColor: '#1f1f22',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.1)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      {proj.files.length > 0 && (
                        <SymbolView name="sparkles" size={12} weight="bold" tintColor="#60a5fa" />
                      )}
                    </View>
                    <Text
                      style={{ color: '#f4f4f5', fontSize: 16, fontWeight: '500', flex: 1 }}
                      numberOfLines={1}>
                      {proj.name}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      tapSelection();
                      Alert.alert('Delete project?', `Remove "${proj.name}"?`, [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Delete',
                          style: 'destructive',
                          onPress: () => deleteProject(proj.id),
                        },
                      ]);
                    }}
                    hitSlop={10}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <SymbolView name="trash" size={15} tintColor="#71717a" />
                  </Pressable>
                </View>
              ))
            )}
          </View>
        </ScrollView>

        {/* Bottom Drawer Bar: MD avatar + blue Chat pill */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            onPress={() => {
              setDrawerOpen(false);
              router.push('/settings');
            }}
            style={{
              width: 46,
              height: 46,
              borderRadius: 23,
              backgroundColor: '#252529',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.12)',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ color: '#f4f4f5', fontSize: 14, fontWeight: '600' }}>MD</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setDrawerOpen(false);
              startNewChat();
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: '#2563eb',
              borderRadius: 999,
              paddingHorizontal: 20,
              paddingVertical: 12,
            }}>
            <SymbolView name="square.and.pencil" size={16} tintColor="#ffffff" />
            <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>Chat</Text>
          </Pressable>
        </View>
      </View>

      {/* ═══ MAIN SHIFTING SCREEN (Screenshots 1 & 2) ═══ */}
      <Animated.View
        style={{
          flex: 1,
          backgroundColor: '#121214',
          borderRadius: cornerRadius,
          overflow: 'hidden',
          transform: [{ translateX: shiftX }],
          shadowColor: '#000',
          shadowOpacity: 0.55,
          shadowRadius: 24,
          shadowOffset: { width: -8, height: 0 },
        }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}>
          {/* Tap anywhere outside the input to hide keyboard */}
          <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View
            style={{
              flex: 1,
              paddingTop: insets.top + 8,
              paddingHorizontal: 20,
              paddingBottom: Math.max(insets.bottom, 24),
              justifyContent: 'space-between',
              experimental_backgroundImage:
                'linear-gradient(180deg, #ff584d 0%, #ff3b8e 26%, #5b7cfa 62%, #181a24 90%, #121214 100%)',
            }}>
            {/* #3 Build-mode aurora cross-fade layer */}
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                opacity: auroraOpacity,
                experimental_backgroundImage:
                  'linear-gradient(180deg, #7c3aed 0%, #2563eb 32%, #06b6d4 62%, #0f172a 90%, #09090b 100%)',
              }}
            />

            {/* #3 Breathing luminous glow orbs */}
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: '18%',
                left: -60,
                width: 320,
                height: 320,
                borderRadius: 160,
                opacity: orbOpacity,
                transform: [{ scale: orbScale }],
                experimental_backgroundImage:
                  mode === 'Build'
                    ? 'radial-gradient(circle, rgba(56,189,248,0.65) 0%, rgba(37,99,235,0.32) 45%, rgba(0,0,0,0) 75%)'
                    : 'radial-gradient(circle, rgba(255,59,142,0.72) 0%, rgba(255,88,77,0.35) 45%, rgba(0,0,0,0) 75%)',
              }}
            />
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                bottom: '16%',
                right: -50,
                width: 300,
                height: 300,
                borderRadius: 150,
                opacity: orbOpacity,
                transform: [{ scale: orbScale }],
                experimental_backgroundImage:
                  mode === 'Build'
                    ? 'radial-gradient(circle, rgba(139,92,246,0.65) 0%, rgba(16,185,129,0.22) 48%, rgba(0,0,0,0) 75%)'
                    : 'radial-gradient(circle, rgba(91,124,250,0.72) 0%, rgba(219,39,119,0.28) 48%, rgba(0,0,0,0) 75%)',
              }}
            />

            {/* #3 Intense typing flare behind composer */}
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                opacity: typingGlow,
                experimental_backgroundImage:
                  mode === 'Build'
                    ? 'radial-gradient(ellipse 95% 45% at 50% 52%, rgba(56,189,248,0.42) 0%, rgba(59,130,246,0.18) 42%, rgba(0,0,0,0) 72%)'
                    : 'radial-gradient(ellipse 95% 45% at 50% 52%, rgba(255,59,142,0.42) 0%, rgba(91,124,250,0.18) 42%, rgba(0,0,0,0) 72%)',
              }}
            />
            {/* Top-left staggered menu button */}
            <Pressable
              onPress={() => {
                tapSelection();
                setDrawerOpen((v) => !v);
              }}
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: 'rgba(255,255,255,0.2)',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.3)',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <MenuLinesIcon color="#ffffff" />
            </Pressable>

            {/* Centered Hero Headline + Prompt Composer */}
            <View style={{ gap: 18, marginBottom: 18 }}>
              <Text
                style={{
                  color: 'rgba(255,255,255,0.9)',
                  fontSize: 40,
                  fontWeight: '800',
                  lineHeight: 43,
                  letterSpacing: -1.1,
                }}>
                Ready to build,{'\n'}Meshack?
              </Text>

              {/* Frosted Dark Prompt Box with luminous glow */}
              <View
                style={{
                  backgroundColor: 'rgba(30,32,40,0.82)',
                  borderRadius: 28,
                  borderWidth: 1,
                  borderColor:
                    prompt.trim().length > 0
                      ? mode === 'Build'
                        ? 'rgba(56,189,248,0.65)'
                        : 'rgba(255,88,142,0.65)'
                      : 'rgba(255,255,255,0.18)',
                  paddingHorizontal: 18,
                  paddingTop: 16,
                  paddingBottom: 14,
                  gap: 14,
                  shadowColor: mode === 'Build' ? '#38bdf8' : '#ff3b8e',
                  shadowOpacity: prompt.trim().length > 0 ? 0.55 : 0.28,
                  shadowRadius: prompt.trim().length > 0 ? 28 : 18,
                  shadowOffset: { width: 0, height: 0 },
                }}>
                <TextInput
                  value={prompt}
                  onChangeText={setPrompt}
                  placeholder="Build me an..."
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  multiline
                  scrollEnabled
                  textAlignVertical="top"
                  style={{
                    minHeight: 44,
                    maxHeight: 150,
                    color: '#ffffff',
                    fontSize: 16,
                    lineHeight: 22,
                  }}
                />

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}>
                  <Pressable
                    onPress={() => {
                      tapLight();
                      setAttachOpen(true);
                    }}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <SymbolView name="plus" size={18} weight="bold" tintColor="#ffffff" />
                  </Pressable>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Pressable
                      onPress={() => {
                        tapSelection();
                        setMode((m) => (m === 'Chat' ? 'Build' : 'Chat'));
                      }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        paddingHorizontal: 16,
                        paddingVertical: 10,
                        borderRadius: 999,
                        backgroundColor: 'rgba(255,255,255,0.09)',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.08)',
                      }}>
                      <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>
                        {mode}
                      </Text>
                      <SymbolView name="chevron.down" size={11} weight="bold" tintColor="#ffffff" />
                    </Pressable>

                    <Pressable
                      onPress={voice.toggle}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: voice.listening ? '#e11d48' : 'rgba(255,255,255,0.09)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <MicIcon size={18} color="#ffffff" />
                    </Pressable>

                    <Pressable
                      onPress={() => (prompt.trim() ? handleSubmit() : voice.toggle())}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: prompt.trim()
                          ? '#2563eb'
                          : voice.listening
                            ? '#e11d48'
                            : 'rgba(255,255,255,0.09)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      {prompt.trim() ? (
                        <SymbolView name="arrow.up" size={17} weight="bold" tintColor="#ffffff" />
                      ) : (
                        <WaveformIcon color="#ffffff" />
                      )}
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>

            {/* #1 Borderless free-floating Continue row (no box!) */}
            {latestProject ? (
              <Pressable
                onPress={() => {
                  tapLight();
                  selectProject(latestProject.id);
                  router.push(`/chat/${latestProject.id}` as never);
                }}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 6,
                  paddingVertical: 8,
                  opacity: pressed ? 0.65 : 1,
                })}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text
                    style={{ color: 'rgba(255,255,255,0.92)', fontSize: 16, fontWeight: '700' }}
                    numberOfLines={1}>
                    Continue · {latestProject.name}
                  </Text>
                  <Text style={{ color: 'rgba(255,255,255,0.52)', fontSize: 12, fontWeight: '500' }}>
                    Edited {formatRelativeTime(latestProject.updatedAt)}
                  </Text>
                </View>

                <SymbolView
                  name="arrow.right"
                  size={17}
                  weight="bold"
                  tintColor="rgba(255,255,255,0.88)"
                />
              </Pressable>
            ) : (
              <View style={{ height: 12 }} />
            )}
          </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>

        {/* Tap scrim to close drawer */}
        {drawerOpen && (
          <Pressable
            onPress={() => setDrawerOpen(false)}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          />
        )}
      </Animated.View>

      <AttachSheet
        visible={attachOpen}
        onClose={() => setAttachOpen(false)}
        onPickPrompt={(prefix) => setPrompt((prev) => (prev ? prev : prefix))}
      />
    </View>
  );
}
