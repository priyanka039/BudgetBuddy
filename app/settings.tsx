import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState } from 'react';
import { useExpenses } from '../src/hooks/useStorage';
import { exportToCSV } from '../src/services/reportService';

export default function Settings() {
  const router = useRouter();
  const { expenses, categories, refresh } = useExpenses();
  const [isExporting, setIsExporting] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'Are you sure? This will delete all expenses and categories. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setIsClearing(true);
            try {
              // Method 1: Clear specific keys (more reliable)
              const EXPENSES_KEY = '@bbp_expenses_v1';
              const CATEGORIES_KEY = '@bbp_categories_v1';
              
              await AsyncStorage.removeItem(EXPENSES_KEY);
              await AsyncStorage.removeItem(CATEGORIES_KEY);
              
              // Method 2: Also clear all other keys as backup
              await AsyncStorage.clear();
              
              // Small delay to ensure storage is cleared
              await new Promise(resolve => setTimeout(resolve, 200));
              
              // Navigate to home screen
              router.replace('/');
              
              // Show success and refresh data
              setTimeout(async () => {
                try {
                  await refresh();
                  Alert.alert('✅ Success', 'All data cleared successfully');
                } catch (refreshError) {
                  console.error('Refresh error:', refreshError);
                  Alert.alert('✅ Success', 'All data cleared. Please restart the app if data still appears.');
                }
                setIsClearing(false);
              }, 300);
            } catch (error) {
              console.error('Clear data error:', error);
              setIsClearing(false);
              Alert.alert('❌ Error', 'Failed to clear data: ' + (error as Error).message);
            }
          }
        }
      ]
    );
  };

  const handleExportAll = async () => {
    if (expenses.length === 0) {
      Alert.alert('No Data', 'There are no expenses to export.');
      return;
    }

    setIsExporting(true);
    try {
      // Export all expenses (no month filter)
      const result = await exportToCSV(expenses, categories);
      
      Alert.alert(
        '✅ Export Successful', 
        `Your expenses have been exported successfully!\n\n${result}\n\nYou can find the file in your Downloads or Files app.`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Export Error:', error);
      Alert.alert(
        '❌ Export Failed', 
        'Failed to export expenses: ' + (error as Error).message,
        [{ text: 'OK' }]
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Data Management</Text>
        
        <TouchableOpacity 
          style={[styles.option, isExporting && styles.optionDisabled]} 
          onPress={handleExportAll}
          disabled={isExporting}
        >
          <Text style={styles.optionIcon}>📤</Text>
          <View style={styles.optionContent}>
            <Text style={styles.optionTitle}>
              {isExporting ? 'Exporting...' : 'Export All Data'}
            </Text>
            <Text style={styles.optionDescription}>
              {isExporting 
                ? 'Please wait while we export your data'
                : `Download all expenses as CSV (${expenses.length} expenses)`
              }
            </Text>
          </View>
          {isExporting ? (
            <ActivityIndicator size="small" color="#2f86eb" />
          ) : (
            <Text style={styles.optionArrow}>→</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.option, isClearing && styles.optionDisabled]} 
          onPress={handleClearData}
          disabled={isClearing}
        >
          <Text style={styles.optionIcon}>🗑️</Text>
          <View style={styles.optionContent}>
            <Text style={[styles.optionTitle, styles.dangerText]}>
              {isClearing ? 'Clearing...' : 'Clear All Data'}
            </Text>
            <Text style={styles.optionDescription}>
              {isClearing
                ? 'Please wait while we clear your data'
                : 'Delete all expenses and categories'
              }
            </Text>
          </View>
          {isClearing ? (
            <ActivityIndicator size="small" color="#d76a5eff" />
          ) : (
            <Text style={styles.optionArrow}>→</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Statistics</Text>
        
        <View style={styles.statsCard}>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total Expenses</Text>
            <Text style={styles.statValue}>{expenses.length}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Categories</Text>
            <Text style={styles.statValue}>{categories.length}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total Spent</Text>
            <Text style={styles.statValue}>
              ₹{expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0).toFixed(2)}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        
        <View style={styles.infoCard}>
          <Text style={styles.appName}>Budget Buddy Pro</Text>
          <Text style={styles.version}>Version 1.0.0</Text>
          <Text style={styles.description}>
            Smart expense tracking with OCR receipt scanning
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Features</Text>
        
        <View style={styles.featureList}>
          <View style={styles.featureItem}>
            <Text style={styles.featureBullet}>✅</Text>
            <Text style={styles.featureText}>OCR Receipt Scanning</Text>
          </View>
          <View style={styles.featureItem}>
            <Text style={styles.featureBullet}>✅</Text>
            <Text style={styles.featureText}>Category Management</Text>
          </View>
          <View style={styles.featureItem}>
            <Text style={styles.featureBullet}>✅</Text>
            <Text style={styles.featureText}>Monthly Reports & Charts</Text>
          </View>
          <View style={styles.featureItem}>
            <Text style={styles.featureBullet}>✅</Text>
            <Text style={styles.featureText}>CSV Export</Text>
          </View>
          <View style={styles.featureItem}>
            <Text style={styles.featureBullet}>✅</Text>
            <Text style={styles.featureText}>Offline Storage</Text>
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Made by Priyanka</Text>
        <Text style={styles.footerSubtext}>Roll No: 240410700062</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7f7f8'
  },
  header: {
    marginTop: 40,
    paddingHorizontal: 16,
    marginBottom: 24
  },
  backText: {
    fontSize: 16,
    color: '#5197e7ff',
    fontWeight: '600',
    marginBottom: 10
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1a1a1a'
  },
  section: {
    marginBottom: 32,
    paddingHorizontal: 16
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#666',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2
  },
  optionDisabled: {
    opacity: 0.6
  },
  optionIcon: {
    fontSize: 32,
    marginRight: 16
  },
  optionContent: {
    flex: 1
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 2
  },
  optionDescription: {
    fontSize: 13,
    color: '#999'
  },
  optionArrow: {
    fontSize: 20,
    color: '#ccc'
  },
  dangerText: {
    color: '#e5877dff'
  },
  statsCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  statLabel: {
    fontSize: 15,
    color: '#666',
    fontWeight: '600'
  },
  statValue: {
    fontSize: 18,
    color: '#1a1a1a',
    fontWeight: '800'
  },
  infoCard: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3
  },
  appName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2f86eb',
    marginBottom: 4
  },
  version: {
    fontSize: 14,
    color: '#999',
    marginBottom: 12
  },
  description: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center'
  },
  featureList: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12
  },
  featureBullet: {
    fontSize: 16,
    marginRight: 12
  },
  featureText: {
    fontSize: 15,
    color: '#333'
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingBottom: 100
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4
  },
  footerSubtext: {
    fontSize: 12,
    color: '#999'
  }
});