import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Pie, Bar } from 'react-chartjs-2';
import { RFIData } from '../types';
import { formatDisplayDate } from '../utils';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

interface ChartsProps {
  data: RFIData[];
}

export const Charts: React.FC<ChartsProps> = ({ data }) => {
  // 1. Date counts
  const dateCounts = data.reduce((acc: Record<string, number>, item) => {
    const dateStr = formatDisplayDate(item.접수일);
    acc[dateStr] = (acc[dateStr] || 0) + 1;
    return acc;
  }, {});

  const sortedDates = Object.keys(dateCounts).sort();
  
  const lineData = {
    labels: sortedDates,
    datasets: [
      {
        label: '접수 건수',
        data: sortedDates.map(date => dateCounts[date]),
        borderColor: '#0B3A82',
        backgroundColor: 'rgba(11, 58, 130, 0.1)',
        fill: true,
        tension: 0.3,
      }
    ]
  };

  // 2. Country counts
  const countryCounts = data.reduce((acc: Record<string, number>, item) => {
    const country = item.국가 || '기타';
    acc[country] = (acc[country] || 0) + 1;
    return acc;
  }, {});

  const sortedCountries = Object.entries(countryCounts)
    .sort(([, a], [, b]) => (b as number) - (a as number));

  const top7 = sortedCountries.slice(0, 7);
  const others = sortedCountries.slice(7).reduce((sum, [, count]) => sum + (count as number), 0);

  const pieLabels = top7.map(([name]) => name);
  const pieDataValues = top7.map(([, count]) => count);
  if (others > 0) {
    pieLabels.push('기타');
    pieDataValues.push(others);
  }

  const pieData = {
    labels: pieLabels,
    datasets: [
      {
        data: pieDataValues,
        backgroundColor: [
          '#0B3A82', '#1565C0', '#42A5F5', '#64B5F6', '#90CAF9', '#BBDEFB', '#E3F2FD', '#CFD8DC'
        ],
        borderWidth: 1,
      }
    ]
  };

  // 3. System counts
  const systemCounts = data.reduce((acc: Record<string, number>, item) => {
    const system = item.대상체계 || '미분류';
    acc[system] = (acc[system] || 0) + 1;
    return acc;
  }, {});

  const sortedSystems = Object.entries(systemCounts)
    .sort(([, a], [, b]) => (b as number) - (a as number));

  const barData = {
    labels: sortedSystems.map(([name]) => name),
    datasets: [
      {
        label: '대상체계별 건수',
        data: sortedSystems.map(([, count]) => count),
        backgroundColor: '#1565C0',
        borderRadius: 4,
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          usePointStyle: true,
          padding: 20,
        }
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-[400px]">
        <h3 className="text-lg font-bold text-slate-800 mb-4">날짜별 접수 건수</h3>
        <div className="h-[300px]">
          <Line data={lineData} options={options} />
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-[400px]">
        <h3 className="text-lg font-bold text-slate-800 mb-4">국가별 질의 비중</h3>
        <div className="h-[300px]">
          <Pie data={pieData} options={options} />
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-[400px] lg:col-span-2">
        <h3 className="text-lg font-bold text-slate-800 mb-4">대상체계별 질의 건수</h3>
        <div className="h-[300px]">
          <Bar data={barData} options={options} />
        </div>
      </div>
    </div>
  );
};
