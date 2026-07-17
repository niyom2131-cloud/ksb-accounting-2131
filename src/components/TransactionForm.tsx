import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Transaction, TransactionType, PaymentMethod, Category } from '../types';
import { CATEGORIES, PAYMENT_METHODS } from '../constants';
import LucideIcon from './LucideIcon';

interface TransactionFormProps {
  onSave: (transaction: Omit<Transaction, 'id'> & { id?: string }) => void;
  onClose: () => void;
  editingTransaction?: Transaction | null;
  prefilledData?: { amount?: number; note?: string; categorySuggestion?: string } | null;
}

export default function TransactionForm({ onSave, onClose, editingTransaction, prefilledData }: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('transfer');
  const [note, setNote] = useState<string>('');
  const [rank, setRank] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [errors, setErrors] = useState<{ amount?: string; category?: string }>({});

  // Dynamic list of categories based on selected type
  const filteredCategories = CATEGORIES.filter(cat => cat.type === type);

  // Initialize form with editing transaction or prefilled QR data
  useEffect(() => {
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(editingTransaction.amount.toString());
      setSelectedCategory(editingTransaction.category);
      setDate(editingTransaction.date);
      setPaymentMethod(editingTransaction.paymentMethod);
      setNote(editingTransaction.note);
      setRank(editingTransaction.rank || '');
      setFullName(editingTransaction.fullName || '');
    } else if (prefilledData) {
      // Data came from QR scanner
      setType('expense'); // QR is typically an expense
      if (prefilledData.amount) {
        setAmount(prefilledData.amount.toString());
      }
      if (prefilledData.note) {
        setNote(prefilledData.note);
      }
      setRank('');
      setFullName('');
      
      // Try to find matching category by name
      const matchingCat = CATEGORIES.find(c => c.name === prefilledData.categorySuggestion && c.type === 'expense');
      if (matchingCat) {
        setSelectedCategory(matchingCat.name);
      } else {
        setSelectedCategory(CATEGORIES.filter(c => c.type === 'expense')[0]?.name || '');
      }
    } else {
      // Default initial states for new transaction
      setSelectedCategory(filteredCategories[0]?.name || '');
      setRank('');
      setFullName('');
    }
  }, [editingTransaction, prefilledData]);

  // Adjust selected category if we switch between Income/Expense
  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    const firstCat = CATEGORIES.find(c => c.type === newType);
    if (firstCat) {
      setSelectedCategory(firstCat.name);
    }
  };

  const validate = () => {
    const newErrors: { amount?: string; category?: string } = {};
    const parsedAmount = parseFloat(amount);
    
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      newErrors.amount = 'กรุณากรอกจำนวนเงินให้ถูกต้อง และมากกว่า 0';
    }
    if (!selectedCategory) {
      newErrors.category = 'กรุณาเลือกหมวดหมู่';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onSave({
      id: editingTransaction?.id,
      type,
      amount: parseFloat(amount),
      category: selectedCategory,
      date,
      note,
      paymentMethod,
      rank: type === 'income' ? rank : undefined,
      fullName: type === 'income' ? fullName : undefined
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: 'spring', duration: 0.4 }}
        className="w-full max-w-md overflow-hidden bg-white rounded-3xl shadow-2xl border border-slate-100 max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-xl ${
              editingTransaction 
                ? 'bg-amber-50 text-amber-600' 
                : type === 'income' 
                  ? 'bg-emerald-50 text-emerald-600' 
                  : 'bg-red-50 text-red-600'
            }`}>
              <LucideIcon name={editingTransaction ? 'Edit2' : 'Plus'} size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">
                {editingTransaction ? 'แก้ไขรายการบันทึก' : 'เพิ่มรายการใหม่'}
              </h3>
              <p className="text-xs text-slate-500">
                {editingTransaction ? 'ทำการแก้ไขข้อมูลรายการเดิม' : 'กรอกรายละเอียดเพื่อบันทึกบัญชี'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-colors"
          >
            <LucideIcon name="X" size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          
          {/* Income / Expense Tab Picker */}
          <div className="grid grid-cols-2 p-1.5 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold rounded-xl transition-all ${
                type === 'expense'
                  ? 'bg-red-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              <LucideIcon name="TrendingDown" size={14} />
              รายจ่าย
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold rounded-xl transition-all ${
                type === 'income'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              <LucideIcon name="TrendingUp" size={14} />
              รายรับ
            </button>
          </div>

          {/* Amount input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-600">จำนวนเงิน (บาท)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-400">฿</span>
              <input
                type="number"
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className={`w-full pl-10 pr-4 py-3.5 bg-slate-50 border ${
                  errors.amount ? 'border-red-400 focus:border-red-500' : 'border-slate-200 focus:border-emerald-600'
                } rounded-2xl text-2xl font-bold text-slate-800 focus:outline-none focus:bg-white transition-all`}
              />
            </div>
            {errors.amount && (
              <p className="text-xs text-red-500 font-medium flex items-center gap-1">
                <LucideIcon name="AlertCircle" size={12} />
                {errors.amount}
              </p>
            )}
          </div>

          {/* Category Picker */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-600">หมวดหมู่</label>
            <div className="grid grid-cols-4 gap-2">
              {filteredCategories.map((cat) => {
                const isSelected = selectedCategory === cat.name;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`flex flex-col items-center justify-center p-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                      isSelected
                        ? `${cat.color} border-current shadow-sm scale-[1.03] font-semibold`
                        : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                    }`}
                  >
                    <LucideIcon name={cat.iconName} size={18} className="mb-1" />
                    <span className="text-[10px] leading-tight line-clamp-1">{cat.name}</span>
                  </button>
                );
              })}
            </div>
            {errors.category && (
              <p className="text-xs text-red-500 font-medium flex items-center gap-1">
                <LucideIcon name="AlertCircle" size={12} />
                {errors.category}
              </p>
            )}
          </div>

          {/* Grid of Date and Payment Method */}
          <div className="grid grid-cols-2 gap-4">
            {/* Date */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-600">วันที่ทำรายการ</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <LucideIcon name="Calendar" size={14} />
                </span>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-600">ช่องทางการชำระ</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all appearance-none cursor-pointer"
              >
                {PAYMENT_METHODS.map(method => (
                  <option key={method.id} value={method.id}>
                    {method.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Rank and Full Name for Income type (Military focus) */}
          {type === 'income' && (
            <div className="p-3.5 bg-emerald-50/50 border border-emerald-500/10 rounded-2xl space-y-2.5">
              <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs">
                <LucideIcon name="User" size={14} className="text-emerald-700" />
                <span>ยศและชื่อ-นามสกุล (ผู้ลงทะเบียน / ผู้สปอนเซอร์)</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-1">
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">ยศทหาร</label>
                  <select
                    value={rank}
                    onChange={(e) => setRank(e.target.value)}
                    className="w-full px-2 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all cursor-pointer"
                  >
                    <option value="">(ไม่มี/ทั่วไป)</option>
                    <option value="พล.อ.">พล.อ.</option>
                    <option value="พล.ท.">พล.ท.</option>
                    <option value="พล.ต.">พล.ต.</option>
                    <option value="พ.อ.">พ.อ.</option>
                    <option value="พ.ท.">พ.ท.</option>
                    <option value="พ.ต.">พ.ต.</option>
                    <option value="ร.อ.">ร.อ.</option>
                    <option value="ร.ท.">ร.ท.</option>
                    <option value="ร.ต.">ร.ต.</option>
                    <option value="จ.ส.อ.">จ.ส.อ.</option>
                    <option value="จ.ส.ท.">จ.ส.ท.</option>
                    <option value="จ.ส.ต.">จ.ส.ต.</option>
                    <option value="ส.อ.">ส.อ.</option>
                    <option value="ส.ท.">ส.ท.</option>
                    <option value="ส.ต.">ส.ต.</option>
                    <option value="พลฯ">พลฯ</option>
                    <option value="นาย">นาย</option>
                    <option value="นาง">นาง</option>
                    <option value="น.ส.">น.ส.</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">ชื่อ - นามสกุล</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="เช่น สมชาย ใจดี"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Note Input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-600">บันทึกเพิ่มเติม</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น ค่าลงทะเบียนสมาชิกรุ่น, มัดจำโต๊ะจีนอาหาร"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
            />
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 pt-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className={`flex-1 py-2.5 text-white text-xs font-bold rounded-xl shadow-md transition-colors ${
                type === 'income'
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/15'
                  : 'bg-emerald-800 hover:bg-emerald-900 shadow-emerald-800/15'
              }`}
            >
              {editingTransaction ? 'บันทึกการแก้ไข' : 'บันทึกรายการ'}
            </button>
          </div>

        </form>
      </motion.div>
    </div>
  );
}
