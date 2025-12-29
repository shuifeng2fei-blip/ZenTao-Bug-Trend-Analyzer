
import { BugRecord, TrendDataPoint, PeriodType } from '../types';

/**
 * 判断 Bug 是否属于已关闭状态
 * 兼容中文“已关闭”、英文“Closed”以及禅道内部状态码“s9”
 */
export const isBugClosed = (bug: BugRecord): boolean => {
  const s = (bug.status || '').toLowerCase();
  return s.includes('关闭') || s.includes('closed') || s.includes('s9') || s.includes('resolved');
};

export const parseZenTaoCSV = (data: any[]): BugRecord[] => {
  return data.map(row => {
    // 兼容多种可能的表头名称
    const createdDate = row['创建日期'] || row['创建时间'] || row['Opened Date'] || '';
    const closedDate = row['关闭日期'] || row['关闭时间'] || row['Closed Date'] || '';
    
    return {
      id: row['Bug编号'] || row['ID'] || '',
      product: row['所属产品'] || row['Product'] || '',
      module: row['所属模块'] || row['Module'] || '',
      project: row['所属项目'] || row['Project'] || '',
      title: row['Bug标题'] || row['Title'] || '',
      severity: row['严重程度'] || row['Severity'] || '',
      priority: row['优先级'] || row['Priority'] || '',
      type: row['Bug类型'] || row['Type'] || '',
      status: row['Bug状态'] || row['Status'] || '',
      createdBy: row['由谁创建'] || row['OpenedBy'] || '',
      createdDate: createdDate,
      closedBy: row['由谁关闭'] || row['ClosedBy'] || '',
      closedDate: closedDate,
      assignedTo: row['指派给'] || row['AssignedTo'] || '',
    };
  }).filter(bug => bug.id && bug.createdDate);
};

const getPeriodKey = (dateStr: string, period: PeriodType): string => {
  if (!dateStr || dateStr.startsWith('0000-00-00')) return '';
  const date = new Date(dateStr.split(' ')[0]);
  if (isNaN(date.getTime())) return '';

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');

  if (period === 'day') return `${y}-${m}-${d}`;
  if (period === 'month') return `${y}-${m}`;
  if (period === 'week') {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
    const weekNum = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
    return `${y}-W${String(weekNum).padStart(2, '0')}`;
  }
  return `${y}-${m}-${d}`;
};

export const calculateTrend = (bugs: BugRecord[], period: PeriodType): TrendDataPoint[] => {
  if (bugs.length === 0) return [];

  const dateMap: Record<string, { opened: number; closed: number }> = {};
  
  bugs.forEach(bug => {
    // 处理开启
    const cKey = getPeriodKey(bug.createdDate, period);
    if (cKey) {
      if (!dateMap[cKey]) dateMap[cKey] = { opened: 0, closed: 0 };
      dateMap[cKey].opened++;
    }

    // 处理关闭：如果状态是已关闭，必须在时间轴上体现
    if (isBugClosed(bug)) {
      let clDate = bug.closedDate;
      // 如果已关闭但没有关闭日期，或者日期非法，则回退到创建日期
      // 这样能确保“待处理”Bug的存量计算与状态统计保持一致
      if (!clDate || clDate.startsWith('0000-00-00')) {
        clDate = bug.createdDate;
      }
      
      const clKey = getPeriodKey(clDate, period);
      if (clKey) {
        if (!dateMap[clKey]) dateMap[clKey] = { opened: 0, closed: 0 };
        dateMap[clKey].closed++;
      }
    }
  });

  const sortedKeys = Object.keys(dateMap).sort();
  let cumulativeOpened = 0;
  let cumulativeClosed = 0;

  return sortedKeys.map(key => {
    const periodOpened = dateMap[key].opened;
    const periodClosed = dateMap[key].closed;
    
    cumulativeOpened += periodOpened;
    cumulativeClosed += periodClosed;
    
    return {
      date: key,
      total: cumulativeOpened,
      closed: cumulativeClosed,
      active: cumulativeOpened - cumulativeClosed,
      newBugs: periodOpened
    };
  });
};
