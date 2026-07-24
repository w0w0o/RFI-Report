import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  Copy, 
  Printer, 
  Loader2, 
  CheckCircle, 
  AlertCircle,
  X
} from 'lucide-react';
import { RFIData, DashboardStats, DateRange } from '../types';
import { formatDisplayDate } from '../utils';
import { format, differenceInDays } from 'date-fns';

interface WeeklyReportProps {
  data: RFIData[];
  stats: DashboardStats;
  dateRange: DateRange;
}

export const WeeklyReport: React.FC<WeeklyReportProps> = ({ data, stats, dateRange }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const TODAY = new Date('2026-07-23');

  const reportData = useMemo(() => {
    if (data.length === 0) return null;

    // 1. Country Analysis (Top 3)
    const countryCounts = data.reduce((acc: Record<string, number>, item) => {
      const c = item.국가 || '기타';
      acc[c] = (acc[c] || 0) + 1;
      return acc;
    }, {});
    const topCountries = Object.entries(countryCounts)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .slice(0, 3)
      .map(([name, count]) => ({
        name,
        count: count as number,
        percentage: ((count as number) / data.length) * 100
      }));

    // 2. Overdue count
    const overdueCount = data.filter(item => {
      if (item.처리상태 === '회신완료') return false;
      const deadline = typeof item.회신기한 === 'string' ? new Date(item.회신기한) : item.회신기한;
      return deadline && !isNaN(deadline.getTime()) && deadline < TODAY;
    }).length;

    // 3. System Analysis (Top 5)
    const systemCounts = data.reduce((acc: Record<string, number>, item) => {
      const s = item.대상체계 || '미분류';
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    }, {});
    const topSystems = Object.entries(systemCounts)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .slice(0, 5)
      .map(([name, count]) => ({
        name,
        count: count as number,
        percentage: ((count as number) / data.length) * 100
      }));

    // 4. EL Status
    const elPendingCount = data.filter(item => 
      item.EL검토여부 === 'Y' && item.처리상태 !== '회신완료'
    ).length;

    // 5. Security Status
    const securityCounts = data.reduce((acc: Record<string, number>, item) => {
      const s = item.보안등급 || '기타';
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    }, {});

    // 6. Insights
    const insights: string[] = [];
    if (stats.pendingWithin3Days / data.length >= 0.15) {
      insights.push('회신기한이 임박한 질의가 다수 존재하므로 우선 대응이 필요합니다.');
    }
    if (stats.avgLeadTime >= 7) {
      insights.push('평균 처리기간이 증가하고 있어 처리 효율 점검이 필요합니다.');
    }
    if (topCountries.length > 0 && topCountries[0].percentage >= 40) {
      insights.push(`${topCountries[0].name} 국가의 질의가 집중되고 있습니다.`);
    }
    if (topSystems.length > 0 && topSystems[0].percentage >= 35) {
      insights.push(`${topSystems[0].name} 체계 관련 질의가 집중되고 있습니다.`);
    }
    if (overdueCount > 0) {
      insights.push('미회신 질의 중 기한이 초과된 건에 대한 관리가 시급합니다.');
    }
    if (insights.length === 0) {
      insights.push('전반적인 대응 현황이 안정적으로 유지되고 있습니다.');
    }

    // 7. Conclusion
    const conclusion = `이번 기간에는 총 ${data.length}건의 해외 기술질의가 접수되었으며 회신 완료율은 ${stats.completionRate.toFixed(1)}%를 기록하였다. ` +
      `질의는 ${topCountries.map(c => c.name).join(', ')} 등에 집중되었으며 ${topSystems[0]?.name || '주요'} 체계 관련 문의 비중이 높게 나타났다. ` +
      `${overdueCount > 0 ? '기한이 초과된 미회신 질의가 존재하여 우선적인 대응이 필요하다.' : '전체적으로 일정이 양호하게 관리되고 있다.'}`;

    return {
      topCountries,
      overdueCount,
      topSystems,
      elPendingCount,
      securityCounts,
      insights,
      conclusion
    };
  }, [data, stats, TODAY]);

  const handleGenerate = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      setShowReport(true);
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    }, 1500);
  };

  const copyReport = async () => {
    if (!reportData) return;
    
    let text = `주간 RFI 대응 현황 보고서\n`;
    text += `분석기간: ${dateRange.start || '-'} ~ ${dateRange.end || '-'}\n`;
    text += `작성일: ${format(TODAY, 'yyyy-MM-dd')}\n\n`;
    
    text += `[핵심 지표 요약]\n`;
    text += `- 전체 질의 건수: ${stats.totalCount}건\n`;
    text += `- 회신 완료율: ${stats.completionRate.toFixed(1)}%\n`;
    text += `- 평균 소요일수: ${stats.avgLeadTime.toFixed(1)}일\n`;
    text += `- 기한임박 건수: ${stats.pendingWithin3Days}건\n\n`;
    
    text += `[국가별 질의 분석]\n`;
    reportData.topCountries.forEach((c, i) => {
      text += `${i+1}. ${c.name}: ${c.count}건 (${c.percentage.toFixed(1)}%)\n`;
    });
    text += `\n`;
    
    text += `[주요 확인 사항]\n`;
    reportData.insights.forEach(insight => {
      text += `• ${insight}\n`;
    });
    text += `\n`;
    
    text += `[종합 요약]\n`;
    text += reportData.conclusion;

    try {
      await navigator.clipboard.writeText(text);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      // Fallback
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      } catch (e) {
        alert("복사에 실패했습니다.");
      }
      document.body.removeChild(textArea);
    }
  };

  const printReport = () => {
    if (!reportData) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const reportHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>RFI 주간 보고서 출력</title>
        <style>
          @page { size: A4 portrait; margin: 15mm; }
          body { font-family: 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
          .container { max-width: 800px; margin: 0 auto; padding: 40px; background: white; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0B3A82; padding-bottom: 20px; margin-bottom: 30px; }
          .title { font-size: 28px; font-weight: bold; color: #0B3A82; margin: 0; }
          .meta { font-size: 12px; color: #666; text-align: right; }
          h2 { font-size: 18px; color: #0B3A82; border-left: 4px solid #0B3A82; padding-left: 10px; margin: 30px 0 15px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
          th { background: #0B3A82; color: white; padding: 10px; border: 1px solid #ddd; text-align: center; }
          td { padding: 10px; border: 1px solid #ddd; text-align: center; }
          tr:nth-child(even) { background: #F8F9FA; }
          .kpi-grid { display: grid; grid-template-cols: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
          .kpi-card { border: 1px solid #ddd; padding: 15px; text-align: center; border-radius: 4px; }
          .kpi-label { font-size: 11px; color: #666; margin-bottom: 5px; }
          .kpi-value { font-size: 18px; font-weight: bold; color: #333; }
          .insights { background: #F1F5F9; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
          .insights ul { margin: 0; padding-left: 20px; }
          .conclusion { font-size: 15px; font-weight: 500; color: #333; line-height: 1.8; background: #F8FAFC; padding: 20px; border-radius: 8px; border: 1px solid #E2E8F0; }
          .print-btn-container { position: fixed; top: 20px; right: 20px; }
          .print-btn { background: #0B3A82; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-weight: bold; }
          @media print {
            .print-btn-container { display: none; }
            body { margin: 0; padding: 0; }
            .container { padding: 0; width: 100%; max-width: none; }
            tr { page-break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <div class="print-btn-container">
          <button class="print-btn" onclick="window.print()">인쇄하기 / PDF 저장</button>
        </div>
        <div class="container">
          <div class="header">
            <h1 class="title">주간 RFI 대응 현황 보고서</h1>
            <div class="meta">
              <div>분석기간: ${dateRange.start || '-'} ~ ${dateRange.end || '-'}</div>
              <div>작성일: ${format(TODAY, 'yyyy-MM-dd')}</div>
            </div>
          </div>

          <h2>1. 핵심 지표 요약</h2>
          <div class="kpi-grid">
            <div class="kpi-card"><div class="kpi-label">전체 질의</div><div class="kpi-value">${stats.totalCount}건</div></div>
            <div class="kpi-card"><div class="kpi-label">회신 완료율</div><div class="kpi-value">${stats.completionRate.toFixed(1)}%</div></div>
            <div class="kpi-card"><div class="kpi-label">평균 소요일</div><div class="kpi-value">${stats.avgLeadTime.toFixed(1)}일</div></div>
            <div class="kpi-card"><div class="kpi-label">기한임박</div><div class="kpi-value">${stats.pendingWithin3Days}건</div></div>
          </div>

          <h2>2. 국가별 질의 분석</h2>
          <table>
            <thead>
              <tr><th>순위</th><th>국가</th><th>질의건수</th><th>비율(%)</th></tr>
            </thead>
            <tbody>
              ${reportData.topCountries.map((c, i) => `
                <tr><td>${i+1}</td><td>${c.name}</td><td>${c.count}</td><td>${c.percentage.toFixed(1)}%</td></tr>
              `).join('')}
            </tbody>
          </table>

          <h2>3. 처리 현황 및 지연 현황</h2>
          <table>
            <thead>
              <tr><th>항목</th><th>수치</th></tr>
            </thead>
            <tbody>
              <tr><td>회신 완료율</td><td>${stats.completionRate.toFixed(1)}%</td></tr>
              <tr><td>평균 소요일수</td><td>${stats.avgLeadTime.toFixed(1)}일</td></tr>
              <tr><td>기한임박 건수</td><td>${stats.pendingWithin3Days}건</td></tr>
              <tr><td>기한 초과 미회신 건수</td><td>${reportData.overdueCount}건</td></tr>
            </tbody>
          </table>

          <h2>4. 대상체계별 질의 상위 5개</h2>
          <table>
            <thead>
              <tr><th>순위</th><th>대상체계</th><th>질의건수</th><th>비율(%)</th></tr>
            </thead>
            <tbody>
              ${reportData.topSystems.map((s, i) => `
                <tr><td>${i+1}</td><td>${s.name}</td><td>${s.count}</td><td>${s.percentage.toFixed(1)}%</td></tr>
              `).join('')}
            </tbody>
          </table>

          <h2>5. EL · 보안 검토 현황</h2>
          <table>
            <thead>
              <tr><th>구분</th><th>항목</th><th>건수</th></tr>
            </thead>
            <tbody>
              <tr><td rowspan="2">EL검토</td><td>EL검토 대상</td><td>${stats.elReviewCount}건</td></tr>
              <tr><td>EL검토 대기</td><td>${reportData.elPendingCount}건</td></tr>
              ${Object.entries(reportData.securityCounts).map(([level, count], i) => `
                <tr>${i === 0 ? `<td rowspan="${Object.keys(reportData.securityCounts).length}">보안등급</td>` : ''}<td>${level}</td><td>${count}건</td></tr>
              `).join('')}
            </tbody>
          </table>

          <h2>6. 주요 확인 사항</h2>
          <div class="insights">
            <ul>
              ${reportData.insights.map(insight => `<li>${insight}</li>`).join('')}
            </ul>
          </div>

          <h2>7. 종합 요약</h2>
          <div class="conclusion">
            ${reportData.conclusion}
          </div>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(reportHtml);
    printWindow.document.close();
  };

  return (
    <div className="mt-12 mb-12 border-t border-slate-200 pt-12">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-slate-800 mb-2">주간 RFI 대응 현황 보고서</h2>
        <p className="text-slate-500 text-sm">현재 필터링된 데이터를 기준으로 전문적인 주간 보고서를 생성합니다.</p>
      </div>

      {!showReport ? (
        <div className="flex justify-center">
          <button
            onClick={handleGenerate}
            disabled={isGenerating || data.length === 0}
            className="group relative px-8 py-4 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold shadow-lg shadow-slate-200 transition-all flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGenerating ? (
              <>
                <Loader2 className="animate-spin" size={20} /> 보고서 생성 중...
              </>
            ) : (
              <>
                <FileText size={20} className="group-hover:scale-110 transition-transform" /> 주간 보고서 생성
              </>
            )}
          </button>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden max-w-4xl mx-auto"
        >
          {/* Actions Bar */}
          <div className="bg-slate-50 p-4 border-b border-slate-100 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-[10px] font-bold">REPORT PREVIEW</span>
              <span className="text-xs text-slate-500 font-medium">{dateRange.start} ~ {dateRange.end}</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={copyReport}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all"
              >
                {copySuccess ? (
                  <><CheckCircle size={16} className="text-green-500" /> 복사 완료</>
                ) : (
                  <><Copy size={16} /> 텍스트 복사</>
                )}
              </button>
              <button
                onClick={printReport}
                className="flex items-center gap-2 px-4 py-2 bg-[#0B3A82] text-white rounded-lg text-sm font-bold hover:bg-[#1565C0] transition-all shadow-md shadow-blue-900/10"
              >
                <Printer size={16} /> 인쇄 / PDF
              </button>
              <button
                onClick={() => setShowReport(false)}
                className="p-2 text-slate-400 hover:text-red-500 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Report Content (Preview) */}
          <div className="p-10 font-sans leading-relaxed text-slate-800 overflow-y-auto max-h-[600px] scrollbar-thin scrollbar-thumb-slate-200">
            <div className="flex justify-between items-start border-b-2 border-[#0B3A82] pb-6 mb-8">
              <h3 className="text-3xl font-bold text-[#0B3A82]">주간 RFI 대응 현황 보고서</h3>
              <div className="text-right text-xs text-slate-400 space-y-1">
                <p>분석기간: {dateRange.start} ~ {dateRange.end}</p>
                <p>작성일: {format(TODAY, 'yyyy-MM-dd')}</p>
              </div>
            </div>

            {reportData && (
              <div className="space-y-10">
                <section>
                  <h4 className="text-lg font-bold text-[#0B3A82] border-l-4 border-[#0B3A82] pl-3 mb-4">1. 핵심 지표 요약</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { label: '전체 질의 건수', value: `${stats.totalCount}건` },
                      { label: '회신 완료율', value: `${stats.completionRate.toFixed(1)}%` },
                      { label: '평균 소요일수', value: `${stats.avgLeadTime.toFixed(1)}일` },
                      { label: '기한임박 건수', value: `${stats.pendingWithin3Days}건` },
                    ].map((item, idx) => (
                      <div key={idx} className="bg-slate-50 p-4 rounded-lg text-center border border-slate-100">
                        <p className="text-[10px] text-slate-500 font-bold mb-1">{item.label}</p>
                        <p className="text-xl font-bold text-slate-800">{item.value}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h4 className="text-lg font-bold text-[#0B3A82] border-l-4 border-[#0B3A82] pl-3 mb-4">2. 국가별 질의 분석</h4>
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-[#0B3A82] text-white">
                        <th className="border border-slate-200 p-2">순위</th>
                        <th className="border border-slate-200 p-2">국가</th>
                        <th className="border border-slate-200 p-2">질의건수</th>
                        <th className="border border-slate-200 p-2">비율(%)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.topCountries.map((c, i) => (
                        <tr key={i} className={i % 2 === 1 ? 'bg-slate-50' : ''}>
                          <td className="border border-slate-200 p-2 text-center">{i + 1}</td>
                          <td className="border border-slate-200 p-2 text-center font-medium">{c.name}</td>
                          <td className="border border-slate-200 p-2 text-center">{c.count}건</td>
                          <td className="border border-slate-200 p-2 text-center">{c.percentage.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                <section>
                  <h4 className="text-lg font-bold text-[#0B3A82] border-l-4 border-[#0B3A82] pl-3 mb-4">3. 주요 확인 사항</h4>
                  <div className="bg-blue-50 border border-blue-100 p-6 rounded-xl space-y-2">
                    {reportData.insights.map((insight, idx) => (
                      <div key={idx} className="flex gap-3 text-sm text-blue-900 font-medium">
                        <span className="text-blue-400 mt-0.5">•</span>
                        <p>{insight}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h4 className="text-lg font-bold text-[#0B3A82] border-l-4 border-[#0B3A82] pl-3 mb-4">4. 종합 요약</h4>
                  <div className="bg-slate-800 text-slate-100 p-6 rounded-xl text-sm leading-relaxed font-medium shadow-inner">
                    {reportData.conclusion}
                  </div>
                </section>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};
