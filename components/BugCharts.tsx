
import React from 'react';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  Area,
  Bar,
  ComposedChart
} from 'recharts';
import { TrendDataPoint } from '../types';

interface Props {
  data: TrendDataPoint[];
}

const BugCharts: React.FC<Props> = ({ data }) => {
  if (data.length === 0) {
    return <div className="h-64 flex items-center justify-center text-slate-400 italic">暂无趋势数据</div>;
  }

  return (
    <div className="w-full h-[450px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorClosed" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.1}/>
              <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
          <XAxis 
            dataKey="date" 
            axisLine={false} 
            tickLine={false} 
            tick={{fontSize: 12, fill: '#94a3b8'}}
            minTickGap={30}
          />
          <YAxis 
            yAxisId="left"
            axisLine={false} 
            tickLine={false} 
            tick={{fontSize: 12, fill: '#94a3b8'}} 
          />
          <YAxis 
            yAxisId="right" 
            orientation="right" 
            axisLine={false} 
            tickLine={false} 
            tick={{fontSize: 12, fill: '#f59e0b'}} 
          />
          <Tooltip 
            contentStyle={{ 
              borderRadius: '12px', 
              border: 'none', 
              boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
              fontSize: '13px'
            }} 
          />
          <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
          
          {/* Incremental New Bugs (Bar) */}
          <Bar 
            yAxisId="right"
            name="本期新增 Bug"
            dataKey="newBugs" 
            fill="#f59e0b" 
            barSize={20}
            radius={[4, 4, 0, 0]}
            fillOpacity={0.6}
          />

          {/* Cumulative Trends (Areas) */}
          <Area 
            yAxisId="left"
            name="累计总数"
            type="monotone" 
            dataKey="total" 
            stroke="#6366f1" 
            strokeWidth={3}
            fillOpacity={1} 
            fill="url(#colorTotal)" 
          />
          <Area 
            yAxisId="left"
            name="累计已关闭"
            type="monotone" 
            dataKey="closed" 
            stroke="#10b981" 
            strokeWidth={3}
            fillOpacity={1} 
            fill="url(#colorClosed)" 
          />
          <Area 
            yAxisId="left"
            name="累计未关闭 (存量)"
            type="monotone" 
            dataKey="active" 
            stroke="#f43f5e" 
            strokeWidth={3}
            fillOpacity={1} 
            fill="url(#colorActive)" 
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

export default BugCharts;
