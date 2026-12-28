import { forwardRef, type InputHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, className = "", id, ...props }, ref) => {
    const inputId = id || props.name;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block mb-1.5 text-sm font-medium text-[hsl(var(--foreground))]"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`w-full h-10 px-3.5 rounded-lg bg-[hsl(var(--surface))] border text-sm text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted))] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))] focus:border-[hsl(var(--ring))] disabled:opacity-50 disabled:cursor-not-allowed ${
            error
              ? "border-[hsl(var(--destructive))]"
              : "border-[hsl(var(--input))] hover:border-[hsl(var(--muted)/0.5)]"
          } ${className}`}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...props}
        />
        {error && (
          <p
            id={`${inputId}-error`}
            className="mt-1.5 text-sm text-[hsl(var(--destructive))]"
          >
            {error}
          </p>
        )}
        {!error && helperText && (
          <p className="mt-1.5 text-sm text-[hsl(var(--muted))]">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
