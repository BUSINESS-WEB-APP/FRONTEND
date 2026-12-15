export default function ToggleSwitch({
  checked = false,
  onChange,
  disabled = false,
  label,
  ariaLabel,
  className = '',
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={ariaLabel || label || 'Toggle'}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!checked)}
      className={`inline-flex items-center gap-2.5 select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-200 ${
          checked
            ? 'bg-[#8B0E18] border-[#8B0E18]'
            : 'bg-neutral-300 border-black/15'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
            checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
          }`}
        />
      </span>
      {label && (
        <span
          className={`text-[11px] font-bold uppercase tracking-wider ${
            checked ? 'text-[#0E0E0E]' : 'text-[#52525B]'
          }`}
        >
          {label}
        </span>
      )}
    </button>
  );
}
