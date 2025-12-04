import React from 'react';
import { View, Text, Button, FlatList } from 'react-native';
import { useExpenses } from '../hooks/useStorage';
import ExpenseItem from '../components/ExpenseItem';

export default function HomeScreen({ navigation }) {
  const { expenses } = useExpenses();

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 16 }}>
        Budget Buddy Pro
      </Text>

      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ExpenseItem item={item} />}
        ListEmptyComponent={<Text>No expenses yet.</Text>}
      />

      <Button title="Add Expense" onPress={() => navigation.navigate('AddExpense')} />
        
      <Button title="Categories" onPress={() => navigation.navigate('Categories')} />
    </View>
  );
}

