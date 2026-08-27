"use client";

import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend, AreaChart, Area,
} from "recharts";

const PALETTE = ["#b08d57", "#2c4a66", "#7b98b1", "#96743d", "#4a6d8c", "#d9c095", "#17293c"];

const axis = { fontSize: 11, fill: "#4a6d8c" };

const tooltipStyle = {
  borderRadius: 10,
  border: "1px solid #dde6ed",
  fontSize: 12,
  boxShadow: "0 8px 24px -12px rgba(11,22,34,.25)",
};

export function BarsChart({
  data, xKey, yKey, label, height = 260, money = false,
}: {
  data: Record<string, string | number>[];
  xKey: string; yKey: string; label: string; height?: number; money?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -14, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef3f7" vertical={false} />
        <XAxis dataKey={xKey} tick={axis} tickLine={false} axisLine={{ stroke: "#dde6ed" }} interval={0} angle={-18} textAnchor="end" height={54} />
        <YAxis tick={axis} tickLine={false} axisLine={false}
          tickFormatter={(v) => (money ? `${Math.round(Number(v) / 1000)}K` : String(v))} />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={((v: number) => [money ? `KES ${Number(v).toLocaleString()}` : v, label]) as never}
          cursor={{ fill: "rgba(176,141,87,.08)" }}
        />
        <Bar dataKey={yKey} name={label} radius={[5, 5, 0, 0]} fill="#b08d57" maxBarSize={46} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({
  data, height = 250,
}: {
  data: { name: string; value: number }[]; height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius="52%"
          outerRadius="80%"
          paddingAngle={2}
          stroke="#fff"
          strokeWidth={2}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
        <Legend
          verticalAlign="bottom"
          height={44}
          iconType="circle"
          iconSize={8}
          formatter={(v) => <span style={{ fontSize: 11, color: "#2c4a66" }}>{v}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function TrendChart({
  data, xKey, yKey, label, height = 250, money = true,
}: {
  data: Record<string, string | number>[];
  xKey: string; yKey: string; label: string; height?: number; money?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
        <defs>
          <linearGradient id="brassFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b08d57" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#b08d57" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef3f7" vertical={false} />
        <XAxis dataKey={xKey} tick={axis} tickLine={false} axisLine={{ stroke: "#dde6ed" }} />
        <YAxis tick={axis} tickLine={false} axisLine={false}
          tickFormatter={(v) => (money ? `${Math.round(Number(v) / 1000)}K` : String(v))} />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={((v: number) => [money ? `KES ${Number(v).toLocaleString()}` : v, label]) as never}
        />
        <Area type="monotone" dataKey={yKey} name={label} stroke="#b08d57" strokeWidth={2} fill="url(#brassFade)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
