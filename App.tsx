
import React, { useState, useMemo, useRef } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { toPng } from 'html-to-image';
import { Layout, FileUp, Filter, BarChart3, Download, Github, CalendarDays, Loader2 } from 'lucide-react';
import { BugRecord, FilterState, PeriodType } from './types';
import { parseZenTaoCSV, calculateTrend, isBugClosed } from './utils/dataProcessors';
import BugCharts from './components/BugCharts';

const App: React.FC = () => {
  const [bugs, setBugs] = useState<BugRecord[]>([]);
  const [filters, setFilters] = useState<FilterState>({ modules: [], creators: [], period: 'day' });
  const [isExporting, setIsExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();
    
    if (fileName.endsWith('.csv')) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          const parsedBugs = parseZenTaoCSV(results.data);
          setBugs(parsedBugs);
        },
        error: (err) => {
          console.error("CSV Parsing Error:", err);
          alert("CSV 文件读取失败。");
        }
      });
    } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet);
        const parsedBugs = parseZenTaoCSV(json);
        setBugs(parsedBugs);
      };
      reader.readAsBinaryString(file);
    } else {
      alert("不支持的文件格式。请选择 CSV 或 Excel 文件。");
    }
  };

  const uniqueModules = useMemo(() => {
    return Array.from(new Set(bugs.map(b => b.module)))
      .filter((m): m is string => Boolean(m))
      .sort((a, b) => a.localeCompare(b, 'zh-CN'));
  }, [bugs]);

  const uniqueCreators = useMemo(() => {
    return Array.from(new Set(bugs.map(b => b.createdBy)))
      .filter((c): c is string => Boolean(c))
      .sort((a, b) => a.localeCompare(b, 'zh-CN'));
  }, [bugs]);

  const filteredBugs = useMemo(() => {
    return bugs.filter(bug => {
      const moduleMatch = filters.modules.length === 0 || filters.modules.includes(bug.module);
      const creatorMatch = filters.creators.length === 0 || filters.creators.includes(bug.createdBy);
      return moduleMatch && creatorMatch;
    });
  }, [bugs, filters]);

  const trendData = useMemo(() => calculateTrend(filteredBugs, filters.period), [filteredBugs, filters.period]);

  const closedCount = useMemo(() => filteredBugs.filter(isBugClosed).length, [filteredBugs]);
  const activeCount = useMemo(() => filteredBugs.length - closedCount, [filteredBugs, closedCount]);

  const exportHtmlReport = async () => {
    if (!reportRef.current) return;
    setIsExporting(true);

    try {
      const dataUrl = await toPng(reportRef.current, { backgroundColor: '#ffffff', quality: 1 });
      
      const htmlBlob = new Blob([`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Bug趋势分析报告 - ${new Date().toLocaleDateString()}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
            body { background: #f1f5f9; font-family: 'Inter', sans-serif; padding: 40px 20px; color: #1e293b; }
            .report-card { background: white; max-width: 1000px; margin: 0 auto; border-radius: 24px; box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1); overflow: hidden; }
            .header { background: #4f46e5; padding: 40px; color: white; }
            .content { padding: 40px; }
            .stat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 40px; }
            .stat-item { padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; }
            .chart-container { margin-top: 30px; border-radius: 16px; border: 1px solid #e2e8f0; padding: 20px; background: #fff; }
            .chart-img { width: 100%; height: auto; border-radius: 8px; }
          </style>
        </head>
        <body>
          <div class="report-card">
            <div class="header">
              <h1 class="text-3xl font-bold mb-2">缺陷趋势分析报告</h1>
              <div class="flex items-center gap-4 opacity-80 text-sm">
                <span>生成时间: ${new Date().toLocaleString()}</span>
                <span>统计周期: ${filters.period === 'day' ? '日' : filters.period === 'week' ? '周' : '月'}</span>
              </div>
            </div>
            <div class="content">
              <div class="stat-grid">
                <div class="stat-item bg-indigo-50 border-indigo-100">
                  <div class="text-indigo-600 font-semibold text-sm mb-1">缺陷总数</div>
                  <div class="text-3xl font-bold">${filteredBugs.length}</div>
                </div>
                <div class="stat-item bg-emerald-50 border-emerald-100">
                  <div class="text-emerald-600 font-semibold text-sm mb-1">已关闭</div>
                  <div class="text-3xl font-bold">${closedCount}</div>
                </div>
                <div class="stat-item bg-rose-50 border-rose-100">
                  <div class="text-rose-600 font-semibold text-sm mb-1">待处理</div>
                  <div class="text-3xl font-bold">${activeCount}</div>
                </div>
              </div>
              
              <div class="mb-6">
                <h2 class="text-xl font-bold mb-4">分析筛选条件</h2>
                <div class="flex gap-8 text-sm text-slate-600">
                  <div><span class="font-semibold">模块:</span> ${filters.modules.length ? filters.modules.join(', ') : '全部模块'}</div>
                  <div><span class="font-semibold">创建者:</span> ${filters.creators.length ? filters.creators.join(', ') : '全部人员'}</div>
                </div>
              </div>

              <div class="chart-container">
                <h3 class="font-bold mb-4 text-slate-700">缺陷变化趋势图 (累计与新增)</h3>
                <img src="${dataUrl}" class="chart-img" />
              </div>

              <div class="mt-12 pt-8 border-t border-slate-100 text-center text-slate-400 text-sm">
                报告由 ZenTao Bug Trend Analyzer 自动生成
              </div>
            </div>
          </div>
        </body>
        </html>
      `], { type: 'text/html' });
      
      const url = URL.createObjectURL(htmlBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Bug_Trend_Report_${new Date().toISOString().split('T')[0]}.html`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export failed:", err);
      alert("导出失败，请重试。");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <BarChart3 className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">ZenTao Bug Trends</h1>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all font-medium text-sm shadow-sm active:scale-95"
            >
              <FileUp size={18} />
              选择文件 (CSV/Excel)
            </button>
            <input 
              type="file" 
              accept=".csv,.xlsx,.xls" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              className="hidden" 
            />
            {bugs.length > 0 && (
              <button 
                onClick={exportHtmlReport}
                disabled={isExporting}
                className="flex items-center gap-2 px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg transition-all font-medium text-sm shadow-sm disabled:opacity-50"
              >
                {isExporting ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                {isExporting ? '生成中...' : '导出报告网页'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 lg:p-8">
        {bugs.length === 0 ? (
          <div className="h-[60vh] flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-3xl bg-white/50 backdrop-blur-sm">
            <Layout size={64} strokeWidth={1} className="mb-4 opacity-20" />
            <p className="text-lg">请点击上方按钮导入从禅道导出的 Bug 列表 (CSV 或 Excel 格式)</p>
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatCard 
                title="Bug 总数量" 
                value={filteredBugs.length} 
                color="indigo" 
                subText={`共分析了 ${bugs.length} 条记录`} 
              />
              <StatCard 
                title="已关闭 Bug" 
                value={closedCount} 
                color="emerald" 
                subText={`${((closedCount / Math.max(1, filteredBugs.length)) * 100).toFixed(1)}% 关闭率`}
              />
              <StatCard 
                title="待处理 Bug" 
                value={activeCount} 
                color="rose" 
                subText="当前处于激活/指派状态"
              />
            </div>

            {/* Filters & Period Switch */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-6">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1 space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1">
                    <Filter size={12} /> 所属模块
                  </label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    onChange={(e) => {
                      const val = e.target.value;
                      setFilters(prev => ({ ...prev, modules: val ? [val] : [] }));
                    }}
                  >
                    <option value="">全部模块</option>
                    {uniqueModules.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div className="flex-1 space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1">
                    <Github size={12} /> 由谁创建
                  </label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    onChange={(e) => {
                      const val = e.target.value;
                      setFilters(prev => ({ ...prev, creators: val ? [val] : [] }));
                    }}
                  >
                    <option value="">全部人员</option>
                    {uniqueCreators.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              {/* Period Selector */}
              <div className="pt-4 border-t flex flex-col md:flex-row items-center justify-between gap-4">
                 <label className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1">
                  <CalendarDays size={12} /> 统计周期
                </label>
                <div className="inline-flex p-1 bg-slate-100 rounded-xl">
                  {(['day', 'week', 'month'] as PeriodType[]).map((p) => (
                    <button
                      key={p}
                      onClick={() => setFilters(prev => ({ ...prev, period: p }))}
                      className={`px-6 py-1.5 text-xs font-bold rounded-lg transition-all capitalize ${
                        filters.period === p 
                          ? 'bg-white text-indigo-600 shadow-sm' 
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {p === 'day' ? '日' : p === 'week' ? '周' : '月'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Main Trend Chart Container */}
            <div ref={reportRef} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 min-h-[500px]">
              <div className="mb-6 flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">缺陷趋势与增量分析</h2>
                  <p className="text-sm text-slate-500">累计趋势与各周期新增量 (周期: {filters.period === 'day' ? '日' : filters.period === 'week' ? '周' : '月'})</p>
                </div>
              </div>
              <BugCharts data={trendData} />
            </div>
          </div>
        )}
      </main>

      <footer className="py-8 text-center text-slate-400 text-sm border-t bg-white">
        ZenTao Bug Trend Analyzer &copy; {new Date().getFullYear()} • 专业的缺陷趋势洞察工具
      </footer>
    </div>
  );
};

const StatCard: React.FC<{ title: string; value: number; color: 'indigo' | 'emerald' | 'rose'; subText: string }> = ({ title, value, color, subText }) => {
  const colors = {
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100'
  };

  return (
    <div className={`p-6 rounded-2xl border ${colors[color]} shadow-sm transition-transform hover:scale-[1.02] duration-300`}>
      <div className="text-sm font-semibold opacity-80 mb-1">{title}</div>
      <div className="text-4xl font-bold mb-2 tracking-tight">{value.toLocaleString()}</div>
      <div className="text-xs opacity-60 font-medium">{subText}</div>
    </div>
  );
};

export default App;
