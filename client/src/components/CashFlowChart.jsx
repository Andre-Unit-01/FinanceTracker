import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney } from "../utils/formatting.js";
import { monthName } from "../utils/date.js";

function CashFlowChart({ data }) {
  // Chart components transform API numbers into labels for the display library; API state remains unchanged.
  const chartData = data.map((item) => ({
    ...item,
    monthLabel: monthName(item.year, item.month),
    income: Number(item.income || 0),
    expenses: Number(item.expenses || 0),
  }));
  const formatCompact = (value) =>
    value >= 1000000
      ? `$${(value / 1000000).toFixed(1)}m`
      : value >= 1000
        ? `$${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`
        : `$${Math.round(value)}`;
  return (
    <div
      className="cash-flow-chart"
      role="img"
      aria-label="Bar chart comparing monthly income and expenses"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
          barCategoryGap="28%"
        >
          <CartesianGrid
            vertical={false}
            stroke="#edf1ef"
            strokeDasharray="3 4"
          />
          <XAxis
            dataKey="monthLabel"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#909c96", fontSize: 10 }}
          />
          <YAxis
            tickFormatter={formatCompact}
            tickLine={false}
            axisLine={false}
            width={42}
            tick={{ fill: "#9ba79f", fontSize: 9 }}
          />
          <Tooltip
            formatter={(value, name) => [
              formatMoney(value),
              name === "income" ? "Income" : "Expenses",
            ]}
          />
          <Bar
            dataKey="income"
            name="Income"
            fill="#64b894"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="expenses"
            name="Expenses"
            fill="#f0bf8c"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default CashFlowChart;
