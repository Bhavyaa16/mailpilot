import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

// icon, step, the one line everyone sees, extra detail, and what "Show me" points at
const STEPS = [
    ["🔗", "Connect", "Sign in with Google.",
        ["MailPilot reads your emails to sort them. It can't change or delete them.", "It can only send email if you allow it, for campaigns."]],
    ["📥", "Scan", "Pick how many of your newest emails to see, then press Scan.",
        ["Gmail allows about 300 new emails a minute.", "Emails you already scanned are not downloaded again."], ["/dashboard", "scan"]],
    ["📊", "Explore", "See what fills your inbox.",
        ["Click Category to filter the list.", "Press Read to open the whole email."], ["/dashboard", "charts"]],
    ["✏️", "Correct", "Wrong category? Change it.",
        ["Open the email and click Wrong category?", "Your choice is kept."], ["/dashboard", "table"]],
    ["📣", "Send", "Email a list of people.",
        ["Emails go out from your own Gmail. Google asks your permission the first time.", "Upload a CSV or Excel file with name and email columns.", "Write {{name}} where each person's name should go.", "Nothing is sent until you press Send in Campaigns."], ["/campaigns/new", "campaign"]]
];
const CATEGORIES = [
    ["updates", "orders, bills, bank notices and security alerts"],
    ["promotions", "offers, newsletters and adverts"],
    ["social media", "notifications from social apps"],
    ["job", "job alerts, applications and interviews"],
    ["verify code", "login codes and email confirmations"],
    ["personal", "messages written to you by a person"],
    ["forum", "group discussions and mailing lists"],
    ["spam", "scams and unwanted emails"]
];

// Items share a name, so opening one closes the others.
const Item = ({ icon, title, line, children }) => (
    <details name="guide" className="group rounded-xl border border-slate-800 bg-slate-950/50">
        <summary className="flex cursor-pointer list-none items-center gap-4 rounded-xl p-4 hover:bg-slate-800/50 [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true" className="text-2xl">{icon}</span>
            <span className="flex-1">
                <span className="block font-semibold text-white">{title}</span>
                <span className="block text-sm text-slate-400">{line}</span>
            </span>
            <span aria-hidden="true" className="text-xl text-slate-400 transition group-open:rotate-90">›</span>
        </summary>
        <div className="px-4 pb-4 pl-16 text-sm text-slate-300">{children}</div>
    </details>
);

// Scrolls to part of the page and makes it glow, waiting for the page to load first.
function pointAt(name, tries = 50) {
    const target = document.querySelector(`[data-guide="${name}"]`);
    const loading = !target || document.querySelector('[data-guide][aria-busy="true"]');
    if (loading && tries) {
        setTimeout(() => pointAt(name, tries - 1), 100);
        return;
    }
    if (!target) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    target.animate(
        [{ boxShadow: "0 0 0 0 #338ced00" }, { boxShadow: "0 0 0 4px #338ced, 0 0 40px 4px #338ced99" }, { boxShadow: "0 0 0 0 #338ced00" }],
        { duration: 1500, iterations: 2 }
    );
}

function GuidePanel({ onClose }) {
    const dialog = useRef(null);
    const navigate = useNavigate();
    const showMe = ([path, name]) => {
        dialog.current.close();
        navigate(path);
        pointAt(name);
    };
    useEffect(() => { dialog.current.showModal(); }, []);

    return (
        <dialog
            ref={dialog}
            aria-labelledby="guide-title"
            onClose={onClose}
            onClick={(e) => { if (e.target === dialog.current) dialog.current.close(); }}
            className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-md border-l border-slate-700 bg-slate-900 p-0 text-slate-100 backdrop:bg-black/60"
        >
            <div className="h-full overflow-y-auto p-6">
                <div className="mb-6 flex items-center justify-between">
                    <h2 id="guide-title" className="text-2xl font-semibold">How it works</h2>
                    <button onClick={() => dialog.current.close()} aria-label="Close guide" className="rounded-lg px-3 py-1 text-xl text-slate-300 hover:bg-slate-800">×</button>
                </div>
                <div className="space-y-3">
                    {STEPS.map(([icon, title, line, details, target]) => (
                        <Item key={title} icon={icon} title={title} line={line}>
                            <ul className="list-disc space-y-1 pl-4">
                                {details.map((text) => <li key={text}>{text}</li>)}
                            </ul>
                            {target && (
                                <button onClick={() => showMe(target)} className="mt-3 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-500">
                                    Show me →
                                </button>
                            )}
                        </Item>
                    ))}
                    <Item icon="🏷️" title="Categories" line="What each one means.">
                        <dl className="space-y-1">
                            {CATEGORIES.map(([name, meaning]) => (
                                <div key={name}>
                                    <dt className="inline font-medium text-white">{name}: </dt>
                                    <dd className="inline">{meaning}</dd>
                                </div>
                            ))}
                        </dl>
                    </Item>
                </div>
            </div>
        </dialog>
    );
}

export default GuidePanel;
