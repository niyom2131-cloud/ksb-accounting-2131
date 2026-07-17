export type TransactionType = 'income' | 'expense';

export type PaymentMethod = 'cash' | 'transfer' | 'credit';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  note: string;
  paymentMethod: PaymentMethod;
  rank?: string;
  fullName?: string;
}

export interface Category {
  id: string;
  name: string;
  iconName: string; // Lucide icon name
  color: string; // Tailwind color class e.g. 'bg-red-100 text-red-600'
  type: TransactionType;
}

export interface MonthlySummary {
  month: string; // YYYY-MM
  income: number;
  expense: number;
  balance: number;
}
