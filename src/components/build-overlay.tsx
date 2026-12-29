import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

interface LiveBuildCardProps {
  projectName: string;
  appType: string;
  startedAt: number;
  activeFilePath: string | null;
  bytesWritten: number;
  content: string;
}

const PIPELINE = ['index.html', 'styles.css', 'app.js'];

export function LiveBuildCard({
  projectName,
  appType,
  startedAt,
  activeFilePath,
  bytesWritten,
  content,
}: LiveBuildCardProps) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed((Date.now() - startedAt) / 1000);
    }, 100);
    return () => clearInterval(id);
  }, [startedAt]);

  const completed = PIPELINE.filter((file) =>
    new RegExp(`<file\\s+path=["']${file}["'][^>]*>[\\s\\S]*?<\\/file>`, 'i').test(content)
  );
  const isWebsite = appType.toLowerCase().includes('landing');
  const kb = (bytesWritten / 1024).toFixed(1);

  const stageLabel = activeFilePath
    ? `Writing ${activeFilePath}…`
    : elapsed < 4
      ? 'Planning responsive layout…'
      : elapsed < 12
        ? isWebsite
          ? 'Building hero, sections & navbar…'
          : 'Building app shell, grid & mobile nav…'
        : 'Generating full interactive code…';

  const progressPct = Math.min(92, Math.max(12, Math.round(elapsed * 4.5)));

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#09090b',
        padding: 20,
        justifyContent: 'center',
        gap: 16,
      }}>
      <View
        style={{
          backgroundColor: '#111115',
          borderRadius: 22,
          borderWidth: 1,
          borderColor: 'rgba(118,185,0,0.35)',
          overflow: 'hidden',
          borderCurve: 'continuous',
        }}>
        {/* Top Progress Strip */}
        <View style={{ height: 3, backgroundColor: 'rgba(255,255,255,0.08)' }}>
          <View
            style={{
              height: '100%',
              width: `${progressPct}%`,
              backgroundColor: '#8ce000',
            }}
          />
        </View>

        <View style={{ padding: 20, gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: 'rgba(118,185,0,0.14)',
                borderWidth: 1,
                borderColor: 'rgba(118,185,0,0.35)',
                alignItems: 'center',
                justifyContent: 'center',
                borderCurve: 'continuous',
              }}>
              <ActivityIndicator color="#a3e635" />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={{ color: '#ffffff', fontSize: 16, fontWeight: '700' }}
                numberOfLines={1}>
                Forging {projectName}
              </Text>
              <Text style={{ color: '#a1a1aa', fontSize: 12 }}>
                {isWebsite ? 'Responsive Website' : 'Responsive App Shell'} · {stageLabel}
              </Text>
            </View>
          </View>

          {/* Metrics */}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View
              style={{
                flex: 1,
                backgroundColor: '#09090b',
                borderRadius: 12,
                paddingVertical: 10,
                paddingHorizontal: 12,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.08)',
              }}>
              <Text style={{ color: '#71717a', fontSize: 10, fontWeight: '600' }}>ELAPSED</Text>
              <Text style={{ color: '#f4f4f5', fontSize: 15, fontWeight: '700', marginTop: 2 }}>
                {elapsed.toFixed(1)}s
              </Text>
            </View>
            <View
              style={{
                flex: 1,
                backgroundColor: '#09090b',
                borderRadius: 12,
                paddingVertical: 10,
                paddingHorizontal: 12,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.08)',
              }}>
              <Text style={{ color: '#71717a', fontSize: 10, fontWeight: '600' }}>STREAMED</Text>
              <Text style={{ color: '#a3e635', fontSize: 15, fontWeight: '700', marginTop: 2 }}>
                {kb} KB
              </Text>
            </View>
          </View>

          {/* File Pipeline */}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {PIPELINE.map((file) => {
              const isDone = completed.includes(file);
              const isActive = activeFilePath === file;
              return (
                <View
                  key={file}
                  style={{
                    flex: 1,
                    borderRadius: 10,
                    paddingVertical: 9,
                    paddingHorizontal: 8,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: isDone
                      ? 'rgba(16,185,129,0.4)'
                      : isActive
                        ? 'rgba(118,185,0,0.55)'
                        : 'rgba(255,255,255,0.08)',
                    backgroundColor: isDone
                      ? 'rgba(16,185,129,0.12)'
                      : isActive
                        ? 'rgba(118,185,0,0.14)'
                        : 'rgba(255,255,255,0.03)',
                  }}>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '600',
                      color: isDone ? '#6ee7b7' : isActive ? '#d9f99d' : '#71717a',
                    }}>
                    {isDone ? '✓ ' : isActive ? '● ' : ''}
                    {file}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Mini Layout Wireframe Preview */}
          <View
            style={{
              backgroundColor: '#09090b',
              borderRadius: 14,
              padding: 14,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.06)',
              gap: 10,
            }}>
            <Text style={{ color: '#71717a', fontSize: 10, fontWeight: '600' }}>
              {isWebsite ? 'WEBSITE LAYOUT SKELETON' : 'RESPONSIVE APP SKELETON'}
            </Text>
            {isWebsite ? (
              <View style={{ gap: 8 }}>
                <View style={{ height: 14, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.08)' }} />
                <View style={{ height: 42, borderRadius: 8, backgroundColor: 'rgba(118,185,0,0.12)' }} />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1, height: 34, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.06)' }} />
                  <View style={{ flex: 1, height: 34, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.06)' }} />
                </View>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1, height: 44, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.06)' }} />
                  <View style={{ flex: 1, height: 44, borderRadius: 8, backgroundColor: 'rgba(118,185,0,0.12)' }} />
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1, height: 34, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.05)' }} />
                  <View style={{ flex: 1, height: 34, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.05)' }} />
                </View>
                <View style={{ height: 16, borderRadius: 8, backgroundColor: 'rgba(118,185,0,0.18)' }} />
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

