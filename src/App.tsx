import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import * as XLSX from 'xlsx';

import { Transaction } from './types';
import { INITIAL_TRANSACTIONS } from './constants';
import LucideIcon from './components/LucideIcon';
import DashboardStats from './components/DashboardStats';
import TransactionList from './components/TransactionList';
import TransactionForm from './components/TransactionForm';
import QRCodeScanner from './components/QRCodeScanner';
import { ParsedQRResult } from './utils/qrParser';

export interface ReunionSettings {
  title: string;
  venue: string;
  targetBudget: number;
  coordinator: string;
  eventDate: string;
}

const DEFAULT_SETTINGS: ReunionSettings = {
  title: 'งานเลี้ยงสังสรรค์รุ่น ขส.ทบ. 2131',
  venue: 'สโมสรทหารบก (วิภาวดี)',
  targetBudget: 150000,
  coordinator: 'พ.ท. สุรเดช ยอดขุนพล',
  eventDate: '2026-07-25'
};

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>(''); // YYYY-MM
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [prefilledQRData, setPrefilledQRData] = useState<ParsedQRResult | null>(null);
  
  // Settings & Share states
  const [settings, setSettings] = useState<ReunionSettings>(DEFAULT_SETTINGS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareText, setShareText] = useState('');

  // Temp settings states for form editing
  const [tempTitle, setTempTitle] = useState(DEFAULT_SETTINGS.title);
  const [tempVenue, setTempVenue] = useState(DEFAULT_SETTINGS.venue);
  const [tempBudget, setTempBudget] = useState(DEFAULT_SETTINGS.targetBudget.toString());
  const [tempCoordinator, setTempCoordinator] = useState(DEFAULT_SETTINGS.coordinator);
  const [tempDate, setTempDate] = useState(DEFAULT_SETTINGS.eventDate);

  // Sync temp settings states with settings values when settings modal opens
  useEffect(() => {
    if (isSettingsOpen) {
      setTempTitle(settings.title);
      setTempVenue(settings.venue);
      setTempBudget(settings.targetBudget.toString());
      setTempCoordinator(settings.coordinator);
      setTempDate(settings.eventDate);
    }
  }, [isSettingsOpen, settings]);

  // State to track item being deleted for custom modal confirmation
  const [deleteTransactionId, setDeleteTransactionId] = useState<string | null>(null);

  // Reference for textarea to enable high-compatibility selection
  const shareTextareaRef = React.useRef<HTMLTextAreaElement>(null);
  const [copyFeedback, setCopyFeedback] = useState(false);

  // Toast notifications state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // 1. Load data from local storage or fallback to INITIAL_TRANSACTIONS
  useEffect(() => {
    const saved = localStorage.getItem('kb_transactions');
    if (saved) {
      try {
        setTransactions(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse saved transactions:', e);
        setTransactions(INITIAL_TRANSACTIONS);
      }
    } else {
      setTransactions(INITIAL_TRANSACTIONS);
    }

    const savedSettings = localStorage.getItem('kb_reunion_settings');
    if (savedSettings) {
      try {
        setSettings(JSON.parse(savedSettings));
      } catch (e) {
        console.error('Failed to parse saved settings:', e);
      }
    }

    // Set selected month to current month by default
    const currentMonth = new Date().toISOString().split('T')[0].substring(0, 7);
    setSelectedMonth(currentMonth);
  }, []);

  // 2. Save data to local storage
  const saveTransactions = (updatedList: Transaction[]) => {
    setTransactions(updatedList);
    localStorage.setItem('kb_transactions', JSON.stringify(updatedList));
  };

  const saveSettings = (newSettings: ReunionSettings) => {
    setSettings(newSettings);
    localStorage.setItem('kb_reunion_settings', JSON.stringify(newSettings));
  };

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // 3. Add or update transaction
  const handleSaveTransaction = (data: Omit<Transaction, 'id'> & { id?: string }) => {
    let updatedList: Transaction[];

    if (data.id) {
      // Editing
      updatedList = transactions.map((t) =>
        t.id === data.id
          ? { ...t, type: data.type, amount: data.amount, category: data.category, date: data.date, note: data.note, paymentMethod: data.paymentMethod, rank: data.rank, fullName: data.fullName }
          : t
      );
      showToast('แก้ไขข้อมูลรายการเรียบร้อยแล้ว');
    } else {
      // Adding new
      const newTransaction: Transaction = {
        id: `t_${Date.now()}`,
        type: data.type,
        amount: data.amount,
        category: data.category,
        date: data.date,
        note: data.note,
        paymentMethod: data.paymentMethod,
        rank: data.rank,
        fullName: data.fullName
      };
      updatedList = [newTransaction, ...transactions];
      showToast('บันทึกรายการรายรับรายจ่ายใหม่สำเร็จ');
    }

    saveTransactions(updatedList);
    setIsFormOpen(false);
    setEditingTransaction(null);
    setPrefilledQRData(null);
  };

  // 4. Delete transaction - Open Custom confirmation modal instead of blocked window.confirm
  const handleDeleteTransaction = (id: string) => {
    setDeleteTransactionId(id);
  };

  const confirmDeleteTransaction = () => {
    if (deleteTransactionId) {
      const updatedList = transactions.filter((t) => t.id !== deleteTransactionId);
      saveTransactions(updatedList);
      setDeleteTransactionId(null);
      showToast('ลบรายการที่เลือกเรียบร้อยแล้ว', 'info');
    }
  };

  // 5. Scan QR Success Handler
  const handleScanSuccess = (result: ParsedQRResult) => {
    setIsScannerOpen(false);
    setPrefilledQRData(result);
    setEditingTransaction(null);
    setIsFormOpen(true);
    
    if (result.amount) {
      showToast(`สแกนพบยอดเงินชำระ ฿${result.amount.toLocaleString()}`, 'success');
    } else {
      showToast('สแกนสำเร็จ กรุณาตรวจสอบรายละเอียดก่อนบันทึก', 'info');
    }
  };

  // 6. Excel Export Handler
  const handleExportExcel = () => {
    try {
      const filtered = transactions.filter((t) => {
        if (selectedMonth === 'all') return true;
        return t.date.startsWith(selectedMonth);
      });

      if (filtered.length === 0) {
        showToast('ไม่มีรายการบันทึกของเดือนนี้เพื่อส่งออก', 'error');
        return;
      }

      const incomes = filtered.filter(t => t.type === 'income');
      const expenses = filtered.filter(t => t.type === 'expense');

      const totalIncome = incomes.reduce((sum, t) => sum + t.amount, 0);
      const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0);
      const netBalance = totalIncome - totalExpense;

      const workbook = XLSX.utils.book_new();
      const monthLabel = selectedMonth === 'all' ? 'รวมทุกเดือน' : selectedMonth;

      // --- SHEET 1: สรุปภาพรวมและยอดคงเหลือ ---
      const summaryData = [
        [`รายงานสรุปบัญชีการเงิน: ${settings.title}`],
        [`ประจำช่วงเวลา: ${monthLabel}`],
        [],
        ['รายการหลัก', 'จำนวนเงิน (บาท)'],
        ['ยอดรับรวมทั้งสิ้น (รายรับ)', totalIncome],
        ['ยอดจ่ายรวมทั้งสิ้น (รายจ่าย)', totalExpense],
        ['ยอดคงเหลือสุทธิ', netBalance],
        ['งบประมาณเป้าหมายของรุ่น', settings.targetBudget],
        ['ความคืบหน้าการระดมทุน', `${Math.min(Math.round((totalIncome / settings.targetBudget) * 100), 100)}%`],
        [],
        ['ผู้รายงาน/เหรัญญิก', settings.coordinator],
        ['สถานที่จัดงาน', settings.venue],
        ['วันที่ออกรายงาน', new Date().toLocaleDateString('th-TH')]
      ];
      const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
      XLSX.utils.book_append_sheet(workbook, summarySheet, 'สรุปยอดคงเหลือ');

      // --- SHEET 2: รายรับ ---
      const incomeRows = incomes.map((t, idx) => {
        const titleName = t.rank ? `${t.rank} ${t.fullName || ''}`.trim() : (t.fullName || '-(ทั่วไป)');
        const itemDetail = t.note ? `${t.category} (${t.note})` : t.category;
        return {
          'ลำดับ': idx + 1,
          'ชื่อ': titleName,
          'รายการ': itemDetail,
          'วันที่': t.date,
          'จำนวน': t.amount
        };
      });

      const incomeSheetData = XLSX.utils.json_to_sheet(incomeRows);
      
      // Append Total Income & Net Balance rows to income list
      if (incomeRows.length > 0) {
        const nextRowIdx = incomeRows.length + 3;
        XLSX.utils.sheet_add_aoa(incomeSheetData, [
          [],
          ['', 'ยอดรับรวมทั้งสิ้น (รายรับ)', '', '', totalIncome],
          ['', 'ยอดคงเหลือสุทธิ', '', '', netBalance]
        ], { origin: `A${nextRowIdx}` });
      } else {
        XLSX.utils.sheet_add_aoa(incomeSheetData, [
          ['ไม่มีข้อมูลรายรับในช่วงเวลานี้'],
          [],
          ['ยอดรับรวมทั้งสิ้น (รายรับ)', 0],
          ['ยอดคงเหลือสุทธิ', netBalance]
        ], { origin: 'A2' });
      }
      XLSX.utils.book_append_sheet(workbook, incomeSheetData, 'รายรับ');

      // --- SHEET 3: รายจ่าย ---
      const expenseRows = expenses.map((t, idx) => {
        const titleName = t.rank ? `${t.rank} ${t.fullName || ''}`.trim() : (t.fullName || t.note || 'กองกลางรุ่น');
        const itemDetail = t.category;
        return {
          'ลำดับ': idx + 1,
          'ชื่อ': titleName,
          'รายการ': itemDetail,
          'วันที่': t.date,
          'จำนวน': t.amount
        };
      });

      const expenseSheetData = XLSX.utils.json_to_sheet(expenseRows);
      
      // Append Total Expense & Net Balance rows to expense list
      if (expenseRows.length > 0) {
        const nextRowIdx = expenseRows.length + 3;
        XLSX.utils.sheet_add_aoa(expenseSheetData, [
          [],
          ['', 'ยอดจ่ายรวมทั้งสิ้น (รายจ่าย)', '', '', totalExpense],
          ['', 'ยอดคงเหลือสุทธิ', '', '', netBalance]
        ], { origin: `A${nextRowIdx}` });
      } else {
        XLSX.utils.sheet_add_aoa(expenseSheetData, [
          ['ไม่มีข้อมูลรายจ่ายในช่วงเวลานี้'],
          [],
          ['ยอดจ่ายรวมทั้งสิ้น (รายจ่าย)', 0],
          ['ยอดคงเหลือสุทธิ', netBalance]
        ], { origin: 'A2' });
      }
      XLSX.utils.book_append_sheet(workbook, expenseSheetData, 'รายจ่าย');

      // Adjust widths
      const adjustWidths = (sheet: any) => {
        if (!sheet || !sheet['!ref']) return;
        const range = XLSX.utils.decode_range(sheet['!ref']);
        const cols: { wch: number }[] = [];
        for (let C = range.s.c; C <= range.e.c; ++C) {
          cols.push({ wch: 22 }); // Spacious column width
        }
        sheet['!cols'] = cols;
      };

      adjustWidths(summarySheet);
      adjustWidths(incomeSheetData);
      adjustWidths(expenseSheetData);

      XLSX.writeFile(workbook, `บัญชีรายรับรายจ่าย_${settings.title.replace(/\s+/g, '_')}_${monthLabel}.xlsx`);
      showToast('ส่งออกไฟล์ Excel แยกชีต "รายรับ" "รายจ่าย" และ "ยอดคงเหลือ" สำเร็จแล้ว');
    } catch (e) {
      console.error('Export Excel failed:', e);
      showToast('การส่งออกไฟล์ขัดข้อง กรุณาลองใหม่อีกครั้ง', 'error');
    }
  };

  // 7. LINE Report Share Handler - Opens a high-reliability modal
  const handleShareToLine = () => {
    const filtered = transactions.filter((t) => {
      if (selectedMonth === 'all') return true;
      return t.date.startsWith(selectedMonth);
    });

    const totalIncome = filtered.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = filtered.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const netBalance = totalIncome - totalExpense;

    const thaiMonthName = (monthStr: string) => {
      if (monthStr === 'all') return 'รวมทุกเดือน';
      const [year, month] = monthStr.split('-');
      const thYear = parseInt(year, 10) + 543;
      const thMonths = [
        'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
        'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
      ];
      return `${thMonths[parseInt(month, 10) - 1]} ${thYear}`;
    };

    // Build highly detailed LINE share message using active settings
    const reportText = `🎖️ สรุปบัญชีรายรับ-รายจ่าย: ${settings.title}\n` +
      `📅 ประจำช่วงเวลา: ${thaiMonthName(selectedMonth)}\n` +
      `📍 สถานที่จัดงาน: ${settings.venue}\n` +
      `👤 เหรัญญิก/ผู้ดูแลกองทุน: ${settings.coordinator}\n` +
      `---------------------------------\n` +
      `🟢 ยอดรับรวม (ค่าลงทะเบียน/สปอนเซอร์): ฿${totalIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}\n` +
      `🔴 ยอดจ่ายรวม (ค่าจัดเลี้ยง/สถานที่): ฿${totalExpense.toLocaleString(undefined, { minimumFractionDigits: 2 })}\n` +
      `💰 ยอดคงเหลือในกองทุนรุ่น: ฿${netBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}\n` +
      `🎯 งบประมาณเป้าหมาย: ฿${settings.targetBudget.toLocaleString()}\n` +
      `📈 ความคืบหน้าของกองทุน: ${Math.min(Math.round((totalIncome / settings.targetBudget) * 100), 100)}%\n` +
      `---------------------------------\n` +
      `📝 บันทึกและสรุปยอดอัตโนมัติผ่านระบบบัญชี ขส.ทบ. 2131`;

    setShareText(reportText);
    setIsShareModalOpen(true);
  };

  // 8. Extract unique months from transactions for dropdown filter
  const getAvailableMonths = () => {
    const months = new Set<string>();
    transactions.forEach((t) => {
      months.add(t.date.substring(0, 7)); // Get YYYY-MM
    });
    
    // Always ensure current month is in selection
    const currentMonth = new Date().toISOString().split('T')[0].substring(0, 7);
    months.add(currentMonth);

    return Array.from(months).sort((a, b) => b.localeCompare(a));
  };

  const monthLabelThai = (monthStr: string) => {
    const [year, month] = monthStr.split('-');
    const thMonths = [
      'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
      'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
    ];
    const thYear = parseInt(year, 10) + 543;
    return `${thMonths[parseInt(month, 10) - 1]} ${thYear}`;
  };

  // Reset or clear all data to let users test
  const handleResetData = () => {
    if (window.confirm('คุณต้องการรีเซ็ตข้อมูลเป็นตัวอย่างเริ่มต้นของรุ่น ขส.ทบ. 2131 ใช่หรือไม่?')) {
      setTransactions(INITIAL_TRANSACTIONS);
      localStorage.setItem('kb_transactions', JSON.stringify(INITIAL_TRANSACTIONS));
      showToast('รีเซ็ตข้อมูลเป็นตัวอย่างรุ่น ขส.ทบ. 2131 แล้ว', 'info');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-800 font-sans pb-16 antialiased">
      
      {/* Top Banner Header - Elite Military Gold & Emerald Theme */}
      <header className="sticky top-0 z-40 bg-emerald-950 text-slate-100 border-b border-amber-500/30 shadow-lg shadow-emerald-950/20">
        <div className="max-w-5xl mx-auto px-4 h-20 flex items-center justify-between">
          
          {/* Logo Brand Brand */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500 text-emerald-950 rounded-2xl shadow-md shadow-amber-500/10 border border-amber-400/20 flex items-center justify-center">
              <LucideIcon name="Award" size={24} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">ขส.ทบ.</span>
                <span className="text-xs text-amber-400/80 font-semibold">รุ่น 2131</span>
              </div>
              <h1 className="font-bold text-slate-50 tracking-tight leading-tight text-lg mt-0.5">ระบบบัญชีรายรับ-รายจ่าย</h1>
            </div>
          </div>

          {/* Actions panel */}
          <div className="flex items-center gap-2">
            
            {/* Settings button */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 sm:px-3 sm:py-2 bg-emerald-900/40 hover:bg-emerald-900 border border-emerald-800 text-amber-400 hover:text-amber-300 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              title="ตั้งค่าและแก้ไขข้อมูลงานรุ่น"
            >
              <LucideIcon name="Settings" size={15} />
              <span className="hidden md:inline">ตั้งค่างานรุ่น</span>
            </button>

            {/* Scan QR */}
            <button
              onClick={() => setIsScannerOpen(true)}
              className="p-2 sm:px-3.5 sm:py-2 bg-emerald-900/60 hover:bg-emerald-900 border border-emerald-800 hover:border-amber-500/30 text-amber-400 text-xs font-semibold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              title="สแกนคิวอาร์โค้ด"
            >
              <LucideIcon name="QrCode" size={15} />
              <span className="hidden sm:inline">สแกน QR Code</span>
            </button>

            {/* Excel Export */}
            <button
              onClick={handleExportExcel}
              className="p-2 sm:px-3.5 sm:py-2 bg-emerald-900/40 hover:bg-emerald-900 border border-emerald-800/60 hover:border-amber-500/20 text-slate-200 text-xs font-semibold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              title="ส่งออก Excel"
            >
              <LucideIcon name="FileDown" size={15} />
              <span className="hidden sm:inline">ส่งออก Excel</span>
            </button>

            {/* Line share */}
            <button
              onClick={handleShareToLine}
              className="p-2 sm:px-3.5 sm:py-2 bg-amber-500 hover:bg-amber-600 text-emerald-950 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-md shadow-amber-500/10"
              title="แชร์รายงานไป LINE"
            >
              <LucideIcon name="Share2" size={15} />
              <span className="hidden sm:inline">แชร์สรุปเข้า LINE</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl mx-auto px-4 mt-6">
        
        {/* Month Picker / Dashboard filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-800">สรุปยอดกองทุนและบัญชี ขส.ทบ. 2131</h2>
            <p className="text-xs text-slate-400">สรุปและประเมินงบประมาณงานเลี้ยงสังสรรค์อย่างถูกต้อง โปร่งใส ตรวจสอบได้</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Refresh / Demo data button */}
            <button
              onClick={handleResetData}
              className="p-2 bg-white border border-slate-200/60 hover:bg-slate-50 rounded-xl transition-all text-slate-500 hover:text-slate-700 cursor-pointer shadow-sm"
              title="รีเซ็ตข้อมูลตัวอย่างรุ่น"
            >
              <LucideIcon name="RefreshCw" size={15} />
            </button>

            {/* Select Month Dropdown */}
            <div className="relative flex-1 sm:flex-initial">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <LucideIcon name="Calendar" size={14} />
              </span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-600 cursor-pointer shadow-sm appearance-none"
              >
                <option value="all">แสดงทุกเดือน</option>
                {getAvailableMonths().map((m) => (
                  <option key={m} value={m}>
                    {monthLabelThai(m)}
                  </option>
                ))}
              </select>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                <LucideIcon name="ChevronRight" className="rotate-90" size={14} />
              </span>
            </div>

            {/* Desktop Add Record Trigger */}
            <button
              onClick={() => {
                setEditingTransaction(null);
                setPrefilledQRData(null);
                setIsFormOpen(true);
              }}
              className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 border border-emerald-700 text-slate-100 text-xs font-bold rounded-xl transition-all shadow-md shadow-emerald-900/10 flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <LucideIcon name="Plus" size={15} />
              <span>บันทึกรายรับ-รายจ่าย</span>
            </button>
          </div>
        </div>

        {/* Active Reunion Information Banner */}
        <div className="bg-gradient-to-r from-emerald-900 to-emerald-950 border border-amber-500/20 rounded-3xl p-4 sm:p-5 text-slate-100 shadow-md mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs uppercase tracking-wider">
              <LucideIcon name="Award" size={14} className="text-amber-400" />
              <span>ชื่องาน/กลุ่มสมาชิกรุ่น ขส.ทบ. 2131</span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-white">{settings.title}</h3>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
              <span className="flex items-center gap-1">
                <LucideIcon name="MapPin" size={12} className="text-emerald-400" />
                {settings.venue}
              </span>
              <span className="flex items-center gap-1">
                <LucideIcon name="Calendar" size={12} className="text-emerald-400" />
                {settings.eventDate ? `จัดวันที่: ${new Date(settings.eventDate).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'ยังไม่กำหนดวัน'}
              </span>
              <span className="flex items-center gap-1">
                <LucideIcon name="User" size={12} className="text-emerald-400" />
                ผู้จัดการ: {settings.coordinator}
              </span>
            </div>
          </div>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-emerald-950 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1 shadow-sm"
          >
            <LucideIcon name="Edit" size={13} />
            <span>แก้ไขชื่องาน / ตั้งค่าเป้าหมาย</span>
          </button>
        </div>

        {/* 2 Column Interactive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column - Stats / Charts */}
          <div className="lg:col-span-5 space-y-6">
            <DashboardStats transactions={transactions} selectedMonth={selectedMonth} />
          </div>

          {/* Right Column - Transaction Records List */}
          <div className="lg:col-span-7">
            <TransactionList
              transactions={transactions}
              selectedMonth={selectedMonth}
              onEdit={(t) => {
                setEditingTransaction(t);
                setPrefilledQRData(null);
                setIsFormOpen(true);
              }}
              onDelete={handleDeleteTransaction}
            />
          </div>

        </div>

      </main>

      {/* Floating Add Button for Mobile devices */}
      <div className="fixed bottom-6 right-6 z-30 lg:hidden">
        <button
          onClick={() => {
            setEditingTransaction(null);
            setPrefilledQRData(null);
            setIsFormOpen(true);
          }}
          className="p-4 bg-emerald-800 hover:bg-emerald-900 text-slate-100 rounded-full shadow-xl shadow-emerald-900/20 transition-all cursor-pointer flex items-center justify-center"
        >
          <LucideIcon name="Plus" size={24} />
        </button>
      </div>

      {/* Modals & Overlays section */}
      <AnimatePresence>
        {/* Transaction Adding/Editing Dialog */}
        {isFormOpen && (
          <TransactionForm
            onSave={handleSaveTransaction}
            onClose={() => {
              setIsFormOpen(false);
              setEditingTransaction(null);
              setPrefilledQRData(null);
            }}
            editingTransaction={editingTransaction}
            prefilledData={prefilledQRData}
          />
        )}

        {/* QR Code Scanner Dialog */}
        {isScannerOpen && (
          <QRCodeScanner
            onScanSuccess={handleScanSuccess}
            onClose={() => setIsScannerOpen(false)}
          />
        )}

        {/* Toast Toast alerts */}
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:-translate-x-0 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold bg-white text-slate-800 border-slate-100 min-w-[280px]"
          >
            <div className={`p-1.5 rounded-lg ${
              toast.type === 'success' 
                ? 'bg-emerald-50 text-emerald-600' 
                : toast.type === 'info' 
                ? 'bg-blue-50 text-blue-600' 
                : 'bg-red-50 text-red-600'
            }`}>
              <LucideIcon 
                name={
                  toast.type === 'success' 
                    ? 'CheckCircle2' 
                    : toast.type === 'info' 
                      ? 'Info' 
                      : 'AlertCircle'
                } 
                size={14} 
              />
            </div>
            <span>{toast.message}</span>
          </motion.div>
        )}

        {/* Settings Modal Dialog */}
        {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="w-full max-w-md overflow-hidden bg-white rounded-3xl shadow-2xl border border-slate-100 max-h-[90vh] flex flex-col text-slate-800"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                    <LucideIcon name="Settings" size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">ตั้งค่าและแก้ไขรายละเอียดงานรุ่น</h3>
                    <p className="text-[11px] text-slate-400">แก้ไขข้อมูลหัวข้อสังสรรค์ งบประมาณเป้าหมาย และสถานที่จัดงาน</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsSettingsOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                >
                  <LucideIcon name="X" size={18} />
                </button>
              </div>

              {/* Form Body */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsedBudget = parseFloat(tempBudget);
                  if (isNaN(parsedBudget) || parsedBudget <= 0) {
                    showToast('กรุณากรอกงบประมาณเป้าหมายให้ถูกต้อง', 'error');
                    return;
                  }
                  saveSettings({
                    title: tempTitle.trim() || 'งานเลี้ยงสังสรรค์รุ่น ขส.ทบ. 2131',
                    venue: tempVenue.trim() || 'สโมสรทหารบก (วิภาวดี)',
                    targetBudget: parsedBudget,
                    coordinator: tempCoordinator.trim() || 'เหรัญญิกรุ่น',
                    eventDate: tempDate
                  });
                  setIsSettingsOpen(false);
                  showToast('บันทึกการตั้งค่างานรุ่นเรียบร้อยแล้ว');
                }}
                className="flex-1 overflow-y-auto p-6 space-y-4"
              >
                {/* Title */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-600">หัวข้อหลัก / ชื่องานสังสรรค์</label>
                  <input
                    type="text"
                    required
                    value={tempTitle}
                    onChange={(e) => setTempTitle(e.target.value)}
                    placeholder="เช่น งานเลี้ยงสังสรรค์รุ่น ขส.ทบ. 2131"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
                  />
                </div>

                {/* Venue */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-600">สถานที่จัดงาน</label>
                  <input
                    type="text"
                    required
                    value={tempVenue}
                    onChange={(e) => setTempVenue(e.target.value)}
                    placeholder="เช่น สโมสรทหารบก (วิภาวดี)"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
                  />
                </div>

                {/* Event Date */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-600">วันที่จัดงาน</label>
                  <input
                    type="date"
                    required
                    value={tempDate}
                    onChange={(e) => setTempDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Target Budget */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-600">งบประมาณ (บาท)</label>
                    <input
                      type="number"
                      required
                      value={tempBudget}
                      onChange={(e) => setTempBudget(e.target.value)}
                      placeholder="เช่น 150000"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
                    />
                  </div>

                  {/* Coordinator */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-600">ผู้ดูแล / เหรัญญิก</label>
                    <input
                      type="text"
                      required
                      value={tempCoordinator}
                      onChange={(e) => setTempCoordinator(e.target.value)}
                      placeholder="เช่น พ.ท. สุรเดช ยอดขุนพล"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(false)}
                    className="flex-1 py-2.5 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-emerald-800 hover:bg-emerald-950 text-white text-xs font-bold rounded-xl shadow-md transition-colors cursor-pointer"
                  >
                    บันทึกข้อมูลตั้งค่า
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* LINE Share / Copy Modal Dialog */}
        {isShareModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="w-full max-w-md overflow-hidden bg-white rounded-3xl shadow-2xl border border-slate-100 max-h-[90vh] flex flex-col text-slate-800"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                    <LucideIcon name="Share2" size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">ส่งรายงานยอดเงินเข้ากลุ่ม LINE</h3>
                    <p className="text-[11px] text-slate-400">เลือกวิธีส่งออกรายงานสรุปที่สะดวกที่สุดสำหรับท่าน</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsShareModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                >
                  <LucideIcon name="X" size={18} />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-4 flex flex-col overflow-y-auto">
                <div className="text-xs font-bold text-slate-500 mb-0.5 flex items-center justify-between">
                  <span>ตัวอย่างสรุปรายงานที่จะถูกแชร์:</span>
                  <button 
                    onClick={() => {
                      if (shareTextareaRef.current) {
                        shareTextareaRef.current.select();
                        showToast('ระบายสีเลือกข้อความทั้งหมดแล้ว', 'info');
                      }
                    }}
                    className="text-[10px] text-emerald-700 hover:underline flex items-center gap-1"
                  >
                    <LucideIcon name="CheckSquare" size={12} />
                    เลือกข้อความทั้งหมด
                  </button>
                </div>
                
                {/* Formatted Text Box */}
                <textarea
                  ref={shareTextareaRef}
                  readOnly
                  rows={8}
                  value={shareText}
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-700 font-mono focus:outline-none resize-none leading-relaxed"
                />

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-700">เลือกวิธีการแชร์รายงาน:</h4>

                  {/* Method 1: Bulletproof Copy */}
                  <div className="p-3 bg-emerald-50/50 border border-emerald-500/20 rounded-xl space-y-2">
                    <div className="text-[11px] font-bold text-emerald-900 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-bold">1</span>
                      <span>คัดลอกข้อความไปวางเอง (แนะนำที่สุด 👍 สำเร็จ 100%)</span>
                    </div>
                    <button
                      onClick={() => {
                        try {
                          if (navigator.clipboard && navigator.clipboard.writeText) {
                            navigator.clipboard.writeText(shareText);
                          } else if (shareTextareaRef.current) {
                            shareTextareaRef.current.select();
                            document.execCommand('copy');
                          }
                          setCopyFeedback(true);
                          showToast('คัดลอกข้อความสำเร็จ! สามารถกดวางส่งในแชทกลุ่มไลน์ได้ทันที', 'success');
                          setTimeout(() => setCopyFeedback(false), 3000);
                        } catch (err) {
                          if (shareTextareaRef.current) {
                            shareTextareaRef.current.select();
                            showToast('กรุณากดปุ่มคัดลอกบนอุปกรณ์ของท่าน', 'info');
                          }
                        }
                      }}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm ${
                        copyFeedback 
                          ? 'bg-emerald-600 text-white' 
                          : 'bg-emerald-800 hover:bg-emerald-900 text-white'
                      }`}
                    >
                      <LucideIcon name={copyFeedback ? "Check" : "Copy"} size={14} />
                      <span>{copyFeedback ? 'คัดลอกลงคลิปบอร์ดสำเร็จแล้ว!' : 'กดปุ่มคัดลอกข้อความสรุป'}</span>
                    </button>
                  </div>

                  {/* Method 2: App & Browser Direct Sharing */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                    <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-slate-400 text-white text-[10px] flex items-center justify-center font-bold">2</span>
                      <span>แชร์ไปยังแอป LINE โดยตรง (ความเข้ากันได้ขึ้นกับอุปกรณ์)</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {/* Mobile Native App Link */}
                      <button
                        onClick={() => {
                          const appUrl = `line://msg/text/?${encodeURIComponent(shareText)}`;
                          window.location.href = appUrl;
                          showToast('กำลังเรียกเปิดแอปพลิเคชัน LINE บนมือถือ...');
                        }}
                        className="py-2 bg-[#06C755] hover:bg-[#05b34c] text-white text-[11px] font-bold rounded-xl flex items-center justify-center gap-1 shadow-sm transition-all cursor-pointer"
                        title="เปิดแอป LINE บนมือถือส่งหาเพื่อน"
                      >
                        <LucideIcon name="Smartphone" size={13} />
                        <span>สำหรับมือถือ (แอป LINE)</span>
                      </button>

                      {/* Web Share Link */}
                      <button
                        onClick={() => {
                          const webUrl = `https://social-plugins.line.me/lineit/share?text=${encodeURIComponent(shareText)}`;
                          window.open(webUrl, '_blank');
                          showToast('เปิดหน้าแชร์ LINE บนเว็บไซต์แล้ว');
                        }}
                        className="py-2 bg-[#00B900] hover:bg-[#00a000] text-white text-[11px] font-bold rounded-xl flex items-center justify-center gap-1 shadow-sm transition-all cursor-pointer"
                        title="เปิดแว็บบราวเซอร์ LINE Share"
                      >
                        <LucideIcon name="Globe" size={13} />
                        <span>สำหรับคอมพิวเตอร์ (เว็บ LINE)</span>
                      </button>
                    </div>
                  </div>
                </div>

                <p className="text-[10px] text-amber-600 font-medium leading-relaxed bg-amber-50/50 p-3 rounded-xl border border-amber-500/10 flex items-start gap-1.5">
                  <LucideIcon name="AlertCircle" size={14} className="shrink-0 mt-0.5" />
                  <span>
                    <strong>คำแนะนำของเหรัญญิก:</strong> ระบบพรีวิวเว็บบราวเซอร์ในบอร์ดแสดงผลนี้อาจบล็อกการเด้งเปิดแอปภายนอก หากปุ่มแอป LINE ไม่ทำงาน แนะนำให้เลือกใช้ <strong>"วิธีที่ 1 (กดคัดลอกข้อความสรุป)"</strong> แล้วนำไปวางส่งในแชทกลุ่มรุ่นได้อย่างสะดวก 100% ครับ!
                  </span>
                </p>
              </div>
            </motion.div>
          </div>
        )}

        {/* Custom Delete Confirmation Modal */}
        {deleteTransactionId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="w-full max-w-sm overflow-hidden bg-white rounded-3xl shadow-2xl border border-slate-100 flex flex-col text-slate-800 p-6 space-y-4"
            >
              <div className="flex flex-col items-center text-center space-y-3 shrink-0">
                <div className="p-3 bg-red-50 text-red-600 rounded-full">
                  <LucideIcon name="Trash2" size={24} />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm">ยืนยันการลบรายการ?</h3>
                  <p className="text-[11px] text-slate-400 mt-1">คุณแน่ใจหรือไม่ว่าต้องการลบรายการนี้? การกระทำนี้ไม่สามารถย้อนกลับได้</p>
                </div>
              </div>

              {/* Transaction details card */}
              {(() => {
                const item = transactions.find(t => t.id === deleteTransactionId);
                if (!item) return null;
                return (
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-2 text-left">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-500">{item.category}</span>
                      <span className="text-[10px] text-slate-400">{item.date}</span>
                    </div>
                    {item.note && (
                      <p className="text-xs text-slate-600 italic">"{item.note}"</p>
                    )}
                    {item.type === 'income' && (item.fullName || item.rank) && (
                      <div className="text-[10px] font-bold text-emerald-800">
                        ผู้ลงทะเบียน: {item.rank ? `${item.rank} ` : ''}{item.fullName}
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-1 border-t border-slate-100/50">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">จำนวนเงิน</span>
                      <span className={`text-sm font-black ${item.type === 'income' ? 'text-emerald-600' : 'text-red-600'}`}>
                        {item.type === 'income' ? '+' : '-'} ฿{item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* Actions */}
              <div className="flex gap-3 pt-1 shrink-0">
                <button
                  onClick={() => setDeleteTransactionId(null)}
                  className="flex-1 py-2.5 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  onClick={confirmDeleteTransaction}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-md shadow-red-100/30 transition-colors cursor-pointer"
                >
                  ลบรายการนี้
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
