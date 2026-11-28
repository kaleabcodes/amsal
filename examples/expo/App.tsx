/**
 * Amsal on a phone: one big avatar to try every state and mood on (touch anywhere and they
 * look at your finger), and a grid of the ready-made cast to check many avatars stay smooth.
 */
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { definePerson, PersonAvatar, TouchGazeArea, type AvatarMood, type AvatarState } from 'amsal-avatars/native';
import { asPortrait } from 'amsal-avatars';
import { people } from 'amsal-avatars/examples';
import kaiJson from './kai.json';

const kai = asPortrait(definePerson(kaiJson));
const portraits = people.map(asPortrait);

const STATES: AvatarState[] = ['idle', 'thinking', 'working', 'waiting', 'blocked', 'done', 'listening', 'reading', 'speaking', 'surprised', 'stretching', 'sleeping'];
const MOODS: AvatarMood[] = ['neutral', 'happy', 'sad', 'angry', 'worried', 'curious', 'shy', 'excited'];

function Chips<T extends string>({ values, value, onChange }: { values: T[]; value: T; onChange: (v: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      {values.map((v) => (
        <Pressable key={v} onPress={() => onChange(v)} style={[styles.chip, v === value && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: v === value }}>
          <Text style={[styles.chipText, v === value && styles.chipTextOn]}>{v}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export default function App() {
  const [state, setState] = useState<AvatarState>('idle');
  const [mood, setMood] = useState<AvatarMood>('neutral');
  const [person, setPerson] = useState(kai);
  const [followTouch, setFollowTouch] = useState(true);
  const [animateCast, setAnimateCast] = useState(false);
  const [showCast, setShowCast] = useState(true);

  return (
    <TouchGazeArea style={styles.screen}>
      <StatusBar style="light" />
      <FlatList
        data={showCast ? portraits : []}
        keyExtractor={(item) => item.id}
        numColumns={4}
        initialNumToRender={2}
        maxToRenderPerBatch={3}
        windowSize={3}
        contentContainerStyle={styles.content}
        columnWrapperStyle={styles.gridRow}
        ListHeaderComponent={
          <View style={styles.controls}>
            <View style={styles.hero}>
              <PersonAvatar definition={person} state={state} mood={mood} followTouch={followTouch} size={220} />
              <Text style={styles.name}>{person.name}</Text>
            </View>

            <Text style={styles.label}>State</Text>
            <Chips values={STATES} value={state} onChange={setState} />
            <Text style={styles.label}>Mood</Text>
            <Chips values={MOODS} value={mood} onChange={setMood} />

            <View style={styles.row}>
              <Text style={styles.rowText}>Look at my finger</Text>
              <Switch value={followTouch} onValueChange={setFollowTouch} />
            </View>
            <View style={styles.row}>
              <Text style={styles.rowText}>Show the cast ({people.length} avatars)</Text>
              <Switch value={showCast} onValueChange={setShowCast} />
            </View>

            {showCast && <View style={styles.row}>
              <Text style={styles.rowText}>Animate thumbnails</Text>
              <Switch value={animateCast} onValueChange={setAnimateCast} />
            </View>}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => setPerson(item)} accessibilityRole="button" accessibilityLabel={`Show ${item.name}`}>
            <PersonAvatar definition={item} state={state} mood={mood} size={64} fps={20} still={!animateCast} label="" />
          </Pressable>
        )}
      />
    </TouchGazeArea>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#111' },
  content: { paddingTop: 64, paddingBottom: 48 },
  hero: { alignItems: 'center', gap: 8 },
  name: { color: '#eee', fontSize: 20, fontWeight: '600' },
  label: { color: '#888', fontSize: 13, marginTop: 20, marginBottom: 8, marginHorizontal: 20, textTransform: 'uppercase', letterSpacing: 0.5 },
  chips: { gap: 6, paddingHorizontal: 20 },
  chip: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, backgroundColor: '#1f1f1f' },
  chipOn: { backgroundColor: '#eee' },
  chipText: { color: '#bbb', fontSize: 14 },
  chipTextOn: { color: '#111' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 20, marginTop: 16 },
  rowText: { color: '#ddd', fontSize: 15 },
  controls: { paddingBottom: 24 },
  gridRow: { justifyContent: 'space-evenly', marginBottom: 8 },
});
