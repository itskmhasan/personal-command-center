"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyCashFlowPoint } from "@/features/dashboard/queries";

interface CashFlowChartProps {
  data: MonthlyCashFlowPoint[];
  incomeLabel: string;
  expenseLabel: string;
}

export function CashFlowChart({ data, incomeLabel, expenseLabel }: CashFlowChartProps) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2B3441" vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fill: "#9BA6B5", fontSize: 12 }}
            axisLine={{ stroke: "#2B3441" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#9BA6B5", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(139, 124, 246, 0.08)" }}
            contentStyle={{
              backgroundColor: "#1E2531",
              border: "1px solid #2B3441",
              borderRadius: "10px",
              color: "#F5F6FA",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="income" name={incomeLabel} fill="#22C55E" radius={[4, 4, 0, 0]} />
          <Bar dataKey="expense" name={expenseLabel} fill="#EF4444" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
