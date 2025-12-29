
export interface BugRecord {
  id: string;
  product: string;
  module: string;
  project: string;
  title: string;
  severity: string;
  priority: string;
  type: string;
  status: string;
  createdBy: string;
  createdDate: string;
  closedBy: string;
  closedDate: string;
  assignedTo: string;
}

export interface TrendDataPoint {
  date: string;
  total: number;
  closed: number;
  active: number;
  newBugs: number;
}

export type PeriodType = 'day' | 'week' | 'month';

export interface FilterState {
  modules: string[];
  creators: string[];
  period: PeriodType;
}
