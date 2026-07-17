import React from 'react';
import {
  Utensils,
  Car,
  ShoppingBag,
  ReceiptText,
  Film,
  HeartPulse,
  GraduationCap,
  CircleEllipsis,
  Briefcase,
  Laptop,
  Sparkles,
  TrendingUp,
  Coins,
  Wallet,
  ArrowLeftRight,
  CreditCard,
  Plus,
  Trash2,
  Calendar,
  FileDown,
  Share2,
  Scan,
  Search,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  AlertCircle,
  Info,
  Edit2,
  ArrowUpRight,
  ArrowDownRight,
  TrendingDown,
  Filter,
  CheckCircle2,
  LineChart,
  Camera,
  RefreshCw,
  QrCode
} from 'lucide-react';

const iconMap: Record<string, React.ComponentType<any>> = {
  Utensils,
  Car,
  ShoppingBag,
  ReceiptText,
  Film,
  HeartPulse,
  GraduationCap,
  CircleEllipsis,
  Briefcase,
  Laptop,
  Sparkles,
  TrendingUp,
  Coins,
  Wallet,
  ArrowLeftRight,
  CreditCard,
  Plus,
  Trash2,
  Calendar,
  FileDown,
  Share2,
  Scan,
  Search,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  AlertCircle,
  Info,
  Edit2,
  ArrowUpRight,
  ArrowDownRight,
  TrendingDown,
  Filter,
  CheckCircle2,
  LineChart,
  Camera,
  RefreshCw,
  QrCode
};

interface LucideIconProps extends React.SVGProps<SVGSVGElement> {
  name: string;
  className?: string;
  size?: number;
}

export default function LucideIcon({ name, className = '', size = 20, ...props }: LucideIconProps) {
  const IconComponent = iconMap[name] || CircleEllipsis;
  return <IconComponent className={className} size={size} {...props} />;
}
