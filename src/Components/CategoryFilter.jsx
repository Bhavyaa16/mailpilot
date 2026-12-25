import { useEffect, useRef } from "react";

const Option = ({ on, color, onClick, children }) => (
    <button onClick={onClick} aria-pressed={on} className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-slate-800 ${on ? "" : "text-slate-500"}`}>
        {color && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color, opacity: on ? 1 : 0.4 }} />}
        <span className="flex-1">{children}</span>
        {on && <span aria-hidden="true" className="text-slate-400">✓</span>}
    </button>
);

// A small floating list of categories. The browser closes it on Escape or an outside click.
function CategoryFilter({ colors, picked, onPick }) {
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
            <button ref={button} popoverTarget="category-filter" className="hover:text-white">
                Category{!all && ` (${picked.length})`} <span aria-hidden="true" className="text-slate-500">▾</span>
            </button>
            <div
                ref={box}
                id="category-filter"
                popover="auto"
                role="group"
                aria-label="Choose categories"
                onBeforeToggle={place}
                onToggle={place}
                className="fixed inset-auto m-0 w-44 rounded-lg border border-slate-700 bg-slate-900 p-1 text-sm font-normal text-slate-200 shadow-xl shadow-black/40"
            >
                <Option on={all} onClick={() => onPick(all ? [] : names)}>All</Option>
                {names.map((name) => (
                    <Option key={name} on={picked.includes(name)} color={colors[name]} onClick={() => toggle(name)}>
                        {name.replace("_", " ")}
                    </Option>
                ))}
            </div>
        </>
    );
}

export default CategoryFilter;
