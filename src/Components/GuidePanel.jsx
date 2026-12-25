import { useEffect, useRef } from "react";

const SECTIONS = [
    ["What is MailPilot?", [
        "MailPilot reads your Gmail, sorts your emails into categories and shows you what fills your inbox. You can also use it to send an email to a list of people."
    ]],
    ["1. Connect your Gmail", [
        "Choose Continue With Google when you sign in. MailPilot can only read your emails. It cannot send, change or delete anything in your Gmail."
    ]],
    ["2. Scan your emails", [
        "On Classified Emails, choose how many emails to scan and press Scan. New emails take a while, because Gmail allows about 300 a minute. Emails you have already scanned are not downloaded again."
    ]],
    ["3. Read the results", [
        "The charts show how many emails are in each category. The table below lists them, newest first.",
        "Click Category to choose which categories to show. Type a page number to jump to it.",
        "Click a subject to read the full email. Images stay hidden until you choose Show images, because they can tell the sender that you opened it."
    ]],
    ["4. Fix mistakes", [
        "The sorting is automatic, so it is sometimes wrong. Open the email, click Wrong category? and choose the right one. Your choice is kept."
    ]],
    ["5. Send a campaign", [
        "Open Create Campaign and write a name, a subject and the message. Use {{name}} where each person's name should go.",
        "Upload a CSV or Excel file with the columns name and email, then press Create Campaign.",
        "Nothing is sent yet. Go to Campaigns and press Send when you are ready. View Analytics shows how many emails were delivered, opened and clicked."
    ]]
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

function GuidePanel({ onClose }) {
    const dialog = useRef(null);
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
                    <h2 id="guide-title" className="text-2xl font-semibold">Guide</h2>
                    <button onClick={() => dialog.current.close()} aria-label="Close guide" className="rounded-lg px-3 py-1 text-xl text-slate-300 hover:bg-slate-800">×</button>
                </div>
                <div className="space-y-6 text-sm leading-relaxed text-slate-300">
                    {SECTIONS.map(([title, paragraphs]) => (
                        <section key={title} className="space-y-2">
                            <h3 className="text-base font-semibold text-white">{title}</h3>
                            {paragraphs.map((text) => <p key={text}>{text}</p>)}
                        </section>
                    ))}
                    <section>
                        <h3 className="mb-2 text-base font-semibold text-white">What the categories mean</h3>
                        <dl className="space-y-1">
                            {CATEGORIES.map(([name, meaning]) => (
                                <div key={name}>
                                    <dt className="inline font-medium text-white">{name}: </dt>
                                    <dd className="inline">{meaning}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                </div>
            </div>
        </dialog>
    );
}

export default GuidePanel;
