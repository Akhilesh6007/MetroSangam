import { useEffect, useId, useMemo, useRef, useState } from "react";

function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ");
}

function matchRank(name, search) {
  const normalized = normalize(name);
  if (!search) return 4;
  if (normalized === search) return 0;
  if (normalized.startsWith(search)) return 1;
  if (normalized.split(" ").some((word) => word.startsWith(search))) return 2;
  return normalized.includes(search) ? 3 : -1;
}

export default function StationAutocomplete({
  label,
  value,
  onInputChange,
  onSelect,
  stations = [],
  disabled = false,
  loading = false,
}) {
  const inputId = useId();
  const listboxId = useId();
  const rootRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const suggestions = useMemo(() => {
    const search = normalize(value);
    return stations
      .map((station) => ({
        ...station,
        rank: matchRank(station.name, search),
      }))
      .filter((station) => station.rank >= 0)
      .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name))
      .slice(0, 10);
  }, [stations, value]);

  useEffect(() => {
    function closeOutside(event) {
      if (!rootRef.current?.contains(event.target)) setIsOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  function choose(station) {
    onSelect(station);
    setActiveIndex(0);
    setIsOpen(false);
  }

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      setIsOpen(false);
      return;
    }
    if (event.key === "Tab") {
      setIsOpen(false);
      return;
    }
    if (event.key === "ArrowDown" && suggestions.length) {
      event.preventDefault();
      setActiveIndex((current) =>
        isOpen ? Math.min(current + 1, suggestions.length - 1) : 0
      );
      setIsOpen(true);
      return;
    }
    if (event.key === "ArrowUp" && suggestions.length) {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
      setIsOpen(true);
      return;
    }
    if (event.key === "Enter" && isOpen && suggestions.length) {
      event.preventDefault();
      choose(suggestions[Math.min(activeIndex, suggestions.length - 1)]);
    }
  }

  return (
    <div ref={rootRef} className="relative min-w-0 text-sm">
      <label htmlFor={inputId} className="mb-2 block font-semibold text-slate-300">
        {label}
      </label>

      <input
        id={inputId}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen && !disabled}
        aria-controls={isOpen && !disabled ? listboxId : undefined}
        aria-activedescendant={
          isOpen && !disabled && suggestions.length
            ? `${listboxId}-${Math.min(activeIndex, suggestions.length - 1)}`
            : undefined
        }
        autoComplete="off"
        value={value}
        placeholder="Type metro station name..."
        disabled={disabled}
        onFocus={() => {
          setIsOpen(true);
          setActiveIndex(0);
        }}
        onChange={(event) => {
          onInputChange(event.target.value);
          setIsOpen(true);
          setActiveIndex(0);
        }}
        onKeyDown={handleKeyDown}
        className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-red-500 disabled:opacity-50"
      />

      {isOpen && !disabled && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={`${label} suggestions`}
          className="absolute left-0 right-0 top-full z-50 mt-2 max-h-64 overflow-y-auto rounded-xl border border-white/10 bg-slate-950 shadow-2xl shadow-black/60"
        >
          {loading ? (
            <p className="px-4 py-3 text-slate-400">Loading stations...</p>
          ) : suggestions.length === 0 ? (
            <p className="px-4 py-3 text-slate-400">No matching station found.</p>
          ) : (
            suggestions.map((station, index) => (
              <div
                key={station.name}
                id={`${listboxId}-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(station)}
                className={`cursor-pointer border-b border-white/5 px-4 py-3 last:border-b-0 ${
                  index === activeIndex
                    ? "bg-red-600/20 text-white"
                    : "text-slate-200 hover:bg-white/10"
                }`}
              >
                <span className="font-medium">🚇 {station.name}</span>
                {Array.isArray(station.lines) && station.lines.length > 0 && (
                  <p className="mt-1 pl-6 text-xs text-slate-400">
                    {station.lines.join(" · ")}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
