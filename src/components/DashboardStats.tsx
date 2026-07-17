import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Transaction, Category } from '../types';
import { CATEGORIES } from '../constants';
import LucideIcon from './LucideIcon';

interface DashboardStatsProps {
  transactions: Transaction[];
  selectedMonth: string; // YYYY-MM or 'all'
}

export default function DashboardStats({ transactions, selectedMonth }: DashboardStatsProps) {
  const [chartType, setChartType] = useState<'bar' | 'donut'>('bar');

  // Filter transactions based on selected month
  const filteredTransactions = transactions.filter((t) => {
    if (selectedMonth === 'all') return true;
    return t.date.startsWith(selectedMonth);
  });

  // 1. Calculate Totals
  const totalIncome = filteredTransactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = filteredTransactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netBalance = totalIncome - totalExpense;

  // 2. Prepare Data for Bar Chart (Grouped by Day or Weekday of the filtered month, let's group by Category or last 7 days)
  // For standard months, let's group by payment method or show daily/weekly bar values.
  // To make it super engaging, let's group by Day of Week (Sun - Sat) if filtering a month, or by month if 'all'
  const weekdays = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  const dailySummary = weekdays.map((day, idx) => {
    // Get transactions for this specific weekday index
    const dayTrans = filteredTransactions.filter((t) => {
      const d = new Date(t.date);
      return d.getDay() === idx;
    });

    const inc = dayTrans.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const exp = dayTrans.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

    return { day, income: inc, expense: exp };
  });

  // Calculate Max value for scaling bars
  const maxBarValue = Math.max(
    ...dailySummary.map((d) => Math.max(d.income, d.expense)),
    1000 // Fallback min height scale
  );

  // 3. Prepare Data for Donut Chart (Expense by Category)
  const expenseByCategory: { [key: string]: number } = {};
  filteredTransactions
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
    });

  const donutData = Object.entries(expenseByCategory)
    .map(([category, amount]) => {
      const config = CATEGORIES.find((c) => c.name === category);
      return {
        category,
        amount,
        color: config?.color || 'text-slate-500 bg-slate-50 border-slate-100',
        textColor: config?.color?.split(' ')?.[0] || 'text-slate-600',
        iconName: config?.iconName || 'CircleEllipsis'
      };
    })
    .sort((a, b) => b.amount - a.amount);

  const totalExpenseForDonut = donutData.reduce((sum, d) => sum + d.amount, 0);

  // Donut chart drawing math helper
  let accumulatedPercentage = 0;

  return (
    <div className="space-y-6">
      
      {/* 3 Overview Cards Grid */}
      <div className="grid grid-cols-3 gap-3 md:gap-4">
        
        {/* Net Balance */}
        <div className="col-span-3 md:col-span-1 p-5 bg-gradient-to-br from-emerald-800 to-emerald-950 text-slate-100 rounded-3xl shadow-xl shadow-emerald-900/10 border border-amber-500/20 relative overflow-hidden">
          {/* Subtle background decoration */}
          <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 w-28 h-28 bg-amber-500/10 rounded-full blur-md" />
          <div className="absolute top-3 right-3 p-2 bg-amber-500 text-emerald-950 rounded-xl">
            <LucideIcon name="Award" size={18} />
          </div>
          
          <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">ยอดคงเหลือกองทุนรุ่น</span>
          <h3 className="text-2xl font-bold mt-1.5 truncate text-amber-300">
            ฿{netBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
          <p className="text-[10px] text-slate-300 mt-2 flex items-center gap-1">
            <LucideIcon name={netBalance >= 0 ? 'TrendingUp' : 'TrendingDown'} size={10} />
            สถานะสภาพคล่องกองทุน 2131
          </p>
        </div>

        {/* Total Income */}
        <div className="col-span-3 sm:col-span-1 p-5 bg-white border border-slate-100 rounded-3xl shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-3 right-3 p-2 bg-emerald-50 text-emerald-600 rounded-xl">
            <LucideIcon name="ArrowUpRight" size={18} />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">ยอดรับรวม</span>
            <h3 className="text-xl font-bold text-emerald-600 mt-1 truncate">
              ฿{totalIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </h3>
          </div>
          <p className="text-[10px] text-slate-400 mt-2 flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
            รายรับกองทุนทั้งหมด
          </p>
        </div>

        {/* Total Expense */}
        <div className="col-span-3 sm:col-span-1 p-5 bg-white border border-slate-100 rounded-3xl shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-3 right-3 p-2 bg-red-50 text-red-600 rounded-xl">
            <LucideIcon name="ArrowDownRight" size={18} />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">ยอดจ่ายรวม</span>
            <h3 className="text-xl font-bold text-red-500 mt-1 truncate">
              ฿{totalExpense.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </h3>
          </div>
          <p className="text-[10px] text-slate-400 mt-2 flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-red-400 rounded-full" />
            ค่าใช้จ่ายจัดเตรียมงานเลี้ยง
          </p>
        </div>

      </div>

      {/* Visual Analytical Chart Panel */}
      <div className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-semibold text-slate-800 text-sm">การจัดสัดส่วนและแนวโน้มการเงิน</h4>
            <p className="text-xs text-slate-400">ภาพรวมสัดส่วนรายรับและรายจ่ายรายสัปดาห์</p>
          </div>
          
          {/* Chart Switcher tabs */}
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setChartType('bar')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                chartType === 'bar'
                  ? 'bg-white text-emerald-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              รายวันในสัปดาห์
            </button>
            <button
              onClick={() => setChartType('donut')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                chartType === 'donut'
                  ? 'bg-white text-emerald-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              แยกหมวดหมู่รายจ่าย
            </button>
          </div>
        </div>

        {/* 1. Bar Chart Display */}
        {chartType === 'bar' && (
          <div className="space-y-4 pt-2">
            <div className="h-44 w-full flex items-end justify-between px-2 gap-2 border-b border-slate-100 pb-2">
              {dailySummary.map((data, idx) => {
                const incHeight = (data.income / maxBarValue) * 100;
                const expHeight = (data.expense / maxBarValue) * 100;

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer h-full justify-end">
                    
                    {/* Double Bar columns side-by-side */}
                    <div className="flex items-end gap-1 w-full h-[85%] max-w-[36px] justify-center relative">
                      
                      {/* Income Bar */}
                      <div className="w-2.5 bg-slate-100 hover:bg-slate-200 rounded-t-full h-full flex items-end justify-center relative group/income">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${incHeight}%` }}
                          transition={{ duration: 0.8, delay: idx * 0.05 }}
                          className="w-full bg-emerald-400 rounded-t-full shadow-sm origin-bottom"
                        />
                        {/* Tooltip on hover */}
                        <div className="absolute bottom-full mb-1 bg-slate-800 text-white text-[10px] px-2 py-1 rounded-lg opacity-0 group-hover/income:opacity-100 pointer-events-none transition-opacity z-10 whitespace-nowrap font-medium shadow-lg">
                          รายรับ: ฿{data.income.toLocaleString()}
                        </div>
                      </div>

                      {/* Expense Bar */}
                      <div className="w-2.5 bg-slate-100 hover:bg-slate-200 rounded-t-full h-full flex items-end justify-center relative group/expense">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${expHeight}%` }}
                          transition={{ duration: 0.8, delay: idx * 0.05 + 0.1 }}
                          className="w-full bg-red-400 rounded-t-full shadow-sm origin-bottom"
                        />
                        {/* Tooltip on hover */}
                        <div className="absolute bottom-full mb-1 bg-slate-800 text-white text-[10px] px-2 py-1 rounded-lg opacity-0 group-hover/expense:opacity-100 pointer-events-none transition-opacity z-10 whitespace-nowrap font-medium shadow-lg">
                          รายจ่าย: ฿{data.expense.toLocaleString()}
                        </div>
                      </div>

                    </div>

                    <span className="text-[10px] font-medium text-slate-400">{data.day}</span>
                  </div>
                );
              })}
            </div>

            {/* Chart Legend */}
            <div className="flex items-center justify-center gap-6 text-xs text-slate-500 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full" />
                <span>รายรับสะสมรายวัน</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-red-400 rounded-full" />
                <span>รายจ่ายสะสมรายวัน</span>
              </div>
            </div>
          </div>
        )}

        {/* 2. Donut / Category Breakdown Display */}
        {chartType === 'donut' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center pt-2">
            
            {/* Custom SVG Donut Illustration */}
            <div className="flex justify-center relative">
              {totalExpenseForDonut > 0 ? (
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    {/* Background Circle */}
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="transparent"
                      stroke="#f1f5f9"
                      strokeWidth="10"
                    />
                    
                    {/* Render Segments */}
                    {donutData.map((d, index) => {
                      const percentage = (d.amount / totalExpenseForDonut) * 100;
                      const strokeDasharray = `${percentage} ${100 - percentage}`;
                      const strokeDashoffset = 100 - accumulatedPercentage + 25; // +25 to start from 12 o'clock
                      accumulatedPercentage += percentage;

                      // Map tailwind text-color to hex or use simple colors
                      let colorHex = '#cbd5e1';
                      if (d.color.includes('orange')) colorHex = '#f97316';
                      else if (d.color.includes('blue')) colorHex = '#3b82f6';
                      else if (d.color.includes('pink')) colorHex = '#ec4899';
                      else if (d.color.includes('red')) colorHex = '#ef4444';
                      else if (d.color.includes('purple')) colorHex = '#a855f7';
                      else if (d.color.includes('emerald')) colorHex = '#10b981';
                      else if (d.color.includes('indigo')) colorHex = '#6366f1';

                      return (
                        <circle
                          key={index}
                          cx="50"
                          cy="50"
                          r="40"
                          fill="transparent"
                          stroke={colorHex}
                          strokeWidth="10"
                          strokeDasharray={strokeDasharray}
                          strokeDashoffset={strokeDashoffset}
                          className="transition-all duration-1000"
                        />
                      );
                    })}
                  </svg>
                  
                  {/* Central Text Panel */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase leading-none">รายจ่ายรวม</span>
                    <span className="text-sm font-bold text-slate-800 mt-1 truncate max-w-full">
                      ฿{totalExpenseForDonut.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="w-36 h-36 rounded-full bg-slate-50 border border-slate-100 flex flex-col items-center justify-center text-center p-4">
                  <LucideIcon name="TrendingDown" className="text-slate-300 mb-1" size={24} />
                  <span className="text-[10px] font-semibold text-slate-400">ยังไม่มีรายจ่าย</span>
                </div>
              )}
            </div>

            {/* List breakdown of expense categories */}
            <div className="space-y-2.5 max-h-[160px] overflow-y-auto pr-1">
              {donutData.length > 0 ? (
                donutData.map((data, idx) => {
                  const percentage = totalExpenseForDonut > 0 ? (data.amount / totalExpenseForDonut) * 100 : 0;
                  return (
                    <div key={idx} className="flex items-center justify-between text-xs font-medium">
                      <div className="flex items-center gap-2">
                        <div className={`p-1.5 rounded-lg border ${data.color}`}>
                          <LucideIcon name={data.iconName} size={12} />
                        </div>
                        <span className="text-slate-700 font-medium">{data.category}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-800 font-bold">฿{data.amount.toLocaleString()}</span>
                        <span className="text-[10px] text-slate-400 block">{percentage.toFixed(0)}%</span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-6 text-xs text-slate-400">
                  ไม่มีประวัติรายจ่ายที่บันทึกไว้ในสัปดาห์/เดือนนี้
                </div>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
