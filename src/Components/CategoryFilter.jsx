import { useEffect, useRef } from "react";

// A floating box of categories. The browser closes it on Escape or an outside click.
function CategoryFilter({ colors, counts, picked, onPick }) {
    const names = Object.keys(colors);
    const all = picked.length === names.length;
    const button = useRef(null);
    const box = useRef(null);

    // Keeps the box under the button and inside the window.
    const place = () => {
        const spot = button.current?.getBoundingClientRect();
        if (!spot || !box.current) return;
        const { style, offsetWidth, offsetHeight } = box.current;
        const keepInside = (value, size, limit) => Math.max(8, Math.min(value, limit - size - 8));
        style.left = `${keepInside(spot.left, offsetWidth, window.innerWidth)}px`;
        style.top = `${keepInside(spot.bottom + 10, offsetHeight, window.innerHeight)}px`;
    };
    useEffect(() => {
        document.addEventListener("scroll", place, true);
        window.addEventListener("resize", place);
        return () => {
            document.removeEventListener("scroll", place, true);
            window.removeEventListener("resize", place);
        };
    }, []);

    const toggle = (name) =>
        onPick(picked.includes(name) ? picked.filter((n) => n !== name) : [...picked, name]);

    return (
        <>
            <button ref={button} popoverTarget="category-filter" className="flex items-center gap-2 rounded-lg border border-slate-600 px-3 py-1 hover:bg-slate-700 hover:text-white">
                Category
                {!all && <span className="rounded-full bg-blue-600 px-2 text-xs text-white">{picked.length}</span>}
            </button>
            <div
                ref={box}
                id="category-filter"
                popover="auto"
                role="group"
                aria-label="Choose categories"
                onBeforeToggle={place}
                onToggle={place}
                className="fixed inset-auto m-0 w-96 max-w-[calc(100vw-1rem)] rounded-2xl border border-slate-700 bg-slate-900 p-4 text-sm font-normal text-slate-200 shadow-2xl shadow-black/60"
            >
                <div className="mb-3 flex items-center justify-between">
                    <span className="font-semibold text-white">Show categories</span>
                    <button onClick={() => onPick(all ? [] : names)} className="text-blue-400 hover:underline">
                        {all ? "Clear all" : "Select all"}
                    </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    {names.map((name) => {
                        const on = picked.includes(name);
                        return (
                            <button
                                key={name}
                                onClick={() => toggle(name)}
                                aria-pressed={on}
                                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors ${on ? "bg-slate-800 text-white" : "border-slate-800 text-slate-400 hover:bg-slate-800/50"}`}
                                style={on ? { borderColor: colors[name] } : undefined}
                            >
                                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[name] }} />
                                <span className="flex-1">
                                    <span className="block">{name.replace("_", " ")}</span>
                                    <span className="block text-xs text-slate-400">{counts?.[name] ?? 0} {counts?.[name] === 1 ? "email" : "emails"}</span>
                                </span>
                                <span aria-hidden="true" className={on ? "" : "invisible"}>✓</span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

export default CategoryFilter;
