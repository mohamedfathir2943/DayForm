import { useState } from 'react';
import { Alert, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SQLite from 'expo-sqlite';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

const db = SQLite.openDatabaseSync('dayform.db');
db.execSync('CREATE TABLE IF NOT EXISTS log(id INTEGER PRIMARY KEY, kind TEXT NOT NULL, day TEXT NOT NULL, data TEXT NOT NULL)');

type Row = { id: number; kind: string; day: string; d: any };
const dayKey = (back = 0) => {
  const t = new Date(); t.setDate(t.getDate() - back);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
};
const load = (): Row[] => db.getAllSync<any>('SELECT * FROM log ORDER BY day DESC, id DESC')
  .map(r => ({ ...r, d: JSON.parse(r.data) }));
const add = (kind: string, d: object, day = dayKey()) =>
  db.runSync('INSERT INTO log(kind,day,data) VALUES(?,?,?)', kind, day, JSON.stringify(d));

if (!load().some(r => r.kind === 'target')) {
  add('target', { water: 2500, steps: 8000, sleep: 7.5 });
  ['Drink water', 'Reach step target', 'Complete a workout', 'Rehab routine', 'Morning mobility', 'Sleep on time', 'Less screen time']
    .forEach(name => add('habit', { name }));
  ['Abdominal bracing', 'Bent-knee fallouts', 'Bird dog', 'Glute bridge', 'Clamshell', 'Side-lying leg raise', 'Cat-cow']
    .forEach(name => add('rehab', { name, dose: '', approved: false }));
}

const C = { bg: '#141715', card: '#1d221f', line: '#2e3631', text: '#e8ede9', dim: '#94a098', sage: '#8fae93', warn: '#e0b070' };
const HUE = { water: '#6fb7d6', steps: '#d9b56c', sleep: '#a99ad8' };
const ICONS: any = { Water: 'water', Steps: 'footsteps', 'Last night’s sleep': 'moon', 'Today’s habits': 'checkmark-done', 'Log a set': 'barbell', History: 'time', 'Safety first': 'warning', Exercises: 'body', 'Pain diary': 'pulse', Targets: 'flag', Backup: 'cloud-download' };

function Ring({ v, max, size, color, icon, label }: any) {
  const w = size / 11, r = (size - w) / 2, len = 2 * Math.PI * r, p = max ? Math.min(1, v / max) : 0;
  return <View style={{ alignItems: 'center' }}>
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.line} strokeWidth={w} fill="none" />
        {p > 0 && <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeDasharray={`${len} ${len}`} strokeDashoffset={len * (1 - p)} />}
      </Svg>
      {icon ? <Ionicons name={icon} size={size / 3} color={color} /> : <Text style={{ color: C.text, fontSize: size / 4, fontWeight: '700' }}>{Math.round(p * 100)}%</Text>}
    </View>
    <Text style={{ color: C.dim, marginTop: 6 }}>{label}</Text>
  </View>;
}
const Week = ({ values, max, color }: any) =>
  <View style={{ flexDirection: 'row', height: 80, alignItems: 'flex-end', marginTop: 10 }}>
    {values.map((v: number, i: number) => <View key={i} style={{ flex: 1, alignItems: 'center' }}>
      <View style={{ width: 16, height: 4 + 56 * Math.min(1, v / max), borderRadius: 8, backgroundColor: v ? color : C.line }} />
      <Text style={{ color: C.dim, fontSize: 11, marginTop: 3 }}>{'SMTWTFS'[new Date(Date.now() - (6 - i) * 864e5).getDay()]}</Text>
    </View>)}
  </View>;
const T = ({ children, dim, big, warn }: any) =>
  <Text style={{ color: warn ? C.warn : dim ? C.dim : C.text, fontSize: big ? 22 : 15, marginVertical: 3 }}>{children}</Text>;
const Card = ({ title, children }: any) =>
  <View style={{ backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 }}>
    {title ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {ICONS[title] && <Ionicons name={ICONS[title]} size={20} color={C.sage} />}<T big>{title}</T></View> : null}{children}
  </View>;
const Btn = ({ label, onPress }: any) =>
  <Pressable onPress={onPress} style={{ borderColor: C.sage, borderWidth: 1, borderRadius: 10, padding: 10, marginTop: 6, marginRight: 8 }}>
    <Text style={{ color: C.sage }}>{label}</Text>
  </Pressable>;
const Wrap = ({ children }: any) => <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{children}</View>;
const Bar = ({ v, max }: any) =>
  <View style={{ height: 8, backgroundColor: C.line, borderRadius: 4, marginVertical: 4 }}>
    <View style={{ height: 8, width: `${Math.min(100, max ? v / max * 100 : 0)}%`, backgroundColor: C.sage, borderRadius: 4 }} />
  </View>;

function Form({ fields, button, onSave }: { fields: string[]; button: string; onSave: (v: string[]) => boolean }) {
  const [v, setV] = useState<string[]>(fields.map(() => ''));
  return <View>
    {fields.map((f, i) => <TextInput key={f} placeholder={f} placeholderTextColor={C.dim} value={v[i]}
      onChangeText={x => setV(v.map((o, j) => j === i ? x : o))}
      style={{ color: C.text, borderBottomWidth: 1, borderColor: C.line, paddingVertical: 8 }} />)}
    <Wrap><Btn label={button} onPress={() => {
      if (onSave(v.map(s => s.trim()))) setV(fields.map(() => ''));
      else Alert.alert('Check your entry', 'A field is empty or out of range.');
    }} /></Wrap>
  </View>;
}

const num = (s: string, min: number, max: number) => s !== '' && +s >= min && +s <= max;
const mins = (s: string) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(s) ? +s.split(':')[0] * 60 + +s.split(':')[1] : NaN;

export default function App() {
  const [tab, setTab] = useState('Home');
  const [rows, setRows] = useState(load);
  const refresh = () => setRows(load());
  const save = (kind: string, d: object) => { add(kind, d); refresh(); return true; };
  const update = (r: Row, d: object) => { db.runSync('UPDATE log SET data=? WHERE id=?', JSON.stringify({ ...r.d, ...d }), r.id); refresh(); };
  const remove = (r: Row) => Alert.alert('Delete this entry?', '', [{ text: 'Cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => { db.runSync('DELETE FROM log WHERE id=?', r.id); refresh(); } }]);

  const of = (k: string) => rows.filter(r => r.kind === k);
  const today = dayKey();
  const target = of('target')[0];
  const sum = (k: string, day: string) => of(k).filter(r => r.day === day).reduce((a, r) => a + r.d.n, 0);
  const habits = of('habit').slice().reverse();
  const done = (h: Row) => of('done').find(r => r.day === today && r.d.h === h.id);
  const count = habits.filter(done).length;
  const water = sum('water', today);
  const steps = of('steps').find(r => r.day === today)?.d.n;
  const sleep = of('sleep').find(r => r.day === today)?.d;

  const period = (from: number) => {
    const days = Array.from({ length: 7 }, (_, i) => dayKey(from + i));
    const avg = (k: string, f: (d: any) => number) => {
      const x = of(k).filter(r => days.includes(r.day));
      return x.length ? (x.reduce((a, r) => a + f(r.d), 0) / x.length).toFixed(1) : 'no data';
    };
    const active = (k: string) => new Set(of(k).filter(r => days.includes(r.day)).map(r => r.day)).size;
    return [
      ['Average sleep (hours)', avg('sleep', d => d.hours)],
      ['Average steps', avg('steps', d => d.n)],
      ['Workout days', active('set')],
      ['Rehab days', active('rehabdone')],
      ['Days with water logged', active('water')],
      ['Habits completed', of('done').filter(r => days.includes(r.day)).length],
      ['Average pain (0–10)', avg('pain', d => d.after)],
    ];
  };

  const restore = ([text]: string[]) => {
    try {
      const list = JSON.parse(text);
      if (!Array.isArray(list) || !list.every(r => Number.isInteger(r.id) && r.kind && r.day && r.d) || !list.some(r => r.kind === 'target')) return false;
      Alert.alert('Replace all data?', 'Current entries will be overwritten.', [{ text: 'Cancel' }, { text: 'Replace', onPress: () => {
        db.withTransactionSync(() => { db.runSync('DELETE FROM log'); list.forEach(r => db.runSync('INSERT INTO log(id,kind,day,data) VALUES(?,?,?,?)', r.id, r.kind, r.day, JSON.stringify(r.d))); });
        refresh();
      } }]);
      return true;
    } catch { return false; }
  };

  return <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <StatusBar style="light" />
    <ScrollView key={tab} contentContainerStyle={{ padding: 14 }} keyboardShouldPersistTaps="handled">
      {tab === 'Home' && <>
        <View style={{ backgroundColor: '#25342a', borderRadius: 24, padding: 20, marginBottom: 12, alignItems: 'center' }}>
          <T dim>{new Date().toDateString()}</T>
          <Ring v={count} max={habits.length} size={170} color={C.sage} label={`${count} of ${habits.length} habits`} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignSelf: 'stretch', marginTop: 16 }}>
            <Ring v={water} max={target.d.water} size={72} color={HUE.water} icon="water" label={`${water} ml`} />
            <Ring v={steps ?? 0} max={target.d.steps} size={72} color={HUE.steps} icon="footsteps" label={steps === undefined ? 'No steps' : `${steps}`} />
            <Ring v={sleep?.hours ?? 0} max={target.d.sleep} size={72} color={HUE.sleep} icon="moon" label={sleep ? `${sleep.hours} h` : 'No sleep'} />
          </View>
        </View>
        <Card title="Water">
          <T>{water} of {target.d.water} ml</T>
          <Week color={HUE.water} max={target.d.water} values={[6,5,4,3,2,1,0].map(i => sum('water', dayKey(i)))} />
          <Wrap>{[150, 250, 500].map(n => <Btn key={n} label={`+${n} ml`} onPress={() => save('water', { n })} />)}
            {water > 0 && <Btn label="Undo last" onPress={() => remove(of('water').find(r => r.day === today)!)} />}</Wrap>
          <Form fields={['Custom ml']} button="Add water" onSave={([n]) => num(n, 1, 3000) && save('water', { n: +n })} />
        </Card>
        <Card title="Steps">
          <T>{steps ?? 'Not entered'} (target {target.d.steps})</T>
          <Week color={HUE.steps} max={target.d.steps} values={[6,5,4,3,2,1,0].map(i => sum('steps', dayKey(i)))} />
          <Form fields={["Today's total steps"]} button="Save steps" onSave={([n]) => {
            if (!num(n, 0, 100000)) return false;
            db.runSync('DELETE FROM log WHERE kind=? AND day=?', 'steps', today);
            return save('steps', { n: +n });
          }} />
        </Card>
        <Card title="Last night’s sleep">
          <T>{sleep ? `${sleep.hours} h, quality ${sleep.q}/5` : 'Not logged'} (target {target.d.sleep} h)</T>
          <Form fields={['Bedtime (23:00)', 'Wake time (06:30)', 'Quality 1–5', 'Notes (optional)']} button="Save sleep" onSave={([b, w, q, note]) => {
            const m = (mins(w) - mins(b) + 1440) % 1440;
            if (!(m > 0) || !num(q, 1, 5)) return false;
            db.runSync('DELETE FROM log WHERE kind=? AND day=?', 'sleep', today);
            return save('sleep', { b, w, q: +q, note, hours: +(m / 60).toFixed(2) });
          }} />
        </Card>
      </>}
      {tab === 'Habits' && <Card title="Today’s habits">
        {habits.map(h => <Pressable key={h.id} onLongPress={() => remove(h)}
          onPress={() => { const x = done(h); if (x) { db.runSync('DELETE FROM log WHERE id=?', x.id); refresh(); } else save('done', { h: h.id }); }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, marginTop: 8, borderRadius: 14, backgroundColor: done(h) ? '#2b3f31' : C.bg }}>
            <Ionicons name={done(h) ? 'checkmark-circle' : 'ellipse-outline'} size={30} color={done(h) ? C.sage : C.dim} />
            <View><T>{h.d.name}</T><T dim>{of('done').filter(r => r.d.h === h.id && r.day >= dayKey(6)).length} of last 7 days</T></View>
          </View>
        </Pressable>)}
        <Form fields={['New habit']} button="Add habit" onSave={([name]) => !!name && save('habit', { name })} />
        <T dim>Long-press a habit to delete it.</T>
      </Card>}
      {tab === 'Workouts' && <>
        <Card title="Log a set">
          <Form fields={['Exercise', 'Muscle group', 'Reps', 'Weight kg (0 = bodyweight)']} button="Save set" onSave={([name, muscle, reps, kg]) =>
            !!name && !!muscle && num(reps, 1, 500) && num(kg, 0, 1000) && save('set', { name, muscle, reps: +reps, kg: +kg })} />
        </Card>
        <Card title="History">
          {of('set').slice(0, 40).map(r => <Pressable key={r.id} onLongPress={() => remove(r)}>
            <T>{r.d.name}: {r.d.reps} × {r.d.kg} kg</T>
            <T dim>{r.day}, {r.d.muscle}. Best weight {Math.max(...of('set').filter(s => s.d.name === r.d.name).map(s => s.d.kg))} kg</T>
          </Pressable>)}
        </Card>
      </>}
      {tab === 'Rehab' && <>
        <Card title="Safety first">
          <T warn>Stop an exercise if pain worsens or spreads into the buttock or leg. See a clinician for new or worsening numbness, tingling or weakness.</T>
          <T warn>Seek emergency care now for new bladder or bowel problems, numbness in the groin or saddle area, or increasing leg weakness.</T>
        </Card>
        <Card title="Exercises">
          {of('rehab').slice().reverse().map(r => <View key={r.id}>
            <T>{r.d.name} {r.d.dose}</T>
            <Wrap>
              <Btn label={r.d.approved ? 'Remove approval' : 'My clinician approved this'} onPress={() => update(r, { approved: !r.d.approved })} />
              {r.d.approved && <Btn label="Done today" onPress={() => save('rehabdone', { h: r.id })} />}
              {r.d.approved && <Btn label="Uncomfortable: exclude" onPress={() => update(r, { approved: false })} />}
            </Wrap>
            <T dim>Done today: {of('rehabdone').filter(x => x.day === today && x.d.h === r.id).length}</T>
          </View>)}
          <Form fields={['Exercise name', 'Clinician’s reps or duration']} button="Add exercise" onSave={([name, dose]) => !!name && save('rehab', { name, dose, approved: false })} />
        </Card>
        <Card title="Pain diary">
          <Form fields={['Pain before 0–10', 'Pain after 0–10', 'Location', 'Feels like', 'Spreads to buttock or leg? yes/no', 'Activity and notes']} button="Save pain entry"
            onSave={([before, after, where, type, spread, note]) => {
              if (!num(before, 0, 10) || !num(after, 0, 10) || !/^(yes|no)$/i.test(spread)) return false;
              if (/yes/i.test(spread) || +after > +before) Alert.alert('Stop if this is worsening', 'Pain that increases or spreads should be checked by your clinician.');
              return save('pain', { before: +before, after: +after, where, type, spread, note });
            }} />
          {of('pain').slice(0, 14).map(r => <Pressable key={r.id} onLongPress={() => remove(r)}>
            <T dim>{r.day}: {r.d.before} → {r.d.after}, {r.d.where}, spreading: {r.d.spread}</T><Bar v={r.d.after} max={10} />
          </Pressable>)}
        </Card>
      </>}
      {tab === 'Stats' && <>
        <Card title="Last 7 days vs the 7 before">
          {period(0).map(([label, v], i) => <T key={label}>{label}: {v} (was {period(7)[i][1]})</T>)}
        </Card>
        <Card title="Sets per muscle, 7 days">
          {[...new Set(of('set').map(r => r.d.muscle.toLowerCase()))].map(m =>
            <T key={m}>{m}: {of('set').filter(r => r.d.muscle.toLowerCase() === m && r.day >= dayKey(6)).length}</T>)}
        </Card>
        <Card title="Targets">
          <Form fields={['Water ml', 'Steps', 'Sleep hours']} button="Save targets" onSave={([w, s, h]) => {
            if (!num(w, 250, 10000) || !num(s, 100, 100000) || !num(h, 3, 14)) return false;
            update(target, { water: +w, steps: +s, sleep: +h }); return true;
          }} />
        </Card>
        <Card title="Backup">
          <Wrap><Btn label="Share backup" onPress={() => Share.share({ message: JSON.stringify(rows.map(({ id, kind, day, d }) => ({ id, kind, day, d }))) })} /></Wrap>
          <Form fields={['Paste backup text here']} button="Restore" onSave={restore} />
        </Card>
      </>}
    </ScrollView>
    <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: C.line }}>
      {['Home', 'Habits', 'Workouts', 'Rehab', 'Stats'].map(t => <Pressable key={t} onPress={() => setTab(t)} style={{ flex: 1, paddingVertical: 14, alignItems: 'center' }}>
        <Ionicons name={({ Home: 'home', Habits: 'checkbox', Workouts: 'barbell', Rehab: 'body', Stats: 'stats-chart' } as any)[t]} size={22} color={t === tab ? C.sage : C.dim} />
        <Text style={{ color: t === tab ? C.sage : C.dim, fontSize: 12 }}>{t}</Text>
      </Pressable>)}
    </View>
  </SafeAreaView></SafeAreaProvider>;
}
