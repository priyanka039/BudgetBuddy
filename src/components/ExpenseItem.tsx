import React from 'react';
import { View, Text } from 'react-native';

interface ExpenseItemProps {
  item: {
    amount: number;
    date: string | number | Date;
    merchant?: string;
  };
}

export default function ExpenseItem({ item }: ExpenseItemProps) {
  return (
    <View
      style={{
        padding: 12,
        borderBottomWidth: 1,
        borderColor: '#ccc',
        flexDirection: 'row',
        justifyContent: 'space-between',
      }}
    >
      <View>
        <Text style={{ fontSize: 16, fontWeight: 'bold' }}>
          ₹{item.amount}
        </Text>
        <Text>{new Date(item.date).toLocaleDateString()}</Text>
      </View>

      <Text>{item.merchant || 'Unknown'}</Text>
    </View>
  );
}
