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

                <div className="flex flex-wrap gap-3">

                    <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-200">

                        {"{{name}}"}

                    </span>

                    <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-200">

                        {"{{email}}"}

                    </span>

                </div>

            </div>

        </div>

    );

}

export default EmailEditor;