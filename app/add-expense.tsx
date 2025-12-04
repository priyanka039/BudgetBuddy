import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView, Image, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useExpenses } from '../src/hooks/useStorage';
import type { Expense } from '../src/models/schema';

// UUID generator 
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export default function AddExpense() {
  const router = useRouter();
  const { addNewExpense, categories } = useExpenses();
  const params = useLocalSearchParams();
  
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [date, setDate] = useState(new Date().toISOString());
  const [categoryId, setCategoryId] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<string[]>([]);
  const [receiptUri, setReceiptUri] = useState<string | null>(null);
  const [source, setSource] = useState<'manual' | 'ocr'>('manual');

  useEffect(() => {
    // Pre-fill from OCR scan 
    if (params.amount) setAmount(String(params.amount));
    if (params.merchant) setMerchant(String(params.merchant));
    if (params.date) setDate(String(params.date));
    if (params.categoryId) setCategoryId(String(params.categoryId));
    if (params.source) setSource(params.source as 'manual' | 'ocr');
    if (params.receiptUri) setReceiptUri(String(params.receiptUri));
    if (params.items) {
      try {
        const parsedItems = JSON.parse(String(params.items));
        setItems(parsedItems);
      } catch (e) {
        console.error('Failed to parse items:', e);
      }
    }
    
  }, []); 

  const [isSaving, setIsSaving] = useState(false);

  const save = async () => {
    // Prevent duplicate saves
    if (isSaving) return;
    
    if (!amount || isNaN(Number(amount))) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount');
      return;
    }

    setIsSaving(true);

    try {
      const newExpense: Expense = {
        id: generateUUID(),
        amount: Number(amount),
        merchant: merchant || undefined,
        date,
        categoryId: categoryId || undefined,
        notes: notes || undefined,
        source,
        receiptUri: receiptUri || undefined,
        items: items.length > 0 ? items : undefined,
        createdAt: new Date().toISOString()
      };

      await addNewExpense(newExpense);
      
      // Navigate to home immediately
      router.replace('/');
      
      // Show success alert after navigation
      setTimeout(() => {
        Alert.alert('Success', 'Expense saved successfully!');
      }, 300);
    } catch (error) {
      setIsSaving(false);
      Alert.alert('Error', 'Failed to save expense. Please try again.');
      console.error('Save expense error:', error);
    }
  };

  const formatDate = (isoDate: string) => {
    try {
      return new Date(isoDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <LinearGradient
          colors={source === 'ocr' ? ['#b9d1c3ff', '#2fd085ff'] : ['#f093fb', '#f5576c']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <View style={styles.backButtonCircle}>
              <Text style={styles.backIcon}>←</Text>
            </View>
          </TouchableOpacity>
          <Text style={styles.title}>
            {source === 'ocr' ? 'Review Expense' : 'Add Expense'}
          </Text>
          <Text style={styles.subtitle}>
            {source === 'ocr' ? 'Verify extracted details' : 'Enter expense details'}
          </Text>
        </LinearGradient>

        {/* Receipt Preview */}
        {receiptUri && (
          <View style={styles.receiptSection}>
            <View style={styles.receiptPreview}>
              <Image 
                source={{ uri: receiptUri }} 
                style={styles.receiptImage}
                resizeMode="contain"
              />
              <View style={styles.receiptBadge}>
                <Text style={styles.receiptBadgeText}>📷 Receipt</Text>
              </View>
            </View>
          </View>
        )}

        {/* Form */}
        <View style={styles.form}>
          {/* Amount Field */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              Amount <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.amountInputContainer}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="0.00"
                style={styles.amountInput}
                placeholderTextColor="#9ca3af"
              />
            </View>
          </View>

          {/* Merchant Field */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Merchant/Store</Text>
            <View style={styles.inputWrapper}>
              <Text style={styles.inputIcon}>🏪</Text>
              <TextInput
                value={merchant}
                onChangeText={setMerchant}
                placeholder="e.g., Walmart, Amazon"
                style={styles.input}
                placeholderTextColor="#9ca3af"
              />
            </View>
          </View>

          {/* Date Field */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Date</Text>
            <View style={styles.dateDisplay}>
              <Text style={styles.dateIcon}>📅</Text>
              <Text style={styles.dateText}>{formatDate(date)}</Text>
            </View>
          </View>

          {/* Category Field */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Category</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false} 
              style={styles.categoryScroll}
              contentContainerStyle={styles.categoryScrollContent}
            >
              <TouchableOpacity
                style={[
                  styles.categoryChip,
                  !categoryId && styles.categoryChipSelected
                ]}
                onPress={() => setCategoryId('')}
              >
                <Text style={[
                  styles.categoryChipText,
                  !categoryId && styles.categoryChipTextSelected
                ]}>
                  None
                </Text>
              </TouchableOpacity>
              {categories.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryChip,
                    categoryId === cat.id && styles.categoryChipSelected,
                    categoryId === cat.id && { backgroundColor: cat.color }
                  ]}
                  onPress={() => setCategoryId(cat.id)}
                >
                  <View style={[
                    styles.categoryDot,
                    { backgroundColor: cat.color }
                  ]} />
                  <Text style={[
                    styles.categoryChipText,
                    categoryId === cat.id && styles.categoryChipTextSelected
                  ]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity 
              onPress={() => router.push('/categories')} 
              style={styles.manageCategoriesButton}
            >
              <Text style={styles.manageCategoriesText}>+ Manage Categories</Text>
            </TouchableOpacity>
          </View>

          {/* Items Found (OCR only) */}
          {items.length > 0 && (
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>
                Items Found ({items.length})
              </Text>
              <View style={styles.itemsCard}>
                <View style={styles.itemsHeader}>
                  <Text style={styles.itemsHeaderIcon}>🛒</Text>
                  <Text style={styles.itemsHeaderText}>Extracted from receipt</Text>
                </View>
                <ScrollView style={styles.itemsList} nestedScrollEnabled>
                  {items.map((item, index) => (
                    <View key={index} style={styles.itemRow}>
                      <View style={styles.itemBullet} />
                      <Text style={styles.itemText}>{item}</Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            </View>
          )}

          {/* Notes Field */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Notes (Optional)</Text>
            <View style={styles.notesWrapper}>
              <Text style={styles.notesIcon}>📝</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Add any additional notes..."
                style={styles.notesInput}
                placeholderTextColor="#9ca3af"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </View>
        </View>

        {/* Save Button */}
        <View style={styles.footer}>
          <TouchableOpacity 
            style={[styles.saveButton, isSaving && styles.saveButtonDisabled]} 
            onPress={save}
            activeOpacity={0.8}
            disabled={isSaving}
          >
            <LinearGradient
              colors={isSaving ? ['#9ca3af', '#6b7280'] : ['#10b981', '#059669']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.saveButtonGradient}
            >
              {isSaving ? (
                <>
                  <Text style={styles.saveButtonIcon}>⏳</Text>
                  <Text style={styles.saveButtonText}>Saving...</Text>
                </>
              ) : (
                <>
                  <Text style={styles.saveButtonIcon}>💾</Text>
                  <Text style={styles.saveButtonText}>Save Expense</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7f8fc',
  },
  scrollView: {
    flex: 1,
  },
  headerGradient: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  backButton: {
    marginBottom: 16,
  },
  backButtonCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 20,
    color: '#fff',
    fontWeight: '700',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  receiptSection: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  receiptPreview: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  receiptImage: {
    width: '100%',
    height: 200,
  },
  receiptBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  receiptBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  form: {
    paddingHorizontal: 20,
  },
  fieldContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 10,
  },
  required: {
    color: '#ef4444',
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  currencySymbol: {
    fontSize: 24,
    fontWeight: '800',
    color: '#667eea',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: '800',
    color: '#1a1a2e',
    paddingVertical: 16,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  inputIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#1a1a2e',
    paddingVertical: 14,
    fontWeight: '500',
  },
  dateDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  dateIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  dateText: {
    fontSize: 16,
    color: '#1a1a2e',
    fontWeight: '600',
  },
  categoryScroll: {
    marginBottom: 10,
  },
  categoryScrollContent: {
    gap: 10,
    paddingVertical: 4,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    gap: 8,
  },
  categoryChipSelected: {
    borderColor: '#667eea',
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  categoryChipText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '600',
  },
  categoryChipTextSelected: {
    color: '#fff',
  },
  manageCategoriesButton: {
    paddingVertical: 8,
  },
  manageCategoriesText: {
    fontSize: 14,
    color: '#667eea',
    fontWeight: '700',
  },
  itemsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  itemsHeaderIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  itemsHeaderText: {
    fontSize: 13,
    color: '#6b7280',
    fontWeight: '600',
  },
  itemsList: {
    maxHeight: 150,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  itemBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#667eea',
    marginRight: 10,
  },
  itemText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
    fontWeight: '500',
  },
  notesWrapper: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  notesIcon: {
    fontSize: 20,
    marginRight: 10,
    marginTop: 2,
  },
  notesInput: {
    flex: 1,
    fontSize: 15,
    color: '#1a1a2e',
    minHeight: 80,
    fontWeight: '500',
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    paddingTop: 10,
  },
  saveButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  saveButtonDisabled: {
    shadowOpacity: 0.1,
    elevation: 2,
  },
  saveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  saveButtonIcon: {
    fontSize: 24,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});