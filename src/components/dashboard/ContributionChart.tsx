import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { ContributionData } from '@/types';
import { CHART_COLORS } from '@/utils/contribution';
import Card, { CardHeader, CardTitle, CardContent } from '@/components/ui/Card';

interface ContributionChartProps {
  data: ContributionData[];
}

export default function ContributionChart({ data }: ContributionChartProps) {
  if (!data || data.length === 0) {
    return (
      <Card glass className="h-full">
        <CardHeader>
          <CardTitle>Biểu đồ đóng góp</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center h-64 text-text-muted">
          <p>Chưa có dữ liệu đóng góp.</p>
          <p className="text-sm mt-2">Dữ liệu sẽ hiển thị khi có công việc được cập nhật tiến độ.</p>
        </CardContent>
      </Card>
    );
  }

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-bg-secondary border border-border p-3 rounded-xl shadow-xl">
          <p className="font-medium text-text-primary mb-1">{data.name}</p>
          <p className="text-sm text-text-secondary">
            Đóng góp: <span className="font-bold text-accent-primary">{data.percentage}%</span>
          </p>
          <p className="text-xs text-text-muted mt-1">
            Tiến độ TB: {data.avg_progress}% • Hoàn thành: {data.tasks_done}/{data.tasks_count}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <Card glass className="h-full">
      <CardHeader>
        <CardTitle>Biểu đồ đóng góp</CardTitle>
      </CardHeader>
      <CardContent className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="45%"
              innerRadius={70}
              outerRadius={100}
              paddingAngle={5}
              dataKey="percentage"
              stroke="none"
              animationBegin={0}
              animationDuration={800}
            >
              {data.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                  className="hover:opacity-80 transition-opacity outline-none"
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend 
              verticalAlign="bottom" 
              height={36}
              iconType="circle"
              formatter={(value, entry, index) => (
                <span className="text-text-secondary text-sm ml-1">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
