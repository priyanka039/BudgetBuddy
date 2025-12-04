//floating action button 
import React from 'react';
import { TouchableOpacity, Text } from 'react-native';

export default function FAB({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        position: 'absolute',
        right: 20,
        bottom: 20,
        backgroundColor: '#2f86eb',
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 6
      }}>
      <Text style={{ color: '#fff', fontSize: 28 }}>+</Text>
    </TouchableOpacity>
  );
}
