import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAppForge } from '@/context/appforge-context';
import { testOpenRouterConnection } from '@/lib/openrouter';
import { MODEL_PRESETS, ReasoningEffort } from '@/types/appforge';

const EFFORTS: ReasoningEffort[] = ['off', 'low', 'medium', 'high'];

export default function SettingsModal() {
  const { settings, updateSettings } = useAppForge();
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [model, setModel] = useState(settings.model);
  const [reasoningEffort, setReasoningEffort] = useState<ReasoningEffort>(settings.reasoningEffort);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setApiKey(settings.apiKey);
    setModel(settings.model);
    setReasoningEffort(settings.reasoningEffort);
  }, [settings]);

  const draft = { ...settings, apiKey, model, reasoningEffort };

  const handleSave = async () => {
    await updateSettings(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testOpenRouterConnection(draft);
    setTestResult(res);
    setTesting(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#1a1a1d' }}>
      {/* Drag Handle */}
      <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 4 }}>
        <View
          style={{
            width: 40,
            height: 5,
            borderRadius: 99,
            backgroundColor: 'rgba(255,255,255,0.22)',
          }}
        />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={{ padding: 18, paddingBottom: 48, gap: 16 }}>
        {/* Header matching Screenshots 4 & 5 */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            onPress={() => router.back()}
            style={{
              width: 46,
              height: 46,
              borderRadius: 23,
              backgroundColor: '#28282c',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.08)',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <SymbolView name="arrow.down" size={18} tintColor="#ffffff" />
          </Pressable>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700' }}>Meshack Dapaz</Text>
            <Text style={{ color: '#71717a', fontSize: 13 }}>mirrymirry121@gmail.com</Text>
          </View>
          <View style={{ width: 46 }} />
        </View>

        {/* Workspace Card */}
        <View
          style={{
            backgroundColor: '#242428',
            borderRadius: 22,
            paddingHorizontal: 18,
            paddingVertical: 15,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
          }}>
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 7,
              backgroundColor: '#3f3f46',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>M</Text>
          </View>
          <Text style={{ flex: 1, color: '#f4f4f5', fontSize: 16, fontWeight: '500' }}>
            Meshack&apos;s AppForge
          </Text>
          <SymbolView name="chevron.right" size={13} tintColor="#71717a" />
        </View>

        {/* API Key Card */}
        <Text style={{ color: '#71717a', fontSize: 13, fontWeight: '600', marginLeft: 8, marginTop: 4 }}>
          OpenRouter
        </Text>
        <View
          style={{
            backgroundColor: '#242428',
            borderRadius: 22,
            paddingHorizontal: 16,
            paddingVertical: 12,
            gap: 8,
          }}>
          <TextInput
            value={apiKey}
            onChangeText={setApiKey}
            placeholder="sk-or-v1-..."
            placeholderTextColor="#52525b"
            secureTextEntry
            autoCapitalize="none"
            style={{ color: '#fff', fontSize: 15, paddingVertical: 4 }}
          />
        </View>

        {/* Customize / Model Group */}
        <Text style={{ color: '#71717a', fontSize: 13, fontWeight: '600', marginLeft: 8, marginTop: 4 }}>
          Customize
        </Text>
        <View style={{ backgroundColor: '#242428', borderRadius: 22, overflow: 'hidden' }}>
          {MODEL_PRESETS.filter((m) => m.id !== 'custom').map((preset, idx) => {
            const active = model === preset.id;
            return (
              <Pressable
                key={preset.id}
                onPress={() => setModel(preset.id)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 18,
                  paddingVertical: 15,
                  borderTopWidth: idx === 0 ? 0 : 1,
                  borderTopColor: 'rgba(255,255,255,0.06)',
                }}>
                <View>
                  <Text style={{ color: '#f4f4f5', fontSize: 15, fontWeight: '500' }}>
                    {preset.label}
                  </Text>
                  <Text style={{ color: '#71717a', fontSize: 12 }}>{preset.description}</Text>
                </View>
                {active ? (
                  <SymbolView name="checkmark.circle.fill" size={20} tintColor="#2563eb" />
                ) : (
                  <Text style={{ color: '#71717a', fontSize: 12 }}>{preset.badge}</Text>
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Reasoning Group */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {EFFORTS.map((eff) => {
            const active = reasoningEffort === eff;
            return (
              <Pressable
                key={eff}
                onPress={() => setReasoningEffort(eff)}
                style={{
                  flex: 1,
                  paddingVertical: 11,
                  borderRadius: 16,
                  alignItems: 'center',
                  backgroundColor: active ? '#2563eb' : '#242428',
                }}>
                <Text
                  style={{
                    color: '#fff',
                    fontSize: 13,
                    fontWeight: '600',
                    textTransform: 'capitalize',
                  }}>
                  {eff}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Test + Save */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable
            onPress={handleTest}
            disabled={testing}
            style={{
              flex: 1,
              backgroundColor: '#242428',
              borderRadius: 22,
              paddingVertical: 15,
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 8,
            }}>
            {testing && <ActivityIndicator size="small" color="#fff" />}
            <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600' }}>Test Key</Text>
          </Pressable>

          <Pressable
            onPress={handleSave}
            style={{
              flex: 1,
              backgroundColor: '#2563eb',
              borderRadius: 22,
              paddingVertical: 15,
              alignItems: 'center',
            }}>
            <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600' }}>
              {saved ? 'Saved' : 'Save'}
            </Text>
          </Pressable>
        </View>

        {testResult && (
          <Text
            style={{
              color: testResult.ok ? '#6ee7b7' : '#fda4af',
              fontSize: 13,
              textAlign: 'center',
            }}>
            {testResult.message}
          </Text>
        )}
      </ScrollView>
    </View>
  );
}
