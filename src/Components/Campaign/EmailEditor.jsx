function EmailEditor({

    htmlContent,

    setHtmlContent

}) {

    return (

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">

            <h2 className="mb-6 text-2xl font-semibold text-white">

                Email Content

            </h2>

            <label className="mb-2 block text-sm text-slate-300">

                HTML Content

            </label>

            <textarea

                rows={12}

                value={htmlContent}

                onChange={(e) => setHtmlContent(e.target.value)}

                placeholder="<h1>Hello {{name}}</h1>"

                className="w-full resize-none rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500"

            />

            <div className="mt-4">

                <p className="mb-2 text-sm font-medium text-slate-300">

                    Available Variables

                </p>

                <ul className="space-y-2 text-sm text-slate-400">
                    {[["{{name}}", "becomes each person’s name"], ["{{email}}", "becomes each person’s email address"]].map(([variable, meaning]) => (
                        <li key={variable}>
                            <span className="mr-2 inline-block rounded-full bg-slate-800 px-3 py-1 text-slate-200">{variable}</span>
                            {meaning}
                        </li>
                    ))}
                </ul>

            </div>

        </div>

    );

}

export default EmailEditor;