import { View, Text, FlatList, TouchableOpacity, StyleSheet, StatusBar } from "react-native";
import { useRouter } from "expo-router";
import { useState, useMemo } from "react";
import { useExpenses } from "../src/hooks/useStorage";
import ExpenseCard from "../src/components/ExpenseCard";
import { LinearGradient } from 'expo-linear-gradient';

export default function Home() {
  const { expenses, categories } = useExpenses();
  const router = useRouter();
  const [filterCategory, setFilterCategory] = useState<string | null>(null);

  // Calculate total spending
  const totalSpending = useMemo(() => {
    const filtered = filterCategory 
      ? expenses.filter(e => e.categoryId === filterCategory)
      : expenses;
    return filtered.reduce((sum, exp) => sum + (exp.amount || 0), 0);
  }, [expenses, filterCategory]);

  // Filter expenses
  const filteredExpenses = useMemo(() => {
    return filterCategory 
      ? expenses.filter(e => e.categoryId === filterCategory)
      : expenses;
  }, [expenses, filterCategory]);

  // This month's count
  const thisMonthCount = useMemo(() => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    return expenses.filter(e => e.date.slice(0, 7) === currentMonth).length;
  }, [expenses]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header with Gradient */}
      <LinearGradient
        colors={['#5cbf64ff', '#9ac8a4ff']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.appTitle}>Budget Buddy Pro</Text>
          </View>
          <TouchableOpacity 
            style={styles.settingsButton}
            onPress={() => router.push('/settings')}
          >
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>₹{totalSpending.toFixed(2)}</Text>
            <Text style={styles.statLabel}>
              {filterCategory ? 'Category Total' : 'Total Spent'}
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{filteredExpenses.length}</Text>
            <Text style={styles.statLabel}>Expenses</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{thisMonthCount}</Text>
            <Text style={styles.statLabel}>This Month</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => router.push('/scan')}
        >
          <LinearGradient
            colors={['#90c297ff', '#7cb08cff']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.quickActionGradient}
          >
            <Text style={styles.quickActionIcon}>📸</Text>
            <Text style={styles.quickActionText}>Scan</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => router.push('/add-expense')}
        >
          <LinearGradient
            colors={['#93fbc0ff', '#87b494ff']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.quickActionGradient}
          >
            <Text style={styles.quickActionIcon}>✏️</Text>
            <Text style={styles.quickActionText}>Add</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => router.push('/reports')}
        >
          <LinearGradient
            colors={['#9fc4e4ff', '#84dadfff']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.quickActionGradient}
          >
            <Text style={styles.quickActionIcon}>📊</Text>
            <Text style={styles.quickActionText}>Reports</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => router.push('/categories')}
        >
          <LinearGradient
            colors={['#a2bdabff', '#94e4acff']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.quickActionGradient}
          >
            <Text style={styles.quickActionIcon}>📁</Text>
            <Text style={styles.quickActionText}>Categories</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Category Filter */}
      {categories.length > 0 && (
        <View style={styles.filterSection}>
          <Text style={styles.filterTitle}>Filter by Category</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={[{ id: 'all', name: 'All', color: '#667eea' }, ...categories]}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.filterList}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  (item.id === 'all' && !filterCategory) || filterCategory === item.id
                    ? { backgroundColor: item.color, borderColor: item.color }
                    : { backgroundColor: '#fff', borderColor: '#e5e7eb' }
                ]}
                onPress={() => setFilterCategory(item.id === 'all' ? null : item.id)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    (item.id === 'all' && !filterCategory) || filterCategory === item.id
                      ? styles.filterChipTextActive
                      : {}
                  ]}
                >
                  {item.name}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      {/* Expenses List */}
      <View style={styles.expensesSection}>
        <View style={styles.expensesHeader}>
          <Text style={styles.expensesTitle}>Recent Expenses</Text>
          {filteredExpenses.length > 0 && (
            <Text style={styles.expensesCount}>{filteredExpenses.length} items</Text>
          )}
        </View>

        <FlatList
          data={filteredExpenses}
          keyExtractor={i => i.id}
          contentContainerStyle={styles.expensesList}
          renderItem={({ item }) => (
            <ExpenseCard 
              item={item} 
              categories={categories}
              onPress={() => {
                // Navigate to expense detail (you can implement this)
              }}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📝</Text>
              <Text style={styles.emptyTitle}>No Expenses Yet</Text>
              <Text style={styles.emptyDescription}>
                {filterCategory 
                  ? 'No expenses in this category'
                  : 'Start by scanning a receipt or adding manually'
                }
              </Text>
              {!filterCategory && (
                <TouchableOpacity 
                  style={styles.emptyButton}
                  onPress={() => router.push('/scan')}
                >
                  <Text style={styles.emptyButtonText}>Scan First Receipt</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7f8fc',
  },
  headerGradient: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  greeting: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
    marginBottom: 4,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingsIcon: {
    fontSize: 24,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
    padding: 16,
    backdropFilter: 'blur(10px)',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
  },
  quickActionButton: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  quickActionGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  quickActionText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  filterSection: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  filterTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  filterList: {
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  expensesSection: {
    flex: 1,
    paddingHorizontal: 20,
  },
  expensesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  expensesTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1a1a2e',
  },
  expensesCount: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '600',
  },
  expensesList: {
    paddingBottom: 20,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  emptyButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
