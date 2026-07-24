import React, { useState, useMemo } from 'react';
import { 
  Filter, 
  ChevronDown, 
  Search, 
  RotateCcw, 
  Calendar,
  CheckSquare,
  Square
} from 'lucide-react';
import { RFIData, FilterState, DateRange } from '../types';
import { getUniqueValues } from '../utils';
import { motion, AnimatePresence } from 'motion/react';

interface FilterBarProps {
  originalData: RFIData[];
  filters: FilterState;
  setFilters: (filters: FilterState) => void;
  dateRange: DateRange;
  setDateRange: (range: DateRange) => void;
  onReset: () => void;
}

const FilterDropdown: React.FC<{
  label: string;
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
}> = ({ label, options, selected, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredOptions = useMemo(() => 
    options.filter(opt => opt.toLowerCase().includes(searchTerm.toLowerCase())),
    [options, searchTerm]
  );

  const toggleOption = (opt: string) => {
    if (selected.includes(opt)) {
      onChange(selected.filter(s => s !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  const selectAll = () => onChange(options);
  const deselectAll = () => onChange([]);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-between w-full px-3 py-2 bg-white border rounded-lg text-sm transition-all
          ${selected.length > 0 ? 'border-blue-500 ring-2 ring-blue-500/10 text-blue-700 font-semibold' : 'border-slate-200 text-slate-600'}`}
      >
        <span className="truncate">{label} {selected.length > 0 && `(${selected.length})`}</span>
        <ChevronDown size={14} className={`ml-2 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 5 }}
              className="absolute left-0 top-full mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-xl z-20 overflow-hidden"
            >
              <div className="p-3 border-b border-slate-100 space-y-3">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                  <input
                    type="text"
                    placeholder="검색..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    autoFocus
                  />
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={selectAll}
                    className="flex-1 px-2 py-1 bg-slate-100 hover:bg-slate-200 text-[10px] font-bold rounded transition-colors"
                  >
                    전체 선택
                  </button>
                  <button 
                    onClick={deselectAll}
                    className="flex-1 px-2 py-1 bg-slate-100 hover:bg-slate-200 text-[10px] font-bold rounded transition-colors"
                  >
                    전체 해제
                  </button>
                </div>
              </div>
              <div className="max-h-60 overflow-y-auto p-1">
                {filteredOptions.length > 0 ? (
                  filteredOptions.map(opt => (
                    <button
                      key={opt}
                      onClick={() => toggleOption(opt)}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-50 rounded-md text-xs text-left transition-colors"
                    >
                      {selected.includes(opt) ? (
                        <CheckSquare size={14} className="text-blue-600" />
                      ) : (
                        <Square size={14} className="text-slate-300" />
                      )}
                      <span className={selected.includes(opt) ? 'text-blue-700 font-medium' : 'text-slate-600'}>
                        {opt}
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="p-4 text-center text-xs text-slate-400">결과 없음</div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export const FilterBar: React.FC<FilterBarProps> = ({ 
  originalData, 
  filters, 
  setFilters, 
  dateRange, 
  setDateRange, 
  onReset 
}) => {
  const filterConfig = [
    { key: '국가', label: '국가' },
    { key: '대상체계', label: '대상체계' },
    { key: '질의유형', label: '질의유형' },
    { key: '담당부서', label: '담당부서' },
    { key: '처리상태', label: '처리상태' },
    { key: 'EL검토여부', label: 'EL검토여부' },
  ] as const;

  const filterOptions = useMemo(() => {
    const options: Record<string, string[]> = {};
    filterConfig.forEach(({ key }) => {
      options[key] = getUniqueValues(originalData, key as keyof RFIData);
    });
    return options;
  }, [originalData]);

  const handleFilterChange = (key: keyof FilterState, selected: string[]) => {
    setFilters({ ...filters, [key]: selected });
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 mb-8 space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
            <Filter size={18} />
          </div>
          <h2 className="text-lg font-bold text-slate-800">데이터 필터링</h2>
        </div>
        <button
          onClick={onReset}
          className="flex items-center gap-2 text-slate-500 hover:text-blue-600 text-sm font-medium transition-colors"
        >
          <RotateCcw size={14} /> 필터 초기화
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4">
        {/* Date Range */}
        <div className="xl:col-span-1 space-y-1.5">
          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Calendar size={10} /> 기간 (접수일)
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
            />
            <input
              type="date"
              className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
            />
          </div>
        </div>

        {/* Multi Select Filters */}
        {filterConfig.map(({ key, label }) => (
          <div key={key} className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {label}
            </label>
            <FilterDropdown
              label={label}
              options={filterOptions[key] || []}
              selected={filters[key as keyof FilterState]}
              onChange={(selected) => handleFilterChange(key as keyof FilterState, selected)}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
