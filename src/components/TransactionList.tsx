import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, TransactionType, PaymentMethod } from '../types';
import { CATEGORIES, PAYMENT_METHODS } from '../constants';
import LucideIcon from './LucideIcon';

interface TransactionListProps {
  transactions: Transaction[];
  onEdit: (transaction: Transaction) => void;
  onDelete: (id: string) => void;
  selectedMonth: string; // YYYY-MM or 'all'
}

export default function TransactionList({ transactions, onEdit, onDelete, selectedMonth }: TransactionListProps) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<TransactionType | 'all'>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterMethod, setFilterMethod] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Filter transactions
  const filtered = transactions
    .filter((t) => {
      // Month Filter
      if (selectedMonth !== 'all' && !t.date.startsWith(selectedMonth)) {
        return false;
      }
      
      // Type Filter
      if (filterType !== 'all' && t.type !== filterType) {
        return false;
      }

      // Category Filter
      if (filterCategory !== 'all' && t.category !== filterCategory) {
        return false;
      }

      // Payment Method Filter
      if (filterMethod !== 'all' && t.paymentMethod !== filterMethod) {
        return false;
      }

      // Search Query
      const query = search.toLowerCase();
      return (
        t.note.toLowerCase().includes(query) ||
        t.category.toLowerCase().includes(query)
      );
    })
    // Sort by date descending, then id descending
    .sort((a, b) => {
      if (b.date !== a.date) {
        return b.date.localeCompare(a.date);
      }
      return b.id.localeCompare(a.id);
    });

  // Paginate transactions
  const totalPages = Math.max(Math.ceil(filtered.length / itemsPerPage), 1);
  const paginatedTransactions = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Group transactions by date
  const groupTransactionsByDate = (list: Transaction[]) => {
    const groups: { [key: string]: Transaction[] } = {};
    list.forEach((t) => {
      if (!groups[t.date]) {
        groups[t.date] = [];
      }
      groups[t.date].push(t);
    });
    return groups;
  };

  const grouped = groupTransactionsByDate(paginatedTransactions);

  // Helpers for human-readable dates
  const formatThaiDate = (dateString: string) => {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayString = yesterday.toISOString().split('T')[0];

    if (dateString === today) {
      return 'วันนี้';
    } else if (dateString === yesterdayString) {
      return 'เมื่อวาน';
    }

    const months = [
      'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
      'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
    ];
    
    const [year, month, day] = dateString.split('-');
    const thaiYear = parseInt(year, 10) + 543;
    const monthIndex = parseInt(month, 10) - 1;
    
    return `${parseInt(day, 10)} ${months[monthIndex]} ${thaiYear}`;
  };

  const resetFilters = () => {
    setSearch('');
    setFilterType('all');
    setFilterCategory('all');
    setFilterMethod('all');
    setCurrentPage(1);
  };

  return (
    <div className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-5">
      
      {/* Header and Search bar */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-slate-800 text-sm">รายการบันทึกรายรับรายจ่าย</h4>
          <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">
            ทั้งหมด {filtered.length} รายการ
          </span>
        </div>

        {/* Filters Group */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          
          {/* Search box */}
          <div className="relative sm:col-span-4">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
              <LucideIcon name="Search" size={14} />
            </span>
            <input
              type="text"
              placeholder="ค้นหาบันทึก หรือหมวดหมู่..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all placeholder-slate-400"
            />
          </div>

          {/* Type filter */}
          <select
            value={filterType}
            onChange={(e) => {
              setFilterType(e.target.value as TransactionType | 'all');
              setCurrentPage(1);
            }}
            className="sm:col-span-2 px-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-600 font-medium cursor-pointer"
          >
            <option value="all">ทุกประเภท</option>
            <option value="income">รายรับ (+)</option>
            <option value="expense">รายจ่าย (-)</option>
          </select>

          {/* Category filter */}
          <select
            value={filterCategory}
            onChange={(e) => {
              setFilterCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="sm:col-span-3 px-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-600 font-medium cursor-pointer"
          >
            <option value="all">ทุกหมวดหมู่</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name} ({cat.type === 'income' ? 'รับ' : 'จ่าย'})
              </option>
            ))}
          </select>

          {/* Method filter */}
          <select
            value={filterMethod}
            onChange={(e) => {
              setFilterMethod(e.target.value);
              setCurrentPage(1);
            }}
            className="sm:col-span-3 px-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-600 font-medium cursor-pointer"
          >
            <option value="all">ทุกการชำระเงิน</option>
            {PAYMENT_METHODS.map((method) => (
              <option key={method.id} value={method.id}>
                {method.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Transaction List content */}
      <div className="space-y-4">
        {filtered.length > 0 ? (
          Object.entries(grouped).map(([date, items]) => (
            <div key={date} className="space-y-1.5">
              
              {/* Date Header Group */}
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50 py-1.5 px-3 rounded-lg border border-slate-100/30">
                <span>{formatThaiDate(date)}</span>
                <span>
                  รวม: ฿
                  {items
                    .reduce((sum, item) => {
                      return item.type === 'income' ? sum + item.amount : sum - item.amount;
                    }, 0)
                    .toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              {/* Items in Day */}
              <div className="divide-y divide-slate-100/50">
                <AnimatePresence mode="popLayout">
                  {items.map((item) => {
                    const catConfig = CATEGORIES.find((c) => c.name === item.category);
                    const methodConfig = PAYMENT_METHODS.find((m) => m.id === item.paymentMethod);

                    return (
                      <motion.div
                        layout
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        key={item.id}
                        className="flex items-center justify-between py-2 px-3 hover:bg-slate-50/50 rounded-xl group transition-all"
                      >
                        {/* Left Info Column */}
                        <div className="flex items-center gap-3">
                          
                          {/* Category icon bubble */}
                          <div className={`p-2.5 rounded-xl border ${catConfig?.color || 'text-slate-500 bg-slate-50 border-slate-100'}`}>
                            <LucideIcon name={catConfig?.iconName || 'CircleEllipsis'} size={16} />
                          </div>

                          <div>
                            <span className="text-xs font-semibold text-slate-800 line-clamp-1">
                              {item.note || item.category}
                            </span>
                            <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-400">
                              <span className="font-semibold text-slate-500">{item.category}</span>
                              <span>•</span>
                              <span className="flex items-center gap-0.5">
                                <LucideIcon name={methodConfig?.iconName || 'Wallet'} size={10} />
                                {methodConfig?.name || 'เงินสด'}
                              </span>
                            </div>
                            {item.type === 'income' && (item.fullName || item.rank) && (
                              <div className="mt-1">
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded text-[9px] font-bold">
                                  <LucideIcon name="Award" size={8} className="text-emerald-700" />
                                  {item.rank ? `${item.rank} ` : ''}{item.fullName}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right Value & Actions Column */}
                        <div className="flex items-center gap-3 text-right">
                          <div>
                            <span className={`text-xs font-bold ${item.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                              {item.type === 'income' ? '+' : '-'} ฿{item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                          </div>

                          {/* Action buttons (Always visible for easy tapping on mobile/desktop) */}
                          <div className="flex gap-1.5 items-center pl-1 shrink-0">
                            <button
                              onClick={() => onEdit(item)}
                              className="p-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100/50 rounded-lg transition-all cursor-pointer flex items-center justify-center shadow-sm"
                              title="แก้ไขรายการ"
                            >
                              <LucideIcon name="Edit2" size={12} />
                            </button>
                            <button
                              onClick={() => onDelete(item.id)}
                              className="p-1.5 text-red-600 bg-red-50 hover:bg-red-100 border border-red-100/50 rounded-lg transition-all cursor-pointer flex items-center justify-center shadow-sm"
                              title="ลบรายการ"
                            >
                              <LucideIcon name="Trash2" size={12} />
                            </button>
                          </div>
                        </div>

                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>

            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="p-3.5 bg-slate-50 text-slate-300 rounded-full mb-3">
              <LucideIcon name="Search" size={32} />
            </div>
            <p className="text-xs font-semibold text-slate-600">ไม่พบรายการที่ตรงกับเงื่อนไข</p>
            <p className="text-[11px] text-slate-400 mt-1 px-8">
              กรุณาลองปรับการค้นหา เปลี่ยนหมวดหมู่ หรือกรองรายการใหม่อีกครั้ง
            </p>
            <button
              onClick={resetFilters}
              className="mt-4 px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-xl transition-all"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          </div>
        )}
      </div>

      {/* Pagination component */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-100 pt-4 px-1">
          <span className="text-[10px] text-slate-400 font-medium">
            แสดงหน้า {currentPage} จาก {totalPages}
          </span>
          
          <div className="flex gap-1">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 border border-slate-100 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <LucideIcon name="ChevronLeft" size={14} />
            </button>
            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 border border-slate-100 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <LucideIcon name="ChevronRight" size={14} />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
