import React, { useState } from 'react';
import { RFIData } from '../types';
import { formatDisplayDate } from '../utils';
import { Search, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface DataTableProps {
  data: RFIData[];
}

export const DataTable: React.FC<DataTableProps> = ({ data }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const filteredData = data.filter(item => 
    Object.values(item).some(val => 
      String(val).toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = filteredData.slice(startIndex, startIndex + itemsPerPage);

  const columns = [
    { key: '질의ID', label: '질의ID' },
    { key: '접수일', label: '접수일' },
    { key: '회신기한', label: '회신기한' },
    { key: '국가', label: '국가' },
    { key: '대상체계', label: '대상체계' },
    { key: '질의유형', label: '질의유형' },
    { key: '담당부서', label: '담당부서' },
    { key: '처리상태', label: '처리상태' },
    { key: 'EL검토여부', label: 'EL검토' },
    { key: '소요일수', label: '소요(일)' },
    { key: '수정횟수', label: '수정(회)' },
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="text-lg font-bold text-slate-800">질의 데이터 상세</h3>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="검색어 입력..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-100">
            <tr>
              {columns.map(col => (
                <th key={col.key} className="px-4 py-3 whitespace-nowrap">{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedData.length > 0 ? (
              paginatedData.map((item, idx) => (
                <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-700">{item.질의ID}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDisplayDate(item.접수일)}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDisplayDate(item.회신기한)}</td>
                  <td className="px-4 py-3 text-slate-600">{item.국가}</td>
                  <td className="px-4 py-3 text-slate-600">{item.대상체계}</td>
                  <td className="px-4 py-3 text-slate-600">{item.질의유형}</td>
                  <td className="px-4 py-3 text-slate-600">{item.담당부서}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                      item.처리상태 === '회신완료' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                    }`}>
                      {item.처리상태}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{item.EL검토여부}</td>
                  <td className="px-4 py-3 text-slate-600">{item.소요일수}</td>
                  <td className="px-4 py-3 text-slate-600">{item.수정횟수}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-slate-400">
                  데이터가 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            전체 {filteredData.length}건 중 {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredData.length)}건 표시
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="p-1 rounded hover:bg-slate-200 disabled:opacity-30"
            >
              <ChevronsLeft size={16} />
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-1 rounded hover:bg-slate-200 disabled:opacity-30"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-xs font-medium px-2">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-1 rounded hover:bg-slate-200 disabled:opacity-30"
            >
              <ChevronRight size={16} />
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="p-1 rounded hover:bg-slate-200 disabled:opacity-30"
            >
              <ChevronsRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
