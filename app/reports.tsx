import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Dimensions, Alert, ActivityIndicator } from 'react-native';
import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useExpenses } from '../src/hooks/useStorage';
import { generateMonthlyReport, exportToCSV, exportToPDF, generateYearlyComparison } from '../src/services/reportService';
import type { MonthlyReport } from '../src/models/schema';
import { PieChart, BarChart } from 'react-native-chart-kit';

const { width } = Dimensions.get('window');

export default function Reports() {
  const router = useRouter();
  const { expenses, categories } = useExpenses();
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [chartType, setChartType] = useState<'pie' | 'bar'>('pie');

  useEffect(() => {
    if (expenses.length > 0) {
      const monthlyReport = generateMonthlyReport(expenses, categories, selectedMonth);
      setReport(monthlyReport);
    }
  }, [expenses, categories, selectedMonth]);

  // Calculate year comparison
  const yearComparison = useMemo(() => {
    return generateYearlyComparison(expenses, categories);
  }, [expenses, categories]);

  // Calculate average per day
  const averagePerDay = useMemo(() => {
    if (!report || !report.expenseCount) return 0;
    const daysInMonth = new Date(selectedMonth + '-01').getDate();
    return report.totalSpent / daysInMonth;
  }, [report, selectedMonth]);

  // Get highest spending category
  const topCategory = useMemo(() => {
    if (!report?.categoryBreakdown || report.categoryBreakdown.length === 0) return null;
    return report.categoryBreakdown[0];
  }, [report]);

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const result = await exportToCSV(expenses, categories, selectedMonth);
      Alert.alert(
        '✓ CSV Downloaded', 
        `File saved successfully!\n\nLocation: ${result}\n\nYou can find it in your Downloads or Files app.`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('CSV Export Error:', error);
      Alert.alert('✗ Export Failed', 'Failed to export CSV: ' + (error as Error).message);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const result = await exportToPDF(expenses, categories, selectedMonth);
      Alert.alert(
        '✓ PDF Downloaded', 
        `File saved successfully!\n\nLocation: ${result}\n\nYou can find it in your Downloads or Files app.`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('PDF Export Error:', error);
      Alert.alert('✗ Export Failed', 'Failed to export PDF: ' + (error as Error).message);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportBoth = async () => {
    setIsExporting(true);
    try {
      const [csvResult, pdfResult] = await Promise.all([
        exportToCSV(expenses, categories, selectedMonth),
        exportToPDF(expenses, categories, selectedMonth)
      ]);
      Alert.alert(
        '✓ Both Files Downloaded', 
        `CSV and PDF saved successfully!\n\nLocations:\n${csvResult}\n${pdfResult}\n\nCheck your Downloads or Files app.`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Export Error:', error);
      Alert.alert('✗ Export Failed', 'Failed to export files: ' + (error as Error).message);
    } finally {
      setIsExporting(false);
    }
  };

  const getMonthName = (monthStr: string) => {
    const date = new Date(monthStr + '-01');
    return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  };

  const changeMonth = (direction: 'prev' | 'next') => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const date = new Date(year, month - 1, 1);
    
    if (direction === 'prev') {
      date.setMonth(date.getMonth() - 1);
    } else {
      date.setMonth(date.getMonth() + 1);
    }
    
    // Don't allow future months beyond current month
    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7);
    const newMonth = date.toISOString().slice(0, 7);
    
    if (direction === 'next' && newMonth > currentMonth) {
      return; // Don't navigate to future months
    }
    
    setSelectedMonth(newMonth);
  };

  // Prepare chart data
  const pieChartData = useMemo(() => {
    if (!report?.categoryBreakdown) return [];
    return report.categoryBreakdown.map((cat, index) => ({
      name: cat.categoryName || 'Unknown',
      population: cat.amount,
      color: cat.color || `hsl(${index * 60}, 70%, 60%)`,
      legendFontColor: '#333',
      legendFontSize: 13,
    }));
  }, [report]);

  const barChartData = useMemo(() => {
    if (!report?.categoryBreakdown) return { labels: [], datasets: [{ data: [] }] };
    return {
      labels: report.categoryBreakdown.map(cat => 
        (cat.categoryName || 'Unknown').slice(0, 8)
      ),
      datasets: [{
        data: report.categoryBreakdown.map(cat => cat.amount)
      }]
    };
  }, [report]);

  if (!report) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <TouchableOpacity onPress={() => router.back()}>
            <View style={styles.backButtonCircle}>
              <Text style={styles.backIcon}>←</Text>
            </View>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Monthly Reports</Text>
        </LinearGradient>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📊</Text>
          <Text style={styles.emptyText}>No expenses found for this month</Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <TouchableOpacity onPress={() => router.back()}>
          <View style={styles.backButtonCircle}>
            <Text style={styles.backIcon}>←</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Monthly Reports</Text>
        <Text style={styles.headerSubtitle}>Detailed expense analysis</Text>
      </LinearGradient>

      {/* Month Selector */}
      <View style={styles.monthSelector}>
        <TouchableOpacity onPress={() => changeMonth('prev')} style={styles.monthButton}>
          <Text style={styles.monthButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.monthText}>{getMonthName(selectedMonth)}</Text>
        <TouchableOpacity onPress={() => changeMonth('next')} style={styles.monthButton}>
          <Text style={styles.monthButtonText}>→</Text>
        </TouchableOpacity>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>💰</Text>
          <Text style={styles.statValue}>₹{report.totalSpent.toFixed(2)}</Text>
          <Text style={styles.statLabel}>Total Spent</Text>
        </View>
        
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📝</Text>
          <Text style={styles.statValue}>{report.expenseCount}</Text>
          <Text style={styles.statLabel}>Transactions</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📅</Text>
          <Text style={styles.statValue}>₹{averagePerDay.toFixed(0)}</Text>
          <Text style={styles.statLabel}>Avg/Day</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>🏆</Text>
          <Text style={styles.statValue} numberOfLines={1}>
            {topCategory ? topCategory.categoryName?.slice(0, 8) : 'N/A'}
          </Text>
          <Text style={styles.statLabel}>Top Category</Text>
        </View>
      </View>

      {/* Chart Toggle */}
      <View style={styles.chartToggle}>
        <TouchableOpacity 
          style={[styles.toggleButton, chartType === 'pie' && styles.toggleButtonActive]}
          onPress={() => setChartType('pie')}
        >
          <Text style={[styles.toggleText, chartType === 'pie' && styles.toggleTextActive]}>
            Pie Chart
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.toggleButton, chartType === 'bar' && styles.toggleButtonActive]}
          onPress={() => setChartType('bar')}
        >
          <Text style={[styles.toggleText, chartType === 'bar' && styles.toggleTextActive]}>
            Bar Chart
          </Text>
        </TouchableOpacity>
      </View>

      {/* Charts */}
      {pieChartData.length > 0 && (
        <View style={styles.chartSection}>
          <Text style={styles.sectionTitle}>Spending Distribution</Text>
          <View style={styles.chartCard}>
              {chartType === 'pie' ? (
              <PieChart
                data={pieChartData}
                width={width - 40}
                height={220}
                chartConfig={{
                  color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                }}
                accessor="population"
                backgroundColor="transparent"
                paddingLeft="15"
                absolute
              />
            ) : (
              <BarChart
                data={barChartData}
                width={width - 60}
                height={220}
                chartConfig={{
                  backgroundColor: '#fff',
                  backgroundGradientFrom: '#fff',
                  backgroundGradientTo: '#fff',
                  decimalPlaces: 0,
                  color: (opacity = 1) => `rgba(102, 126, 234, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                  style: {
                    borderRadius: 16,
                  },
                }}
                style={styles.barChart}
                showValuesOnTopOfBars
                fromZero
                yAxisLabel="₹"
                yAxisSuffix=""
              />
            )}
          </View>
        </View>
      )}

      {/* Category Breakdown */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Category Breakdown</Text>
        {report.categoryBreakdown?.map((cat, index) => (
          <View key={index} style={styles.categoryItem}>
            <View style={styles.categoryHeader}>
              <View style={styles.categoryNameRow}>
                <View style={[styles.colorDot, { backgroundColor: cat.color || '#999' }]} />
                <Text style={styles.categoryName}>{cat.categoryName}</Text>
              </View>
              <Text style={styles.categoryAmount}>₹{cat.amount.toFixed(2)}</Text>
            </View>
            <View style={styles.progressBarContainer}>
              <View 
                  style={[
                    styles.progressBar, 
                    { width: `${cat.percentage ?? 0}%`, backgroundColor: cat.color || '#999' }
                  ]} 
                />
            </View>
            <Text style={styles.percentageText}>{cat.percentage?.toFixed(1)}%</Text>
          </View>
        ))}
      </View>

      {/* Yearly Comparison */}
      {yearComparison.months.length > 1 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Year Overview</Text>
          <View style={styles.yearCard}>
            <View style={styles.yearStat}>
              <Text style={styles.yearLabel}>Total This Year</Text>
              <Text style={styles.yearValue}>₹{yearComparison.totalYearSpending.toFixed(2)}</Text>
            </View>
            <View style={styles.yearStat}>
              <Text style={styles.yearLabel}>Monthly Average</Text>
              <Text style={styles.yearValue}>₹{yearComparison.averageMonthlySpending.toFixed(2)}</Text>
            </View>
            <View style={styles.yearStat}>
              <Text style={styles.yearLabel}>Highest Month</Text>
              <Text style={styles.yearValue}>
                {yearComparison.highestSpendingMonth?.month 
                  ? new Date(yearComparison.highestSpendingMonth.month + '-01').toLocaleDateString('en-IN', { month: 'short' })
                  : 'N/A'}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Export Buttons */}
      <View style={styles.exportSection}>
        <Text style={styles.sectionTitle}>Export Data</Text>
        
        <TouchableOpacity 
          style={styles.exportButton} 
          onPress={handleExportCSV}
          disabled={isExporting}
        >
          <LinearGradient
            colors={['#87a299ff', '#5e9986ff']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.exportButtonGradient}
          >
            {isExporting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.exportIcon}>📊</Text>
                <Text style={styles.exportText}>Export CSV</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.exportButton} 
          onPress={handleExportPDF}
          disabled={isExporting}
        >
          <LinearGradient
            colors={['#f67a7aff', '#bb8585ff']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.exportButtonGradient}
          >
            {isExporting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.exportIcon}>📄</Text>
                <Text style={styles.exportText}>Export PDF</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.exportButton} 
          onPress={handleExportBoth}
          disabled={isExporting}
        >
          <LinearGradient
            colors={['#667eea', '#764ba2']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.exportButtonGradient}
          >
            {isExporting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                {/* <Text style={styles.exportIcon}></Text> */}
                <Text style={styles.exportText}>Export Both</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </ScrollView>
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
  backButtonCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  backIcon: {
    fontSize: 20,
    color: '#fff',
    fontWeight: '700',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 6,
  },
  headerSubtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  monthSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 20,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  monthButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f7f8fc',
    justifyContent: 'center',
    alignItems: 'center',
  },
  monthButtonText: {
    fontSize: 24,
    color: '#667eea',
    fontWeight: '700',
  },
  monthText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a2e',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    width: (width - 52) / 2,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  statIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1a1a2e',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '600',
  },
  chartToggle: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  toggleButtonActive: {
    backgroundColor: '#667eea',
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  toggleTextActive: {
    color: '#fff',
  },
  chartSection: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1a1a2e',
    marginBottom: 12,
  },
  chartCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  barChart: {
    borderRadius: 16,
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  categoryItem: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  categoryName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1a1a2e',
  },
  categoryAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1a1a2e',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  percentageText: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'right',
    fontWeight: '600',
  },
  yearCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  yearStat: {
    marginBottom: 16,
  },
  yearLabel: {
    fontSize: 13,
    color: '#6b7280',
    fontWeight: '600',
    marginBottom: 6,
  },
  yearValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1a1a2e',
  },
  exportSection: {
    marginHorizontal: 20,
    marginBottom: 40,
  },
  exportButton: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  exportButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 10,
  },
  exportIcon: {
    fontSize: 24,
  },
  exportText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});