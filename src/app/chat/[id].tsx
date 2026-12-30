import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppForge } from '@/context/appforge-context';
import { tapLight, tapMedium, tapSelection } from '@/lib/haptics';
import { useVoiceInput } from '@/lib/voice';

const PIPELINE = ['index.html', 'styles.css', 'app.js'];

export default function ProjectChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { projects, generation, sendMessage, stopGeneration } = useAppForge();

  const [input, setInput] = useState('');
  const voice = useVoiceInput({ onTranscript: (text) => setInput(text) });
  const [answerText, setAnswerText] = useState('');
  const [dismissedMsgId, setDismissedMsgId] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const project = projects.find((p) => p.id === id);
  const messages = project?.messages || [];
  const isGenerating = Boolean(generation && generation.projectId === id);

  useEffect(() => {
    if (!isGenerating || !generation) {
      setElapsed(0);
      return;
    }
    const timer = setInterval(() => {
      setElapsed((Date.now() - generation.startedAt) / 1000);
    }, 100);
    return () => clearInterval(timer);
  }, [isGenerating, generation]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages.length, generation?.bytesWritten]);

  const handleSend = (text?: string) => {
    const cleaned = (text ?? input).trim();
    if (!cleaned || isGenerating || !id) return;
    tapLight();
    setInput('');
    setAnswerText('');
    sendMessage(cleaned, id);
  };

  const lastMsg = messages[messages.length - 1];
  const hasActiveQuestion =
    !isGenerating &&
    lastMsg &&
    lastMsg.role === 'assistant' &&
    !lastMsg.error &&
    (!lastMsg.filesChanged || lastMsg.filesChanged.length === 0) &&
    lastMsg.id !== dismissedMsgId;

  const completedFiles =
    generation && generation.content
      ? PIPELINE.filter((file) =>
          new RegExp(`<file\\s+path=["']${file}["'][^>]*>[\\s\\S]*?<\\/file>`, 'i').test(
            generation.content
          )
        )
      : [];

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: '#161618' }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}>
        {/* Top Bar matching Lovable Screenshot 2 */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 14,
            paddingVertical: 10,
            gap: 10,
          }}>
          <Pressable
            onPress={() => router.back()}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.07)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.1)',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <SymbolView name="xmark" size={16} tintColor="#ffffff" />
          </Pressable>

          <Pressable
            onPress={() => router.back()}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              backgroundColor: 'rgba(255,255,255,0.07)',
              borderRadius: 999,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.1)',
              paddingVertical: 9,
              paddingHorizontal: 16,
            }}>
            <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
              {project?.name || 'New Project'}
            </Text>
            <SymbolView name="chevron.down" size={12} tintColor="rgba(255,255,255,0.65)" />
          </Pressable>

          <Pressable
            disabled={!project || project.files.length === 0}
            onPress={() => project && router.push(`/studio/${project.id}`)}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor:
                project && project.files.length > 0 ? '#2563eb' : 'rgba(255,255,255,0.07)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.1)',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <SymbolView name="chevron.right" size={16} tintColor="#ffffff" />
          </Pressable>
        </View>

        {/* Messages */}
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 16,
            paddingVertical: 14,
            gap: 16,
            justifyContent: 'flex-end',
          }}>
          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <View key={msg.id} style={{ alignItems: 'flex-end', gap: 7 }}>
                  <View
                    style={{
                      maxWidth: '86%',
                      backgroundColor: '#27272a',
                      borderRadius: 22,
                      borderWidth: 1,
                      borderColor: 'rgba(255,255,255,0.07)',
                      paddingHorizontal: 16,
                      paddingVertical: 12,
                    }}>
                    <Text style={{ color: '#f4f4f5', fontSize: 15, lineHeight: 21 }}>
                      {msg.content}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 4 }}>
                    <Text style={{ color: '#71717a', fontSize: 12 }}>
                      Today at{' '}
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </Text>
                    <SymbolView name="doc.on.doc" size={13} tintColor="#71717a" />
                    <SymbolView name="link" size={13} tintColor="#71717a" />
                  </View>
                </View>
              );
            }

            if (hasActiveQuestion && msg.id === lastMsg.id) return null;

            return (
              <View key={msg.id} style={{ alignItems: 'flex-start', gap: 8, maxWidth: '94%' }}>
                <Text
                  selectable
                  style={{
                    color: msg.error ? '#fda4af' : '#e4e4e7',
                    fontSize: 15,
                    lineHeight: 22,
                  }}>
                  {msg.error || msg.content}
                </Text>

                {msg.filesChanged && msg.filesChanged.length > 0 && project && (
                  <Pressable
                    onPress={() => {
                      tapMedium();
                      router.push(`/studio/${project.id}`);
                    }}
                    style={{
                      backgroundColor: '#2563eb',
                      borderRadius: 14,
                      paddingVertical: 11,
                      paddingHorizontal: 16,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                    }}>
                    <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>
                      Open Live App
                    </Text>
                    <SymbolView name="arrow.right" size={14} tintColor="#ffffff" />
                  </Pressable>
                )}
              </View>
            );
          })}

          {/* Exact Lovable Inline Question Card */}
          {hasActiveQuestion && lastMsg && (
            <View
              style={{
                backgroundColor: '#222226',
                borderRadius: 20,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.09)',
                overflow: 'hidden',
                borderCurve: 'continuous',
              }}>
              <View style={{ padding: 16, gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                  <Text
                    style={{
                      flex: 1,
                      color: '#f4f4f5',
                      fontSize: 15,
                      fontWeight: '500',
                      lineHeight: 22,
                    }}>
                    {lastMsg.content}
                  </Text>
                  <Pressable onPress={() => setDismissedMsgId(lastMsg.id)}>
                    <SymbolView name="xmark" size={14} tintColor="#a1a1aa" />
                  </Pressable>
                </View>

                {lastMsg.choices && lastMsg.choices.length > 0 && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
                    {lastMsg.choices.map((choice) => (
                      <Pressable
                        key={choice}
                        onPress={() => handleSend(choice)}
                        style={{
                          backgroundColor: 'rgba(255,255,255,0.06)',
                          borderRadius: 999,
                          borderWidth: 1,
                          borderColor: 'rgba(255,255,255,0.12)',
                          paddingHorizontal: 12,
                          paddingVertical: 7,
                        }}>
                        <Text style={{ color: '#e4e4e7', fontSize: 13 }}>{choice}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                <TextInput
                  value={answerText}
                  onChangeText={setAnswerText}
                  placeholder="Your answer..."
                  placeholderTextColor="#71717a"
                  style={{
                    backgroundColor: '#1a1a1e',
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.08)',
                    color: '#f4f4f5',
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    fontSize: 15,
                  }}
                />
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 16,
                  paddingVertical: 11,
                  borderTopWidth: 1,
                  borderTopColor: 'rgba(255,255,255,0.06)',
                  backgroundColor: '#1b1b1f',
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View
                    style={{
                      width: 11,
                      height: 11,
                      borderRadius: 6,
                      borderWidth: 1.5,
                      borderColor: '#71717a',
                    }}
                  />
                  <Text style={{ color: '#a1a1aa', fontSize: 13 }}>Working in the background</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  <Pressable onPress={() => handleSend('Just build it!')}>
                    <Text style={{ color: '#e4e4e7', fontSize: 14, fontWeight: '600' }}>Skip</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleSend(answerText || 'Just build it!')}
                    style={{
                      backgroundColor: '#2563eb',
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 999,
                    }}>
                    <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>Submit</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          )}

          {/* Live Status Line */}
          {isGenerating && generation && (
            <View style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <ActivityIndicator size="small" color="#3b82f6" />
                <Text style={{ color: '#a1a1aa', fontSize: 14 }}>
                  {generation.activeFilePath
                    ? `Building ${generation.activeFilePath}… (${elapsed.toFixed(1)}s)`
                    : `Working in the background… (${elapsed.toFixed(1)}s)`}
                </Text>
              </View>
              {(generation.activeFilePath || completedFiles.length > 0) && (
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {PIPELINE.map((file) => {
                    const done = completedFiles.includes(file);
                    const active = generation.activeFilePath === file;
                    return (
                      <View
                        key={file}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 999,
                          backgroundColor: done
                            ? 'rgba(16,185,129,0.16)'
                            : active
                              ? 'rgba(59,130,246,0.22)'
                              : 'rgba(255,255,255,0.05)',
                        }}>
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '600',
                            color: done ? '#6ee7b7' : active ? '#93c5fd' : '#71717a',
                          }}>
                          {done ? '✓ ' : ''}
                          {file}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* Bottom Follow-up Composer */}
        <View style={{ paddingHorizontal: 14, paddingTop: 4, paddingBottom: 8, gap: 6 }}>
          {(hasActiveQuestion || isGenerating) && (
            <Text style={{ color: '#a1a1aa', fontSize: 14, paddingLeft: 4 }}>
              {hasActiveQuestion ? 'Asking a question' : 'Building your app…'}
            </Text>
          )}

          <View
            style={{
              backgroundColor: '#222226',
              borderRadius: 26,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.09)',
              paddingHorizontal: 14,
              paddingTop: 12,
              paddingBottom: 10,
              gap: 12,
            }}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Send follow-up..."
              placeholderTextColor="#71717a"
              multiline
              style={{ color: '#f4f4f5', fontSize: 15, maxHeight: 90, paddingHorizontal: 4 }}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Pressable
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <SymbolView name="plus" size={16} tintColor="#ffffff" />
              </Pressable>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 999,
                    backgroundColor: 'rgba(255,255,255,0.08)',
                  }}>
                  <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>Build</Text>
                  <SymbolView name="chevron.down" size={10} tintColor="rgba(255,255,255,0.75)" />
                </View>

                <Pressable
                  onPress={voice.toggle}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    backgroundColor: voice.listening ? '#e11d48' : 'rgba(255,255,255,0.08)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <SymbolView name="mic" size={15} tintColor="#ffffff" />
                </Pressable>

                {isGenerating ? (
                  <Pressable
                    onPress={stopGeneration}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      backgroundColor: 'rgba(255,255,255,0.12)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <SymbolView name="stop.fill" size={12} tintColor="#ffffff" />
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => handleSend()}
                    disabled={!input.trim()}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      backgroundColor: input.trim() ? '#2563eb' : 'rgba(255,255,255,0.1)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <SymbolView name="arrow.up" size={16} tintColor="#ffffff" />
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
