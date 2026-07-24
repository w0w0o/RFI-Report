import React from 'react';
import { motion } from 'motion/react';
import { 
  BarChart3, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ShieldCheck, 
  FileText 
} from 'lucide-react';
import { DashboardStats } from '../types';

interface KPICardsProps {
  stats: DashboardStats;
}

export const KPICards: React.FC<KPICardsProps> = ({ stats }) => {
  const cards = [
    {
      title: "전체 질의 건수",
      value: `${stats.totalCount}건`,
      icon: FileText,
      color: "bg-blue-50 text-blue-600",
      iconColor: "text-blue-600"
    },
    {
      title: "회신 완료율",
      value: `${stats.completionRate.toFixed(1)}%`,
      icon: CheckCircle2,
      color: "bg-green-50 text-green-600",
      iconColor: "text-green-600"
    },
    {
      title: "평균 소요일수",
      value: `${stats.avgLeadTime.toFixed(1)}일`,
      icon: Clock,
      color: "bg-indigo-50 text-indigo-600",
      iconColor: "text-indigo-600"
    },
    {
      title: "3일 이내 미회신",
      value: `${stats.pendingWithin3Days}건`,
      icon: AlertCircle,
      color: "bg-orange-50 text-orange-600",
      iconColor: "text-orange-600"
    },
    {
      title: "EL 검토 대상",
      value: `${stats.elReviewCount}건`,
      icon: ShieldCheck,
      color: "bg-red-50 text-red-600",
      iconColor: "text-red-600"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
      {cards.map((card, index) => (
        <motion.div
          key={card.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between"
        >
          <div className="flex justify-between items-start mb-4">
            <span className="text-slate-500 text-sm font-medium">{card.title}</span>
            <div className={`p-2 rounded-lg ${card.color}`}>
              <card.icon size={20} className={card.iconColor} />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-800 tracking-tight">
            {card.value}
          </div>
        </motion.div>
      ))}
    </div>
  );
};
