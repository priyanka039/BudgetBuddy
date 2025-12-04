import { useEffect, useState } from "react";
import type { Expense, Category } from "../models/schema";
import * as storage from "../services/storageService";

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    (async () => {
      const e = await storage.getExpenses();
      const c = await storage.getCategories();
      setExpenses(e);
      setCategories(c);
    })();
  }, []);

  const addNewExpense = async (expense: Expense) => {
    const updated = await storage.addExpense(expense);
    setExpenses(updated);
    return updated;
  };

  const updateExisting = async (expense: Expense) => {
    const updated = await storage.updateExpense(expense);
    setExpenses(updated);
    return updated;
  };

  const removeExpense = async (id: string) => {
    const updated = await storage.deleteExpense(id);
    setExpenses(updated);
    return updated;
  };

  const refresh = async () => {
    const e = await storage.getExpenses();
    const c = await storage.getCategories();
    setExpenses(e);
    setCategories(c);
  };

  const saveCats = async (cats: Category[]) => {
    await storage.saveCategories(cats);
    setCategories(cats);
  };

  return { expenses, categories, addNewExpense, updateExisting, removeExpense, refresh, saveCats };
}
