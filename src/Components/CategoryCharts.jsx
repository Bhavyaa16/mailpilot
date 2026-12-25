import { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

const label = (name) => name.replace("_", " ");

function CategoryCharts({ colors, counts }) {
    const [active, setActive] = useState(null); // category under the mouse, in either chart

    // The pie keeps a fixed order so that neighbouring colours are easy to tell apart.
    const slices = Object.keys(colors)
        .map((name) => ({ name, value: counts[name] ?? 0 }))
        .filter((s) => s.value > 0);
    const bars = [...slices].sort((a, b) => b.value - a.value);
    const total = slices.reduce((sum, s) => sum + s.value, 0);
    if (!total) return null;

    const share = (value) => {
        const percent = (value / total) * 100;
        return percent < 1 ? "<1%" : `${Math.round(percent)}%`;
    };
    const dim = (name) => (active && active !== name ? 0.3 : 1);

    return (
        <div className="mt-6 grid items-center gap-8 lg:grid-cols-2">
            <div className="h-72" role="img" aria-label="Pie chart of emails by category. The bars beside it give the same numbers.">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={slices} dataKey="value" nameKey="name" outerRadius="95%" stroke="#0c1223" strokeWidth={2}
                            onMouseEnter={(slice) => setActive(slice.name)} onMouseLeave={() => setActive(null)}>
                            {slices.map(({ name }) => <Cell key={name} fill={colors[name]} fillOpacity={dim(name)} />)}
                        </Pie>
                        <Tooltip
                            formatter={(value, name) => [`${value} emails (${share(value)})`, label(name)]}
                            contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8 }}
                            itemStyle={{ color: "#f1f5f9" }}
                        />
                    </PieChart>
                </ResponsiveContainer>
            </div>

            <ul aria-label="Emails by category" className="space-y-1 text-sm">
                {bars.map(({ name, value }) => (
                    <li key={name} onMouseEnter={() => setActive(name)} onMouseLeave={() => setActive(null)}
                        className="grid grid-cols-[6.5rem_1fr_5.5rem] items-center gap-3 py-1.5" style={{ opacity: dim(name) }}>
                        <span className="text-slate-300">{label(name)}</span>
                        <span className="h-4">
                            <span className="block h-full rounded-r" style={{ width: `${(value / bars[0].value) * 100}%`, minWidth: 3, backgroundColor: colors[name] }} />
                        </span>
                        <span className="text-right tabular-nums text-white">
                            {value} <span className="text-slate-400">({share(value)})</span>
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default CategoryCharts;
