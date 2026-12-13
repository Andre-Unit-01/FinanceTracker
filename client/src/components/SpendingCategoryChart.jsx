import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney } from "../utils/formatting.js";

function SpendingCategoryChart({ data }) {
  const colors = ["#49a784", "#e8b078", "#8e81bd", "#6d9fc0", "#ce8585"];
  return (
    <div
      className="spending-chart"
      role="img"
      aria-label="Bar chart showing spending by category"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 2, right: 12, bottom: 2, left: 0 }}
        >
          <CartesianGrid
            horizontal={false}
            stroke="#edf1ef"
            strokeDasharray="3 4"
          />
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="category"
            width={94}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#66766e", fontSize: 10 }}
          />
          <Tooltip formatter={(value) => [formatMoney(value), "Spent"]} />
          <Bar dataKey="amount" radius={[0, 4, 4, 0]} barSize={16}>
            {data.map((item, index) => (
              <Cell
                key={item.categoryId}
                fill={colors[index % colors.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default SpendingCategoryChart;
