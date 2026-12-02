import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

/*
 * Input
 * -----
 * Reusable form input for FinSight.
 *
 * Supports text, email, password, number, date, textarea with labels,
 * errors and helper text. Fully theme-aware.
 */
function Input({
  label,
  name,
  type = "text",
  value,
  onChange,
  onBlur,
  placeholder,
  required = false,
  disabled = false,
  error,
  helperText,
  textarea = false,
  rows = 4,
  icon,
  className = "",
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);

  const actualType =
    type === "password" ? (showPassword ? "text" : "password") : type;

  const inputClasses = `
    w-full rounded-xl border
    bg-[var(--surface-raised)]
    px-3.5 text-sm text-[var(--text-primary)]
    outline-none placeholder:text-[var(--text-muted)]
    transition-all duration-200
    disabled:cursor-not-allowed disabled:opacity-50
    ${
      error
        ? "border-[var(--danger)] focus:border-[var(--danger)] focus:ring-2 focus:ring-[var(--danger)]/20"
        : "border-[var(--border-subtle)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:ring-2 focus:ring-[var(--accent)]/15"
    }
    ${type === "password" ? "pr-11" : ""}
    ${icon ? "pl-10" : ""}
    ${textarea ? "min-h-[110px] py-3 resize-y" : "h-11"}
    ${className}
  `;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={name}
          className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
        >
          {label}
          {required && <span className="ml-1 text-[var(--accent)]">*</span>}
        </label>
      )}

      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 top-3.5 text-[var(--text-muted)]">
            {icon}
          </span>
        )}
        {textarea ? (
          <textarea
            id={name}
            name={name}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            rows={rows}
            className={inputClasses}
            {...props}
          />
        ) : (
          <input
            id={name}
            name={name}
            type={actualType}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            className={inputClasses}
            {...props}
          />
        )}

        {type === "password" && !disabled && (
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]"
          >
            {showPassword ? (
              <EyeOff size={17} strokeWidth={1.8} />
            ) : (
              <Eye size={17} strokeWidth={1.8} />
            )}
          </button>
        )}
      </div>

      {error && (
        <p className="mt-1.5 text-xs font-medium text-[var(--danger)]">{error}</p>
      )}
      {!error && helperText && (
        <p className="mt-1.5 text-xs text-[var(--text-muted)]">{helperText}</p>
      )}
    </div>
  );
}

export default Input;
