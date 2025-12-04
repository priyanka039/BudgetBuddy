import React, { useState } from 'react';
import { View, Text, TextInput, Button } from 'react-native';
import { useExpenses } from '../hooks/useStorage';
import uuid from 'react-native-uuid';

export default function AddExpenseScreen({ navigation }) {
  const { addExpense } = useExpenses();
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');

  const save = async () => {
    if (!amount) {
      alert('Enter amount');
      return;
    }

    const expense = {
      id: uuid.v4(),
      amount: parseFloat(amount),
      merchant,
      date: new Date().toISOString(),
    };

    await addExpense(expense);
    navigation.goBack();
  };

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontSize: 20, marginBottom: 10 }}>Add New Expense</Text>

      <Text>Amount</Text>
      <TextInput
        value={amount}
        onChangeText={setAmount}
        keyboardType="numeric"
        style={{ borderWidth: 1, marginBottom: 10, padding: 8 }}
      />

      <Text>Merchant</Text>
      <TextInput
        value={merchant}
        onChangeText={setMerchant}
        style={{ borderWidth: 1, marginBottom: 10, padding: 8 }}
      />

      <Button title="Save Expense" onPress={save} />
    </View>
  );
}
