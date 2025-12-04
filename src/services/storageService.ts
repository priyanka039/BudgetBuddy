
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Expense, Category } from '../models/schema';

const EXPENSES_KEY = '@bbp_expenses_v1';
const CATEGORIES_KEY = '@bbp_categories_v1';

export async function getExpenses(): Promise<Expense[]> {
  const json = await AsyncStorage.getItem(EXPENSES_KEY);
  return json ? JSON.parse(json) : [];
}

export async function saveExpenses(list: Expense[]): Promise<void> {
  await AsyncStorage.setItem(EXPENSES_KEY, JSON.stringify(list));
}

export async function addExpense(expense: Expense): Promise<Expense[]> {
  const list = await getExpenses();
  const updated = [expense, ...list];
  await saveExpenses(updated);
  return updated;
}

export async function updateExpense(updatedExpense: Expense): Promise<Expense[]> {
  const list = await getExpenses();
  const updated = list.map(e => e.id === updatedExpense.id ? updatedExpense : e);
  await saveExpenses(updated);
  return updated;
}

export async function deleteExpense(id: string): Promise<Expense[]> {
  const list = await getExpenses();
  const updated = list.filter(e => e.id !== id);
  await saveExpenses(updated);
  return updated;
}

export async function getCategories(): Promise<Category[]> {
  const json = await AsyncStorage.getItem(CATEGORIES_KEY);
  if (json) return JSON.parse(json);
  // default categories
  const defaultCats: Category[] = [
    { id: 'cat_food', name: 'Food', color: '#FF6B6B' },
    { id: 'cat_travel', name: 'Travel', color: '#4D96FF' },
    { id: 'cat_bills', name: 'Bills', color: '#FFD66B' },
    { id: 'cat_shopping', name: 'Shopping', color: '#8E44AD' }
  ];
  await AsyncStorage.setItem(CATEGORIES_KEY, JSON.stringify(defaultCats));
  return defaultCats;
}

export async function saveCategories(categories: Category[]): Promise<void> {
  await AsyncStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
}
