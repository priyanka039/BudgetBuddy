import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator, Alert } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { extractReceiptData } from '../src/services/ocrService';

export default function Scan() {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const router = useRouter();

  async function handleCamera() {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Camera permission is required to scan receipts.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        quality: 0.8,
        allowsEditing: false,
      });

      if (result.canceled) return;

      const asset = result.assets[0];
      setPreview(asset.uri);
      await processImage(asset.uri);
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Failed to open camera');
    }
  }

  async function handleGallery() {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Gallery permission is required to select images.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: false,
      });

      if (result.canceled) return;

      const asset = result.assets[0];
      setPreview(asset.uri);
      await processImage(asset.uri);
    } catch (error) {
      console.error('Gallery error:', error);
      Alert.alert('Error', 'Failed to select image');
    }
  }

  async function processImage(imageUri: string) {
    setBusy(true);
    setProgress(0);
    setStatusMessage('Analyzing receipt...');

    try {
      const data = await extractReceiptData(imageUri, (prog) => {
        setProgress(prog);
        if (prog < 0.5) setStatusMessage('Reading image...');
        else if (prog < 0.8) setStatusMessage('Extracting data...');
        else setStatusMessage('Almost done...');
      });

      setStatusMessage('Success! ✓');

      // Navigate to add-expense with extracted data
      setTimeout(() => {
        router.push({
          pathname: '/add-expense',
          params: {
            amount: data.amount?.toString() || '',
            merchant: data.merchant || '',
            date: data.date || new Date().toISOString(),
            source: 'ocr',
            receiptUri: imageUri,
            items: JSON.stringify(data.items)
          }
        } as any);
      }, 500);

    } catch (error: any) {
      console.error('OCR processing error:', error);
      Alert.alert(
        'Scan Failed',
        'Could not extract data from receipt. Please try again or enter manually.',
        [
          { text: 'Try Again', onPress: () => setPreview(null) },
          { 
            text: 'Enter Manually', 
            onPress: () => router.push({
              pathname: '/add-expense',
              params: { receiptUri: imageUri }
            } as any)
          }
        ]
      );
    } finally {
      setBusy(false);
      setProgress(0);
    }
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          {/* <TouchableOpacity onPress={() => router.push('/')} style={styles.homeButton}>
            <Text style={styles.homeIcon}>🏠</Text>
          </TouchableOpacity> */}
        </View>
        <Text style={styles.title}>Scan Receipt</Text>
        <Text style={styles.subtitle}>Capture or upload your receipt</Text>
      </View>

      {/* Preview or Empty State */}
      <View style={styles.previewContainer}>
        {preview ? (
          <View style={styles.imageContainer}>
            <Image source={{ uri: preview }} style={styles.previewImage} />
            {busy && (
              <View style={styles.processingOverlay}>
                <View style={styles.processingCard}>
                  <ActivityIndicator size="large" color="#fff" />
                  <Text style={styles.processingText}>{statusMessage}</Text>
                  <View style={styles.progressBarContainer}>
                    <View style={[styles.progressBar, { width: `${progress * 100}%` }]} />
                  </View>
                </View>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Text style={styles.emptyIcon}>📸</Text>
            </View>
            <Text style={styles.emptyTitle}>No Receipt Yet</Text>
            <Text style={styles.emptyDescription}>
              Take a photo or select from gallery to get started
            </Text>
          </View>
        )}
      </View>

      {/* Action Buttons */}
      {!busy && (
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.cameraButton]} 
            onPress={handleCamera}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#8793c8ff', '#9871bfff']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradientButton}
            >
              <Text style={styles.cameraIcon}>📷</Text>
              <Text style={styles.actionButtonText}>Take Photo</Text>
              <Text style={styles.actionButtonSubtext}>Use camera</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.galleryButton]} 
            onPress={handleGallery}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#9a739eff', '#e38894ff']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradientButton}
            >
              <Text style={styles.galleryIcon}>🖼️</Text>
              <Text style={styles.actionButtonText}>From Gallery</Text>
              <Text style={styles.actionButtonSubtext}>Select image</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}

      {/* Tips Section */}
      {!preview && (
        <View style={styles.tipsSection}>
          <Text style={styles.tipsTitle}>Tips for Best Results</Text>
          <View style={styles.tipsList}>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>✓</Text>
              <Text style={styles.tipText}>Ensure good lighting</Text>
            </View>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>✓</Text>
              <Text style={styles.tipText}>Keep receipt flat and visible</Text>
            </View>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>✓</Text>
              <Text style={styles.tipText}>Avoid shadows and glare</Text>
            </View>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>✓</Text>
              <Text style={styles.tipText}>Capture entire receipt</Text>
            </View>
          </View>
        </View>
      )}

      {/* Retry Button */}
      {preview && !busy && (
        <TouchableOpacity 
          style={styles.retryButton} 
          onPress={() => setPreview(null)}
        >
          <Text style={styles.retryText}>Try Another Receipt</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7f8fc',
  },
  header: {
    marginTop: 50,
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  backButton: {
    paddingVertical: 4,
  },
  backText: {
    fontSize: 16,
    color: '#667eea',
    fontWeight: '600',
  },
  homeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  homeIcon: {
    fontSize: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1a1a2e',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
  previewContainer: {
    flex: 1,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 20,
    overflow: 'hidden',
  },
  imageContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  previewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    resizeMode: 'contain',
  },
  processingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  processingCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    minWidth: 200,
  },
  processingText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 12,
  },
  progressBarContainer: {
    width: 180,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#fff',
    borderRadius: 2,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f0f4ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyIcon: {
    fontSize: 60,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  cameraButton: {},
  galleryButton: {},
  gradientButton: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  galleryIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  actionButtonSubtext: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    fontWeight: '500',
  },
  tipsSection: {
    marginHorizontal: 20,
    marginBottom: 30,
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 16,
  },
  tipsList: {
    gap: 10,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tipBullet: {
    fontSize: 16,
    color: '#10b981',
    marginRight: 12,
    fontWeight: '700',
  },
  tipText: {
    fontSize: 14,
    color: '#6b7280',
    flex: 1,
  },
  retryButton: {
    marginHorizontal: 20,
    marginBottom: 30,
    backgroundColor: '#fff',
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#667eea',
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  retryText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#667eea',
  },
});



