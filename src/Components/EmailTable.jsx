import { Fragment, useEffect, useState } from "react";
import api from "../services/api";

const PAGE_SIZE = 10;
const label = (name) => name.replace("_", " ");

// 1 … 4 5 6 … 100
function pageNumbers(page, pages) {
    const shown = [1, page - 1, page, page + 1, pages].filter((n) => n >= 1 && n <= pages);
    const unique = [...new Set(shown)];
    return unique.flatMap((n, i) => (i && n - unique[i - 1] > 1 ? [`gap${n}`, n] : [n]));
}

function EmailTable({ colors, counts, reloadKey, onCorrected }) {
    const names = Object.keys(colors);
    const [picked, setPicked] = useState(names);
    const [page, setPage] = useState(1);
    const [list, setList] = useState({ emails: [], total: 0, pages: 0 });
    const [filterOpen, setFilterOpen] = useState(false);
    const [openId, setOpenId] = useState(null); // email whose preview is shown
    const [fixing, setFixing] = useState(null); // email being corrected
    const [error, setError] = useState("");

    const all = picked.length === names.length;
    const category = all ? undefined : picked.join(",");

    useEffect(() => {
        let current = true; // ignore a slow reply once the choice has changed
        api.get("/emails", { params: { category, page } })
            .then(({ data }) => {
                if (!current) return;
                setList(data);
                setError("");
            })
            .catch(() => { if (current) setError("Could not load your emails."); });
        return () => { current = false; };
    }, [category, page, reloadKey]);

    const goTo = (n) => {
        setPage(n);
        setOpenId(null);
        setFixing(null);
    };
    const pick = (next) => {
        setPicked(next);
        goTo(1);
    };
    const toggle = (name) =>
        pick(picked.includes(name) ? picked.filter((n) => n !== name) : [...picked, name]);

    const correct = async (id, name) => {
        setError("");
        try {
            const { data } = await api.patch(`/emails/${id}/category`, { category: name });
            setList((old) => ({
                ...old,
                emails: old.emails.map((e) => (e._id === id ? { ...e, ...data } : e))
            }));
            setFixing(null);
            onCorrected();
        } catch (e) {
            setError(e.response?.data?.message || "Could not save the correction.");
        }
    };

    const pageButton = "min-w-9 rounded-lg bg-slate-800 px-3 py-2 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40";

    return (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">
            <h2 className="mb-4 text-xl font-semibold">Classified Emails ({list.total})</h2>
            {error && <p role="alert" className="mb-3 text-sm text-rose-400">{error}</p>}

            <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full min-w-[640px] table-fixed text-left text-sm">
                    <thead className="bg-slate-800/70 text-slate-300">
                        <tr>
                            <th className="w-16 px-4 py-3 font-medium">No.</th>
                            <th className="w-44 px-4 py-3 font-medium">Date and time</th>
                            <th className="w-48 px-4 py-3 font-medium">
                                <button onClick={() => setFilterOpen(!filterOpen)} aria-expanded={filterOpen} className="hover:text-white">
                                    Category {!all && `(${picked.length})`} {filterOpen ? "▴" : "▾"}
                                </button>
                            </th>
                            <th className="px-4 py-3 font-medium">Subject</th>
                        </tr>
                        {filterOpen && (
                            <tr className="border-t border-slate-700">
                                <td colSpan={4} className="px-4 py-3">
                                    <div className="flex flex-wrap gap-x-5 gap-y-2">
                                        <label className="flex cursor-pointer items-center gap-2 font-medium text-white">
                                            <input type="checkbox" checked={all} onChange={() => pick(all ? [] : names)} />
                                            Select all
                                        </label>
                                        {names.map((name) => (
                                            <label key={name} className="flex cursor-pointer items-center gap-2">
                                                <input type="checkbox" checked={picked.includes(name)} onChange={() => toggle(name)} />
                                                {label(name)} ({counts?.[name] ?? 0})
                                            </label>
                                        ))}
                                    </div>
                                </td>
                            </tr>
                        )}
                    </thead>
                    <tbody>
                        {list.emails.map((email, i) => (
                            <Fragment key={email._id}>
                                <tr className="border-t border-slate-800 hover:bg-slate-800/40">
                                    <td className="px-4 py-3 text-slate-400">{(list.page - 1) * PAGE_SIZE + i + 1}</td>
                                    <td className="px-4 py-3 text-slate-400">
                                        {email.receivedAt && new Date(email.receivedAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="inline-flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors[email.category] }} />
                                            {label(email.category)}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <button
                                            onClick={() => { setOpenId(openId === email._id ? null : email._id); setFixing(null); }}
                                            aria-expanded={openId === email._id}
                                            className="block w-full truncate text-left text-white hover:underline"
                                        >
                                            {email.subject || "(no subject)"}
                                        </button>
                                    </td>
                                </tr>
                                {openId === email._id && (
                                    <tr className="bg-slate-950/60">
                                        <td colSpan={4} className="space-y-2 px-4 py-3 text-slate-300">
                                            <p className="break-words text-slate-400">From: {email.from}</p>
                                            <p className="break-words">{email.snippet}</p>
                                            {email.correctedAt && <p className="text-emerald-400">Category corrected by you</p>}
                                            {fixing === email._id ? (
                                                <span className="flex items-center gap-3">
                                                    <select autoFocus aria-label="Correct category" value="" onChange={(e) => correct(email._id, e.target.value)} className="rounded border border-slate-700 bg-slate-800 px-2 py-1">
                                                        <option value="" disabled>Choose the right one</option>
                                                        {names.filter((n) => n !== email.category).map((n) => <option key={n} value={n}>{label(n)}</option>)}
                                                    </select>
                                                    <button onClick={() => setFixing(null)} className="hover:underline">Cancel</button>
                                                </span>
                                            ) : (
                                                <button onClick={() => setFixing(email._id)} className="text-blue-400 hover:underline">Wrong category?</button>
                                            )}
                                        </td>
                                    </tr>
                                )}
                            </Fragment>
                        ))}
                        {!list.emails.length && (
                            <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">No emails to show.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {list.pages > 1 && (
                <nav aria-label="Pages" className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm">
                    <button disabled={page <= 1} onClick={() => goTo(page - 1)} className={pageButton}>Previous</button>
                    {pageNumbers(page, list.pages).map((n) => (typeof n === "string"
                        ? <span key={n} className="px-1 text-slate-500">…</span>
                        : <button key={n} onClick={() => goTo(n)} aria-current={n === page ? "page" : undefined} className={n === page ? "min-w-9 rounded-lg bg-blue-600 px-3 py-2" : pageButton}>{n}</button>
                    ))}
                    <button disabled={page >= list.pages} onClick={() => goTo(page + 1)} className={pageButton}>Next</button>
                </nav>
            )}
        </section>
    );
}

export default EmailTable;
