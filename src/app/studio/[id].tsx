import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useAppForge } from '@/context/appforge-context';
import { bundleProjectToHtml } from '@/lib/bundler';
import { tapMedium, tapSelection } from '@/lib/haptics';

export default function PreviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { projects } = useAppForge();

  const [showCode, setShowCode] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedFile, setSelectedFile] = useState('index.html');

  const project = projects.find((p) => p.id === id);

  const bundledHtml = useMemo(() => {
    if (!project || project.files.length === 0) return '';
    return bundleProjectToHtml(project.files);
  }, [project]);

  if (!project) {
    return (
      <View style={{ flex: 1, backgroundColor: '#09090b', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#a1a1aa', fontSize: 15 }}>App not found.</Text>
      </View>
    );
  }

  const activeFile = project.files.find((f) => f.path === selectedFile) || project.files[0];

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: '#111114' }}>
      {/* Clean Custom Header — zero clipped iOS pill! */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 14,
          paddingVertical: 10,
          gap: 10,
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(255,255,255,0.08)',
        }}>
        <Pressable
          onPress={() => router.back()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: '#222226',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.09)',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <SymbolView name="chevron.left" size={16} weight="bold" tintColor="#ffffff" />
        </Pressable>

        <Text
          style={{ flex: 1, color: '#ffffff', fontSize: 16, fontWeight: '700', textAlign: 'center' }}
          numberOfLines={1}>
          {project.name}
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            onPress={() => {
              tapMedium();
              setReloadKey((k) => k + 1);
            }}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: '#222226',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.09)',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <SymbolView name="arrow.clockwise" size={16} weight="semibold" tintColor="#ffffff" />
          </Pressable>

          <Pressable
            onPress={() => {
              tapSelection();
              setShowCode((v) => !v);
            }}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: showCode ? '#2563eb' : '#222226',
              borderWidth: 1,
              borderColor: showCode ? '#3b82f6' : 'rgba(255,255,255,0.09)',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <SymbolView
              name={showCode ? 'eye' : 'chevron.left.forwardslash.chevron.right'}
              size={15}
              weight="semibold"
              tintColor="#ffffff"
            />
          </Pressable>
        </View>
      </View>

      {showCode ? (
        <View style={{ flex: 1, backgroundColor: '#0c0c0e' }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{
              maxHeight: 48,
              borderBottomWidth: 1,
              borderBottomColor: 'rgba(255,255,255,0.08)',
              backgroundColor: '#141418',
            }}
            contentContainerStyle={{ paddingHorizontal: 14, alignItems: 'center', gap: 8 }}>
            {project.files.map((f) => {
              const active = activeFile?.path === f.path;
              return (
                <Pressable
                  key={f.path}
                  onPress={() => setSelectedFile(f.path)}
                  style={{
                    paddingHorizontal: 13,
                    paddingVertical: 7,
                    borderRadius: 999,
                    backgroundColor: active ? '#2563eb' : 'rgba(255,255,255,0.06)',
                  }}>
                  <Text
                    style={{
                      color: active ? '#ffffff' : '#a1a1aa',
                      fontSize: 12,
                      fontWeight: '600',
                    }}>
                    {f.path}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <ScrollView style={{ flex: 1, padding: 16 }}>
            <Text
              selectable
              style={{
                color: '#e4e4e7',
                fontSize: 12,
                lineHeight: 19,
                fontFamily: process.env.EXPO_OS === 'ios' ? 'Menlo' : 'monospace',
              }}>
              {activeFile?.content || 'No files yet.'}
            </Text>
          </ScrollView>
        </View>
      ) : (
        <WebView
          key={reloadKey}
          originWhitelist={['*']}
          source={{ html: bundledHtml }}
          javaScriptEnabled
          domStorageEnabled
          style={{ flex: 1, backgroundColor: '#09090b' }}
        />
      )}
    </SafeAreaView>
  );
}
