import React, { useState } from 'react';
import { View, Text, TextInput, Button, FlatList } from 'react-native';

export default function CategoriesScreen() {
  const [categories, setCategories] = useState([
    { id: 'cat_food', name: 'Food' },
    { id: 'cat_travel', name: 'Travel' },
    { id: 'cat_shopping', name: 'Shopping' }
  ]);

  const [newCat, setNewCat] = useState('');

  const addCategory = () => {
    if (!newCat.trim()) return;

    const item = {
      id: 'cat_' + Date.now(),
      name: newCat
    };

    setCategories([item, ...categories]);
    setNewCat('');
  };

  return (
    <View style={{ padding:16 }}>
      <Text style={{ fontSize:22, fontWeight:'bold' }}>
        Categories
      </Text>

      <TextInput
        placeholder="New category"
        value={newCat}
        onChangeText={setNewCat}
        style={{ borderWidth:1, padding:8, marginVertical:10 }}
      />

      <Button title="Add Category" onPress={addCategory} />

      <FlatList
        data={categories}
        keyExtractor={(item) => item.id}
        renderItem={({item}) => (
          <View style={{ padding:12, borderBottomWidth:1 }}>
            <Text>{item.name}</Text>
          </View>
        )}
      />
    </View>
  );
}
