import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { checkSupabase } from './lib/supabase';

export default function App() {
  const [status, setStatus] = useState('checking...');

  useEffect(() => {
    checkSupabase().then((ok) => setStatus(ok ? 'connected' : 'not connected'));
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Hello World</Text>
      <Text style={styles.status}>Supabase: {status}</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  title: { fontSize: 32, fontWeight: '600' },
  status: { marginTop: 12, color: '#666' },
});
