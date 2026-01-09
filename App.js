import React, { useState } from 'react';
import { Platform } from 'react-native';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';

// ✅ USE YOUR PC IP, NOT localhost
const BACKEND_URL = 'http://192.168.1.9:8000';


export default function App() {
  const [imageUri, setImageUri] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const pickImage = async (fromCamera = false) => {
    setError(null);
    setResult(null);

    const permission = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission required');
      return;
    }

    const res = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });

    if (!res.canceled) {
      const uri = res.assets[0].uri;
      setImageUri(uri);
      sendToBackend(uri);
    }
  };

  const sendToBackend = async (uri) => {
    try {
      console.log('USING BACKEND URL =>', BACKEND_URL);

      setLoading(true);

      const formData = new FormData();
      formData.append('file', {
        uri,
        name: 'letter.jpg',
        type: 'image/jpeg',
      });

      const response = await axios.post(
  `${BACKEND_URL}/api/classify-image`,
  formData,
  {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000, // 60 seconds
  }
);


      setResult(response.data);
    } catch (err) {
      console.log(err);
      setError('Failed to analyze letter. Check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setImageUri(null);
    setResult(null);
    setError(null);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Mail Scam Detector</Text>
        <Text style={styles.subtitle}>
          Scan a physical postal letter to check if it is a scam
        </Text>

        {!imageUri && (
          <View style={styles.buttonGroup}>
            <TouchableOpacity style={styles.button} onPress={() => pickImage(false)}>
              <Text style={styles.buttonText}>Upload Letter Image</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.cameraButton]}
              onPress={() => pickImage(true)}
            >
              <Text style={styles.buttonText}>Scan Using Camera</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={styles.loadingText}>Analyzing letter...</Text>
          </View>
        )}

        {imageUri && !loading && (
          <>
            <Image source={{ uri: imageUri }} style={styles.image} />

            {result && (
              <View
                style={[
                  styles.resultBox,
                  result.label === 'ham' ? styles.safe : styles.danger,
                ]}
              >
                <Text style={styles.resultTitle}>
                  {result.label === 'ham'
                    ? 'Legitimate Letter'
                    : 'Scam / Suspicious Letter'}
                </Text>
                <Text style={styles.resultText}>
                  Confidence: {(result.confidence * 100).toFixed(1)}%
                </Text>
                <Text style={styles.resultText}>{result.reason}</Text>
              </View>
            )}

            {error && <Text style={styles.errorText}>{error}</Text>}

            <TouchableOpacity style={styles.resetButton} onPress={reset}>
              <Text style={styles.resetText}>Scan Another Letter</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 24 },
  title: { fontSize: 26, fontWeight: '700', textAlign: 'center' },
  subtitle: {
    fontSize: 15,
    color: '#555',
    textAlign: 'center',
    marginVertical: 12,
  },
  buttonGroup: { marginTop: 40, gap: 16 },
  button: {
    backgroundColor: '#2563eb',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  cameraButton: { backgroundColor: '#16a34a' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  center: { alignItems: 'center', marginTop: 40 },
  loadingText: { marginTop: 12 },
  image: {
    width: '100%',
    height: 240,
    borderRadius: 8,
    marginTop: 20,
  },
  resultBox: {
    padding: 16,
    borderRadius: 8,
    marginTop: 20,
  },
  safe: { backgroundColor: '#dcfce7' },
  danger: { backgroundColor: '#fee2e2' },
  resultTitle: { fontSize: 18, fontWeight: '700' },
  resultText: { marginTop: 8 },
  errorText: { color: '#b91c1c', marginTop: 16 },
  resetButton: {
    marginTop: 20,
    backgroundColor: '#6b7280',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  resetText: { color: '#fff', fontSize: 16 },
});
