import { useEffect, useState } from "react";
import api from "../services/api";

// The email runs in a sandbox: no scripts or forms, and no remote images until the
// user asks, because senders use images to see who opened an email.
const page = (html, images) => `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:${images ? " https:" : ""}">
<meta name="referrer" content="no-referrer"><base target="_blank">${html}`;

function EmailBody({ id, snippet }) {
    const [body, setBody] = useState(null);
    const [error, setError] = useState("");
    const [images, setImages] = useState(false);

    useEffect(() => {
        let current = true;
        api.get(`/emails/${id}/body`)
            .then(({ data }) => { if (current) setBody(data); })
            .catch((e) => {
                if (current) setError(e.response?.data?.message || "Could not load the full email.");
            });
        return () => { current = false; };
    }, [id]);

    if (body?.html) {
        return (
            <>
                <iframe
                    key={String(images)}
                    title="Email content"
                    sandbox="allow-popups allow-popups-to-escape-sandbox"
                    srcDoc={page(body.html, images)}
                    className="h-[70vh] w-full rounded-lg bg-white"
                />
                {!images && /<img/i.test(body.html) && (
                    <button onClick={() => setImages(true)} className="block text-blue-400 hover:underline">Show images</button>
                )}
            </>
        );
    }
    return (
        <>
            <p className="max-h-[70vh] overflow-y-auto whitespace-pre-wrap break-words">{body?.text || snippet}</p>
            {!body && !error && <p className="text-slate-400">Loading the full email...</p>}
            {error && <p role="alert" className="text-rose-400">{error}</p>}
        </>
    );
}

export default EmailBody;
