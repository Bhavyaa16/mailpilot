import { useState } from "react";

// Shows an email in a sandbox: no scripts or forms, and no remote images unless
// allowed. Emails are designed for white, so by default the colours are flipped to
// suit the dark app, and pictures are flipped back.
function EmailFrame({ html, images, className }) {
    const [dark, setDark] = useState(true);
    const page = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:${images ? " https:" : ""}">
<meta name="referrer" content="no-referrer"><base target="_blank">
${dark ? "<style>img, video { filter: invert(1) hue-rotate(180deg); }</style>" : ""}${html}`;

    return (
        <div>
            <iframe
                key={`${images}-${dark}`}
                title="Email content"
                sandbox="allow-popups allow-popups-to-escape-sandbox"
                srcDoc={page}
                className={`w-full rounded-lg bg-white ${className}`}
                style={dark ? { filter: "invert(0.9) hue-rotate(180deg)" } : undefined}
            />
            <button onClick={() => setDark(!dark)} className="mt-2 text-sm text-blue-400 hover:underline">
                {dark ? "Show original colours" : "Show dark"}
            </button>
        </div>
    );
}

export default EmailFrame;
