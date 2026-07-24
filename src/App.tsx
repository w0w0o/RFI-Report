/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, FileSpreadsheet, AlertCircle, X, Filter, Database } from 'lucide-react';
import { RFIData, DashboardStats, FilterState, DateRange } from './types';
import { processRFIExcel, getInitialDateRange, fetchGoogleSheetData } from './utils';
import { KPICards } from './components/KPICards';
import { Charts } from './components/Charts';
import { DataTable } from './components/DataTable';
import { FilterBar } from './components/FilterBar';
import { WeeklyReport } from './components/WeeklyReport';
import { differenceInDays, isWithinInterval, parseISO } from 'date-fns';

const initialFilterState: FilterState = {
  국가: [],
  대상체계: [],
  질의유형: [],
  담당부서: [],
  처리상태: [],
  EL검토여부: [],
};

const GOOGLE_SHEET_ID = "1XUrufA-cFvIPsX_8ihV-hmZjWekRTFM92Yi3UJHSTHg";
const GOOGLE_SHEET_NAME = "RFI데이터";

export default function App() {
  const [originalData, setOriginalData] = useState<RFIData[]>([]);
  const [filters, setFilters] = useState<FilterState>(initialFilterState);
  const [dateRange, setDateRange] = useState<DateRange>({ start: '', end: '' });
  
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Today based on metadata: 2026-07-23
  const TODAY = new Date('2026-07-23');

  const filteredData = useMemo(() => {
    if (originalData.length === 0) return [];

    return originalData.filter(item => {
      // 1. Date Filter
      const itemDate = typeof item.접수일 === 'string' ? new Date(item.접수일) : item.접수일;
      if (itemDate && !isNaN(itemDate.getTime())) {
        // Simple manual check for robustness
        const start = dateRange.start ? new Date(dateRange.start) : null;
        const end = dateRange.end ? new Date(dateRange.end) : null;
        
        if (start && itemDate < start) return false;
        if (end) {
          // Set end to end of day
          const endOfDay = new Date(end);
          endOfDay.setHours(23, 59, 59, 999);
          if (itemDate > endOfDay) return false;
        }
      }

      // 2. Category Filters
      const categories: (keyof FilterState)[] = ['국가', '대상체계', '질의유형', '담당부서', '처리상태', 'EL검토여부'];
      for (const cat of categories) {
        if (filters[cat].length > 0) {
          const val = String(item[cat as keyof RFIData] || "");
          if (!filters[cat].includes(val)) return false;
        }
      }

      return true;
    });
  }, [originalData, filters, dateRange]);

  const stats = useMemo<DashboardStats | null>(() => {
    if (filteredData.length === 0) return null;

    const totalCount = filteredData.length;
    const completed = filteredData.filter(item => item.처리상태 === '회신완료');
    const completionRate = (completed.length / totalCount) * 100;
    const avgLeadTime = filteredData.reduce((sum, item) => sum + (item.소요일수 || 0), 0) / totalCount;
    
    const pendingWithin3Days = filteredData.filter(item => {
      if (item.처리상태 === '회신완료') return false;
      const deadline = typeof item.회신기한 === 'string' ? new Date(item.회신기한) : item.회신기한;
      if (!deadline || isNaN(deadline.getTime())) return false;
      
      const diff = differenceInDays(deadline, TODAY);
      return diff >= 0 && diff <= 3;
    }).length;

    const elReviewCount = filteredData.filter(item => item.EL검토여부 === 'Y').length;

    return {
      totalCount,
      completionRate,
      avgLeadTime,
      pendingWithin3Days,
      elReviewCount
    };
  }, [filteredData]);

  const handleFileUpload = async (file: File) => {
    const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
    if (!isExcel) {
      setError("지원하지 않는 파일입니다. .xlsx 또는 .xls 파일을 업로드하세요.");
      return;
    }

    try {
      setError(null);
      setIsLoading(true);
      const processed = await processRFIExcel(file);
      
      if (processed.length === 0) {
        setError("데이터가 없습니다.");
        setIsLoading(false);
        return;
      }

      const initialRange = getInitialDateRange(processed);
      setOriginalData(processed);
      setDateRange(initialRange);
      setFilters(initialFilterState);
    } catch (err) {
      setError("파일을 처리하는 중 오류가 발생했습니다.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSheetImport = async () => {
    try {
      setError(null);
      setIsLoading(true);
      const processed = await fetchGoogleSheetData(GOOGLE_SHEET_ID, GOOGLE_SHEET_NAME);
      
      if (processed.length === 0) {
        setError("Google Sheets에서 데이터를 찾을 수 없습니다.");
        setIsLoading(false);
        return;
      }

      const initialRange = getInitialDateRange(processed);
      setOriginalData(processed);
      setDateRange(initialRange);
      setFilters(initialFilterState);
    } catch (err) {
      setError("Google Sheets 데이터를 불러오는 중 오류가 발생했습니다. 시트가 공개되어 있는지 확인하세요.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setFilters(initialFilterState);
    setDateRange(getInitialDateRange(originalData));
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#263238] font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0B3A82] to-[#1565C0] pt-12 pb-24 px-6 md:px-12 text-white">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <motion.h1 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-3xl md:text-4xl font-bold tracking-tight mb-2"
            >
              해외 기술질의(RFI) 대응 현황
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="text-blue-100 text-lg font-medium opacity-90"
            >
              Excel 업로드 기반 자동 분석 대시보드
            </motion.p>
          </div>
          {originalData.length > 0 && (
            <motion.button
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={() => {
                setOriginalData([]);
                setFilters(initialFilterState);
                setDateRange({ start: '', end: '' });
              }}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 rounded-lg text-sm font-semibold transition-all flex items-center gap-2"
            >
              <X size={16} /> 데이터 초기화
            </motion.button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 md:px-12 -mt-12 pb-20">
        <AnimatePresence mode="wait">
          {originalData.length === 0 ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`bg-white rounded-2xl shadow-xl border-2 border-dashed transition-all p-12 flex flex-col items-center justify-center text-center
                ${isDragging ? 'border-blue-500 bg-blue-50/50 scale-[1.01]' : 'border-slate-200 bg-white hover:border-blue-300'}`}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={onDrop}
            >
              <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
                <Upload size={40} />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-2">대시보드 데이터를 업로드하세요</h2>
              <p className="text-slate-500 mb-8 max-w-md mx-auto">
                해외 기술질의 현황 엑셀 파일을 드래그하여 놓거나 아래 버튼을 눌러 불러오세요.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <label className="cursor-pointer group">
                  <input 
                    type="file" 
                    className="hidden" 
                    accept=".xlsx, .xls"
                    onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                    disabled={isLoading}
                  />
                  <div className={`bg-white border-2 border-[#0B3A82] text-[#0B3A82] hover:bg-blue-50 px-8 py-3 rounded-xl font-bold transition-all transform flex items-center gap-2 ${isLoading ? 'opacity-50 cursor-not-allowed' : 'group-hover:-translate-y-1 active:translate-y-0'}`}>
                    <FileSpreadsheet size={20} /> 엑셀 파일 선택
                  </div>
                </label>

                <button
                  onClick={handleGoogleSheetImport}
                  disabled={isLoading}
                  className={`bg-[#0B3A82] hover:bg-[#1565C0] text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-blue-900/20 transition-all transform flex items-center gap-2 ${isLoading ? 'opacity-50 cursor-not-allowed' : 'hover:-translate-y-1 active:translate-y-0'}`}
                >
                  {isLoading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                  ) : (
                    <Database size={20} />
                  )}
                  Google Sheets에서 불러오기
                </button>
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-6 flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-lg border border-red-100"
                >
                  <AlertCircle size={18} />
                  <span className="text-sm font-semibold">{error}</span>
                </motion.div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              {/* Filter Bar */}
              <FilterBar 
                originalData={originalData}
                filters={filters}
                setFilters={setFilters}
                dateRange={dateRange}
                setDateRange={setDateRange}
                onReset={handleReset}
              />

              {/* Status Info */}
              <div className="bg-white border border-slate-100 text-slate-600 px-4 py-3 rounded-xl mb-8 flex flex-col sm:flex-row justify-between items-center gap-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-600 text-white p-1 rounded-full">
                    <Filter size={14} />
                  </div>
                  <span className="font-semibold text-sm">
                    필터링 결과: {filteredData.length}건 
                    <span className="text-slate-400 font-normal ml-2">(전체 {originalData.length}건)</span>
                  </span>
                </div>
                {filteredData.length === 0 && (
                  <span className="text-orange-600 text-xs font-bold animate-pulse">
                    선택된 조건에 맞는 데이터가 없습니다.
                  </span>
                )}
              </div>

              {stats && <KPICards stats={stats} />}
              <Charts data={filteredData} />
              <DataTable data={filteredData} />
              {stats && <WeeklyReport data={filteredData} stats={stats} dateRange={dateRange} />}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="mt-auto py-8 text-center text-slate-400 text-xs border-t border-slate-200 bg-white">
        &copy; 2026 해외사업관리팀 | RFI 대응 현황 관리 시스템
      </footer>
    </div>
  );
}
