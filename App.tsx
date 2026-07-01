import { StatusBar } from 'expo-status-bar';
import { Image, StyleSheet, Text, View } from 'react-native';

const LOGO = require('./src/logo.jpeg');

export default function App() {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.logoRing}>
          <Image source={LOGO} style={styles.logo} resizeMode="cover" />
        </View>
        <Text style={styles.title}>MaTrust</Text>
        <Text style={styles.subtitle}>Bitcoin Wallet · Lightning · Cashu</Text>
        <Text style={styles.caption}>
          L'application principale est routée via Expo Router dans src/app.
        </Text>
      </View>
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#21082F',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    gap: 14,
    paddingVertical: 28,
    paddingHorizontal: 20,
    borderRadius: 24,
    backgroundColor: '#2E0F4F',
    borderWidth: 1,
    borderColor: '#6D2FB0',
  },
  logoRing: {
    width: 104,
    height: 104,
    borderRadius: 28,
    padding: 6,
    backgroundColor: '#FAF1D7',
    borderWidth: 2,
    borderColor: '#C9A227',
    overflow: 'hidden',
  },
  logo: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  subtitle: {
    color: '#E8CF6B',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  caption: {
    color: '#F2EAFC',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    opacity: 0.9,
  },
});
