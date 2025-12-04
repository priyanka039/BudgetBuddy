export type Expense = {
  id: string;
  amount: number;
  currency?: string;
  date: string; // ISO string
  merchant?: string;
  categoryId?: string;
  notes?: string;
  source?: 'manual' | 'ocr' | string;
  receiptUri?: string | null;
  // added - some code (exportToCSV) expects an array of items on an expense
  items?: string[];
  // keep open for extension
  [key: string]: any;
};

export type Category = {
  id: string;
  name: string;
  color?: string;
  // keep open for extension
  [key: string]: any;
};

export type CategorySpending = {
  // service uses categoryId and categoryName and color
  categoryId?: string;
  // some modules might expect `name`, others `categoryName` — include both for compatibility
  name?: string;
  categoryName?: string;
  amount: number;
  currency?: string;
  percentage?: number; // 0-100
  color?: string;
  // keep open for extension
  [key: string]: any;
};

export type MonthlyReport = {
  month: string; // 'YYYY-MM'
  startDate?: string; // ISO date
  endDate?: string; // ISO date
  totalSpent: number;
  currency?: string;
  expenseCount?: number;
  // service constructs and returns `categoryBreakdown`
  categoryBreakdown?: CategorySpending[];
  // keep legacy/alternate name if other code expects it
  byCategory?: CategorySpending[];
  // keep open for extension
  [key: string]: any;
};
