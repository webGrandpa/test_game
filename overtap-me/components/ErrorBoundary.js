import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { captureError } from '../services/Monitoring';
import { t } from '../utils/i18n';

// 🛡️ რენდერის შეცდომაზე თეთრი/მკვდარი ეკრანის ნაცვლად აღდგენის ღილაკი გამოჩნდეს
export default class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    captureError(error, 'ErrorBoundary');
    console.error('Component stack:', errorInfo?.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.emoji}>😵</Text>
          <Text style={styles.title}>{t('errorBoundary.title')}</Text>
          <Text style={styles.message}>{t('errorBoundary.message')}</Text>
          <TouchableOpacity style={styles.button} onPress={this.handleRetry} accessibilityRole="button">
            <Text style={styles.buttonText}>{t('errorBoundary.retry')}</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#4FACFE', padding: 30 },
  emoji: { fontSize: 60, marginBottom: 10 },
  title: { fontSize: 36, fontWeight: '900', color: 'white', marginBottom: 8 },
  message: { fontSize: 16, color: 'rgba(255,255,255,0.9)', marginBottom: 25, textAlign: 'center' },
  button: { backgroundColor: '#FFD700', paddingVertical: 14, paddingHorizontal: 40, borderRadius: 25 },
  buttonText: { fontSize: 18, fontWeight: '900', color: 'white', letterSpacing: 1 },
});
