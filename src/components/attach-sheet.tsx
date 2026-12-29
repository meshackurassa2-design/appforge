import { SymbolView } from 'expo-symbols';
import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

interface AttachSheetProps {
  visible: boolean;
  onClose: () => void;
  onPickPrompt: (prefix: string) => void;
}

const ROWS = [
  { icon: 'text.bubble', label: 'Add context', prefix: 'Use this context: ' },
  { icon: 'cylinder.split.1x2', label: 'Databases', prefix: 'Include local data persistence for ' },
  { icon: 'globe', label: 'Import website', prefix: 'Redesign this website: https://' },
  { icon: 'slider.horizontal.3', label: 'Manage connectors', prefix: 'Connect API integration for ' },
] as const;

export function AttachSheet({ visible, onClose, onPickPrompt }: AttachSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: 'transparent',
          justifyContent: 'flex-end',
        }}>
        <Pressable
          onPress={() => { }}
          style={{
            backgroundColor: '#1e1e21',
            borderTopLeftRadius: 34,
            borderTopRightRadius: 34,
            paddingHorizontal: 18,
            paddingTop: 10,
            paddingBottom: 34,
            gap: 18,
          }}>
          {/* Handle */}
          <View style={{ alignItems: 'center' }}>
            <View
              style={{
                width: 40,
                height: 5,
                borderRadius: 99,
                backgroundColor: 'rgba(255,255,255,0.22)',
              }}
            />
          </View>

          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pressable
              onPress={onClose}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: '#2c2c30',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.08)',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <SymbolView name="arrow.down" size={17} tintColor="#ffffff" />
            </Pressable>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700' }}>Attach</Text>
            <View style={{ width: 44 }} />
          </View>

          {/* 3 Tiles: Camera / Photos / Files */}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[
              { icon: 'camera', label: 'Camera', prefix: 'Build an app inspired by this photo: ' },
              { icon: 'photo', label: 'Photos', prefix: 'Match the style of my screenshot for ' },
              { icon: 'doc', label: 'Files', prefix: 'Build a tool that processes ' },
            ].map((item) => (
              <Pressable
                key={item.label}
                onPress={() => {
                  onPickPrompt(item.prefix);
                  onClose();
                }}
                style={{
                  flex: 1,
                  backgroundColor: '#141416',
                  borderRadius: 18,
                  paddingVertical: 18,
                  alignItems: 'center',
                  gap: 8,
                }}>
                <SymbolView name={item.icon as never} size={24} weight="semibold" tintColor="#f4f4f5" />
                <Text style={{ color: '#f4f4f5', fontSize: 14, fontWeight: '600' }}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Action Pill Rows */}
          <View style={{ gap: 10 }}>
            {ROWS.map((row) => (
              <Pressable
                key={row.label}
                onPress={() => {
                  onPickPrompt(row.prefix);
                  onClose();
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                  backgroundColor: '#252529',
                  borderRadius: 24,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.06)',
                  paddingHorizontal: 18,
                  paddingVertical: 16,
                }}>
                <SymbolView name={row.icon as never} size={19} weight="semibold" tintColor="#f4f4f5" />
                <Text style={{ flex: 1, color: '#f4f4f5', fontSize: 16, fontWeight: '600' }}>
                  {row.label}
                </Text>
                <SymbolView name="chevron.right" size={14} weight="bold" tintColor="#a1a1aa" />
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

