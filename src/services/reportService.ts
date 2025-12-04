import { Platform } from 'react-native';
import type { Expense, Category, MonthlyReport, CategorySpending } from '../models/schema';

/**
 * Generate monthly report from expenses
 */
export function generateMonthlyReport(
  expenses: Expense[],
  categories: Category[],
  month: string
): MonthlyReport {
  const monthExpenses = expenses.filter(exp => {
    const expMonth = exp.date.slice(0, 7);
    return expMonth === month;
  });

  const totalSpent = monthExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);

  const categoryMap = new Map<string, number>();
  
  monthExpenses.forEach(exp => {
    const catId = exp.categoryId || 'uncategorized';
    const current = categoryMap.get(catId) || 0;
    categoryMap.set(catId, current + (exp.amount || 0));
  });

  const categoryBreakdown: CategorySpending[] = [];
  
  categoryMap.forEach((amount, catId) => {
    const category = categories.find(c => c.id === catId);
    const categoryName = category?.name || 'Uncategorized';
    const percentage = totalSpent > 0 ? (amount / totalSpent) * 100 : 0;
    
    categoryBreakdown.push({
      categoryId: catId,
      categoryName,
      name: categoryName,
      amount,
      percentage,
      color: category?.color || '#9ca3af'
    });
  });

  categoryBreakdown.sort((a, b) => b.amount - a.amount);

  const [year, monthNum] = month.split('-');
  const startDate = new Date(parseInt(year), parseInt(monthNum) - 1, 1);
  const endDate = new Date(parseInt(year), parseInt(monthNum), 0);

  return {
    month,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    totalSpent,
    currency: 'INR',
    expenseCount: monthExpenses.length,
    categoryBreakdown,
    byCategory: categoryBreakdown
  };
}

/**
 * Generate yearly comparison
 */
export function generateYearlyComparison(
  expenses: Expense[],
  categories: Category[]
) {
  const currentYear = new Date().getFullYear();
  const months: MonthlyReport[] = [];
  
  for (let month = 1; month <= 12; month++) {
    const monthStr = `${currentYear}-${String(month).padStart(2, '0')}`;
    const report = generateMonthlyReport(expenses, categories, monthStr);
    if ((report.expenseCount ?? 0) > 0) {
      months.push(report);
    }
  }

  const totalYearSpending = months.reduce((sum, m) => sum + m.totalSpent, 0);
  const averageMonthlySpending = months.length > 0 ? totalYearSpending / months.length : 0;
  
  const highestSpendingMonth = months.reduce((max, m) => 
    m.totalSpent > (max?.totalSpent || 0) ? m : max
  , months[0]);

  return {
    year: currentYear,
    months,
    totalYearSpending,
    averageMonthlySpending,
    highestSpendingMonth
  };
}

/**
 * Export expenses to CSV file
 */
export async function exportToCSV(
  expenses: Expense[],
  categories: Category[],
  month?: string
): Promise<string> {
  try {
    let expensesToExport = expenses;
    if (month) {
      expensesToExport = expenses.filter(exp => exp.date.slice(0, 7) === month);
    }

    if (expensesToExport.length === 0) {
      throw new Error('No expenses to export for this period');
    }

    expensesToExport.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const headers = ['Date', 'Merchant', 'Amount', 'Category', 'Notes', 'Items', 'Source'];
    const csvRows = [headers.join(',')];

    expensesToExport.forEach(exp => {
      const date = new Date(exp.date).toLocaleDateString('en-IN');
      const merchant = (exp.merchant || 'N/A').replace(/,/g, ';').replace(/"/g, '""');
      const amount = (exp.amount || 0).toFixed(2);
      
      const category = categories.find(c => c.id === exp.categoryId);
      const categoryName = (category?.name || 'Uncategorized').replace(/,/g, ';').replace(/"/g, '""');
      
      const notes = (exp.notes || '').replace(/,/g, ';').replace(/"/g, '""');
      const items = (exp.items || []).join('; ').replace(/,/g, ';').replace(/"/g, '""');
      const source = exp.source || 'manual';

      csvRows.push(`"${date}","${merchant}","${amount}","${categoryName}","${notes}","${items}","${source}"`);
    });

    const csvContent = csvRows.join('\n');

    const monthName = month ? month.replace('-', '_') : 'all';
    const timestamp = new Date().getTime();
    const fileName = `BudgetBuddy_Expenses_${monthName}_${timestamp}.csv`;

    if (Platform.OS === 'web') {
      // Web: Download using browser APIs
      downloadFile(csvContent, fileName, 'text/csv');
      return `Downloaded: ${fileName}`;
    } else {
      // Mobile: Use expo-file-system and expo-sharing
      const FileSystem = require('expo-file-system/legacy');
      const Sharing = require('expo-sharing');
      
      const fileUri = FileSystem.documentDirectory + fileName;

      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: FileSystem.EncodingType.UTF8
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'Save Expense Report (CSV)',
          UTI: 'public.comma-separated-values-text'
        });
      }

      return fileUri;
    }
  } catch (error) {
    console.error('CSV Export Error:', error);
    throw new Error('Failed to create CSV: ' + (error as Error).message);
  }
}

/**
 * Export expenses to PDF file
 */
export async function exportToPDF(
  expenses: Expense[],
  categories: Category[],
  month?: string
): Promise<string> {
  try {
    let expensesToExport = expenses;
    if (month) {
      expensesToExport = expenses.filter(exp => exp.date.slice(0, 7) === month);
    }

    if (expensesToExport.length === 0) {
      throw new Error('No expenses to export for this period');
    }

    const report = month 
      ? generateMonthlyReport(expenses, categories, month)
      : null;

    expensesToExport.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const htmlContent = generatePDFHTML(expensesToExport, categories, report, month);

    const monthName = month ? month.replace('-', '_') : 'all';
    const timestamp = new Date().getTime();
    const fileName = `BudgetBuddy_Report_${monthName}_${timestamp}.html`;

    if (Platform.OS === 'web') {
      // Web: Download HTML file
      downloadFile(htmlContent, fileName, 'text/html');
      return `Downloaded: ${fileName} (Open in browser and print as PDF)`;
    } else {
      // Mobile: Use expo-file-system and expo-sharing
      const FileSystem = require('expo-file-system/legacy');
      const Sharing = require('expo-sharing');
      
      const fileUri = FileSystem.documentDirectory + fileName;

      await FileSystem.writeAsStringAsync(fileUri, htmlContent, {
        encoding: FileSystem.EncodingType.UTF8
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/html',
          dialogTitle: 'Save Expense Report (Open in browser to print as PDF)',
          UTI: 'public.html'
        });
      }

      return fileUri;
    }
  } catch (error) {
    console.error('PDF Export Error:', error);
    throw new Error('Failed to create PDF: ' + (error as Error).message);
  }
}

/**
 * Download file in browser (Web only)
 */
function downloadFile(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generate HTML content for PDF
 */
function generatePDFHTML(
  expenses: Expense[],
  categories: Category[],
  report: MonthlyReport | null,
  month?: string
): string {
  const monthName = month 
    ? new Date(month + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    : 'All Time';

  const totalAmount = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Expense Report - ${monthName}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          padding: 40px;
          background: #f7f8fc;
          color: #1a1a2e;
        }
        .container {
          max-width: 900px;
          margin: 0 auto;
          background: white;
          padding: 40px;
          border-radius: 12px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .header {
          text-align: center;
          margin-bottom: 40px;
          padding-bottom: 30px;
          border-bottom: 3px solid #667eea;
        }
        .header h1 {
          font-size: 32px;
          color: #667eea;
          margin-bottom: 10px;
        }
        .header p {
          font-size: 18px;
          color: #6b7280;
        }
        .summary {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          margin-bottom: 40px;
        }
        .summary-card {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 20px;
          border-radius: 12px;
          text-align: center;
          color: white;
        }
        .summary-card h3 {
          font-size: 14px;
          opacity: 0.9;
          margin-bottom: 10px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .summary-card p {
          font-size: 28px;
          font-weight: 800;
        }
        .section {
          margin-bottom: 40px;
        }
        .section h2 {
          font-size: 22px;
          margin-bottom: 20px;
          color: #1a1a2e;
          border-left: 4px solid #667eea;
          padding-left: 16px;
        }
        .category-breakdown {
          margin-bottom: 30px;
        }
        .category-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px;
          background: #f7f8fc;
          border-radius: 8px;
          margin-bottom: 12px;
        }
        .category-name {
          display: flex;
          align-items: center;
          font-weight: 700;
        }
        .category-dot {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          margin-right: 10px;
        }
        .category-amount {
          font-weight: 800;
          font-size: 16px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 20px;
        }
        thead {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }
        th {
          padding: 14px;
          text-align: left;
          font-weight: 700;
          font-size: 13px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        td {
          padding: 14px;
          border-bottom: 1px solid #e5e7eb;
        }
        tbody tr:hover {
          background: #f7f8fc;
        }
        .footer {
          margin-top: 50px;
          padding-top: 30px;
          border-top: 2px solid #e5e7eb;
          text-align: center;
          color: #6b7280;
          font-size: 14px;
        }
        .footer p {
          margin: 5px 0;
        }
        @media print {
          body {
            padding: 0;
            background: white;
          }
          .container {
            box-shadow: none;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Expense Report</h1>
          <p>${monthName}</p>
        </div>

        <div class="summary">
          <div class="summary-card">
            <h3>Total Spent</h3>
            <p>₹${totalAmount.toFixed(2)}</p>
          </div>
          <div class="summary-card">
            <h3>Transactions</h3>
            <p>${expenses.length}</p>
          </div>
          <div class="summary-card">
            <h3>Categories</h3>
            <p>${report?.categoryBreakdown?.length || categories.length}</p>
          </div>
        </div>

        ${report && report.categoryBreakdown && report.categoryBreakdown.length > 0 ? `
          <div class="section">
            <h2>Category Breakdown</h2>
            <div class="category-breakdown">
              ${report.categoryBreakdown.map(cat => `
                <div class="category-item">
                  <div class="category-name">
                    <div class="category-dot" style="background-color: ${cat.color || '#9ca3af'}"></div>
                    ${cat.categoryName}
                  </div>
                  <div class="category-amount">₹${cat.amount.toFixed(2)} (${cat.percentage?.toFixed(1)}%)</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div class="section">
          <h2>All Transactions</h2>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Merchant</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              ${expenses.map(exp => {
                const category = categories.find(c => c.id === exp.categoryId);
                return `
                  <tr>
                    <td>${new Date(exp.date).toLocaleDateString('en-IN')}</td>
                    <td>${exp.merchant || 'N/A'}</td>
                    <td>${category?.name || 'Uncategorized'}</td>
                    <td style="font-weight: 700;">₹${(exp.amount || 0).toFixed(2)}</td>
                    <td>${exp.source === 'ocr' ? '📸 OCR' : '✏️ Manual'}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <div class="footer">
          <p><strong>Budget Buddy Pro</strong></p>
          <p>Generated on ${new Date().toLocaleDateString('en-IN', { 
            day: '2-digit', 
            month: 'long', 
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}</p>
          <p>Smart expense tracking with OCR receipt scanning</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Generate spending insights
 */
export function generateInsights(expenses: Expense[], categories: Category[]) {
  const now = new Date();
  const currentMonth = now.toISOString().slice(0, 7);
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 7);

  const currentReport = generateMonthlyReport(expenses, categories, currentMonth);
  const lastReport = generateMonthlyReport(expenses, categories, lastMonth);

  const change = currentReport.totalSpent - lastReport.totalSpent;
  const changePercent = lastReport.totalSpent > 0 
    ? (change / lastReport.totalSpent) * 100 
    : 0;

  return {
    currentMonth: currentReport,
    lastMonth: lastReport,
    change,
    changePercent,
    trend: change > 0 ? 'up' : change < 0 ? 'down' : 'stable'
  };
}