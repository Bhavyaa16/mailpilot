// Each bar is a share of all recipients. The groups overlap (an opened email was
// also sent), so a pie would count the same person more than once.
const ROWS = [
    ["Sent", "sent", "#338ced"],
    ["Opened", "opened", "#338ced"],
    ["Clicked", "clicked", "#338ced"],
    ["Failed", "failed", "#eb6263"]
];

function AnalyticsChart({ analytics }) {
    const total = analytics.totalRecipients;

    return (
        <div className="rounded-xl bg-slate-900 p-6">
            <h2 className="text-2xl font-semibold">Campaign Performance</h2>
            <p className="mb-6 mt-1 text-sm text-slate-400">Out of {total} recipients</p>
            <ul className="space-y-4">
                {ROWS.filter(([, key]) => analytics.tracked || !["opened", "clicked"].includes(key)).map(([name, key, color]) => {
                    const percent = total ? Math.round((analytics[key] / total) * 100) : 0;
                    return (
                        <li key={key} className="grid grid-cols-[5.5rem_1fr_6rem] items-center gap-3">
                            <span className="text-slate-300">{name}</span>
                            <span className="h-4 rounded-r bg-slate-800">
                                <span className="block h-full rounded-r" style={{ width: `${Math.min(percent, 100)}%`, backgroundColor: color }} />
                            </span>
                            <span className="text-right tabular-nums">
                                {analytics[key]} <span className="text-slate-400">({percent}%)</span>
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

export default AnalyticsChart;
