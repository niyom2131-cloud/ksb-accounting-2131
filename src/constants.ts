import { Category, Transaction } from './types';

export const CATEGORIES: Category[] = [
  // Expenses
  { id: 'exp_catering', name: 'จัดเลี้ยงอาหารและเครื่องดื่ม', iconName: 'Utensils', color: 'text-amber-600 bg-amber-50 border-amber-100', type: 'expense' },
  { id: 'exp_venue', name: 'ค่าสถานที่และเวที', iconName: 'ReceiptText', color: 'text-blue-600 bg-blue-50 border-blue-100', type: 'expense' },
  { id: 'exp_souvenirs', name: 'ของที่ระลึก / เสื้อรุ่น ขส.ทบ.', iconName: 'ShoppingBag', color: 'text-emerald-600 bg-emerald-50 border-emerald-100', type: 'expense' },
  { id: 'exp_sound_music', name: 'ดนตรี แสง สี เสียง', iconName: 'Film', color: 'text-purple-600 bg-purple-50 border-purple-100', type: 'expense' },
  { id: 'exp_prizes', name: 'ของรางวัลสอยดาว / จับฉลาก', iconName: 'Sparkles', color: 'text-pink-600 bg-pink-50 border-pink-100', type: 'expense' },
  { id: 'exp_photography', name: 'ช่างภาพและบันทึกภาพ', iconName: 'Camera', color: 'text-indigo-600 bg-indigo-50 border-indigo-100', type: 'expense' },
  { id: 'exp_pr', name: 'ค่าประชาสัมพันธ์และเชิญแขก', iconName: 'Briefcase', color: 'text-cyan-600 bg-cyan-50 border-cyan-100', type: 'expense' },
  { id: 'exp_others', name: 'รายจ่ายอื่นๆ / จิปาถะ', iconName: 'CircleEllipsis', color: 'text-slate-600 bg-slate-50 border-slate-100', type: 'expense' },

  // Income
  { id: 'inc_registration', name: 'ค่าลงทะเบียนรุ่น / บัตรผ่าน', iconName: 'Coins', color: 'text-teal-600 bg-teal-50 border-teal-100', type: 'income' },
  { id: 'inc_donation', name: 'เงินสปอนเซอร์ / บริจาคพิเศษ', iconName: 'TrendingUp', color: 'text-violet-600 bg-violet-50 border-violet-100', type: 'income' },
  { id: 'inc_sales', name: 'ขายของที่ระลึก / ประมูลของ', iconName: 'ShoppingBag', color: 'text-amber-600 bg-amber-50 border-amber-100', type: 'income' },
  { id: 'inc_others', name: 'รายรับอื่นๆ', iconName: 'Briefcase', color: 'text-emerald-600 bg-emerald-50 border-emerald-100', type: 'income' }
];

export const PAYMENT_METHODS = [
  { id: 'cash', name: 'เงินสด', iconName: 'Wallet' },
  { id: 'transfer', name: 'โอนเงิน', iconName: 'ArrowLeftRight' },
  { id: 'credit', name: 'บัตรเครดิต', iconName: 'CreditCard' }
] as const;

// Helper to get formatted dates
const getPastDate = (daysAgo: number): string => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().split('T')[0];
};

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 't_1',
    type: 'income',
    amount: 50000,
    category: 'เงินสปอนเซอร์ / บริจาคพิเศษ',
    date: getPastDate(12),
    note: 'เงินสมทบทุนเริ่มต้นจากกองทุนรุ่น ขส.ทบ. 2131',
    paymentMethod: 'transfer',
    rank: 'พล.ต.',
    fullName: 'สมคิด มั่นคง'
  },
  {
    id: 't_2',
    type: 'income',
    amount: 24000,
    category: 'ค่าลงทะเบียนรุ่น / บัตรผ่าน',
    date: getPastDate(8),
    note: 'ค่าลงทะเบียนเพื่อนๆ ขส.ทบ. สมาชิกกลุ่ม 1',
    paymentMethod: 'transfer',
    rank: 'ร.อ.',
    fullName: 'ประสิทธิ์ รักษ์ชาติ'
  },
  {
    id: 't_3',
    type: 'expense',
    amount: 15000,
    category: 'ค่าสถานที่และเวที',
    date: getPastDate(8),
    note: 'มัดจำจองสถานที่จัดงานเลี้ยง (สโมสรทหารบก)',
    paymentMethod: 'transfer'
  },
  {
    id: 't_4',
    type: 'expense',
    amount: 18000,
    category: 'ของที่ระลึก / เสื้อรุ่น ขส.ทบ.',
    date: getPastDate(6),
    note: 'สั่งตัดทำเสื้อโปโลรุ่น ขส.ทบ.2131 (120 ตัว)',
    paymentMethod: 'transfer'
  },
  {
    id: 't_5',
    type: 'income',
    amount: 15000,
    category: 'เงินสปอนเซอร์ / บริจาคพิเศษ',
    date: getPastDate(4),
    note: 'ผู้พันสุรเดช บริจาคสมทบทุนจัดเลี้ยงสังสรรค์เพิ่มเติม',
    paymentMethod: 'transfer',
    rank: 'พ.ท.',
    fullName: 'สุรเดช ยอดขุนพล'
  },
  {
    id: 't_6',
    type: 'expense',
    amount: 25000,
    category: 'จัดเลี้ยงอาหารและเครื่องดื่ม',
    date: getPastDate(2),
    note: 'มัดจำค่าโต๊ะจีนอาหารและเครื่องดื่ม สำหรับ 25 โต๊ะ',
    paymentMethod: 'transfer'
  },
  {
    id: 't_7',
    type: 'expense',
    amount: 5500,
    category: 'ดนตรี แสง สี เสียง',
    date: getPastDate(1),
    note: 'ค่าจ้างเครื่องเสียงเวที และนักร้องดนตรีโฟล์คซอง',
    paymentMethod: 'cash'
  },
  {
    id: 't_8',
    type: 'income',
    amount: 8600,
    category: 'ขายของที่ระลึก / ประมูลของ',
    date: getPastDate(0), // Today
    note: 'จำหน่ายของที่ระลึกรุ่น (แก้วน้ำและหมวก ขส.ทบ.)',
    paymentMethod: 'cash'
  },
  {
    id: 't_9',
    type: 'expense',
    amount: 4500,
    category: 'ของรางวัลสอยดาว / จับฉลาก',
    date: getPastDate(0), // Today
    note: 'จัดซื้อพัดลมและเครื่องใช้ไฟฟ้า สำหรับแจกรางวัลเพื่อนสมาชิก',
    paymentMethod: 'cash'
  }
];
