import { useEffect, useState } from "react";
import api from "../services/api";
import EmailFrame from "./EmailFrame";

// Remote images wait until the user asks, because senders use them to see who
// opened an email.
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
                <EmailFrame html={body.html} images={images} className="h-[70vh]" />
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
