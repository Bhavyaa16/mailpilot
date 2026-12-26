const COLORS = {
    Clicked: "text-emerald-400",
    Opened: "text-blue-400",
    Failed: "text-rose-400",
    Bounced: "text-rose-400"
};

function RecipientList({ recipients }) {
    return (
        <section className="mt-10 rounded-xl bg-slate-900 p-6">
            <h2 className="mb-4 text-2xl font-semibold">Recipients ({recipients.length})</h2>
            <div tabIndex={0} role="region" aria-label="Recipient list" className="max-h-96 overflow-auto rounded-xl border border-slate-800">
                <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="sticky top-0 bg-slate-800 text-slate-300">
                        <tr>
                            {["No.", "Name", "Email", "Status", "Sent at"].map((name) => (
                                <th key={name} className="px-4 py-3 font-medium">{name}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {recipients.map(({ _id, name, email, status, sentAt }, i) => (
                            <tr key={_id} className="border-t border-slate-800">
                                <td className="px-4 py-3 text-slate-400">{i + 1}</td>
                                <td className="px-4 py-3">{name || "–"}</td>
                                <td className="px-4 py-3">{email}</td>
                                <td className={`px-4 py-3 ${COLORS[status] ?? "text-slate-300"}`}>
                                    {status === "Pending" ? "Not sent yet" : status}
                                </td>
                                <td className="px-4 py-3 text-slate-400">
                                    {sentAt ? new Date(sentAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" }) : "–"}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

export default RecipientList;
