import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer,
    Legend
} from "recharts";

function AnalyticsChart({ analytics }) {

    const data = [
        {
            name: "Opened",
            value: analytics.opened
        },
        {
            name: "Delivered",
            value: analytics.delivered
        },
        {
            name: "Clicked",
            value: analytics.clicked
        },
        {
            name: "Bounced",
            value: analytics.bounced
        }
    ];

    const COLORS = [
        "#3B82F6",
        "#22C55E",
        "#EAB308",
        "#EF4444"
    ];

    return (

        <div className="bg-slate-900 rounded-xl p-6">

            <h2 className="text-2xl font-semibold mb-6">

                Campaign Performance

            </h2>

            <ResponsiveContainer
                width="100%"
                height={350}
            >

                <PieChart>

                    <Pie
                        data={data}
                        dataKey="value"
                        nameKey="name"
                        outerRadius={120}
                        label
                    >

                        {data.map((entry, index) => (

                            <Cell
                                key={index}
                                fill={COLORS[index]}
                            />

                        ))}

                    </Pie>

                    <Tooltip />

                    <Legend />

                </PieChart>

            </ResponsiveContainer>

        </div>

    );

}

export default AnalyticsChart;