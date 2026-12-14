"use client";

import { cn } from "@/lib/utils";
import { forwardRef } from "react";

export const Field = ({
  label,
  error,
  hint,
  required,
  children,
  id,
  className,
}: {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  id: string;
  className?: string;
}) => (
  <div className={cn("flex flex-col gap-1.5", className)}>
    <label
      htmlFor={id}
      className="text-[13px] font-semibold text-ink-700"
    >
      {label}
      {required ? <span className="ml-1 text-gold-600">*</span> : <span className="ml-1 text-ink-400">(optional)</span>}
    </label>
    {children}
    {hint && !error && <p className="text-xs text-ink-500">{hint}</p>}
    {error && (
      <p role="alert" className="text-xs font-medium text-red-600">
        {error}
      </p>
    )}
  </div>
);

const fieldBase =
  "w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink-900 placeholder:text-ink-400 transition focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-500 disabled:bg-ink-50 disabled:text-ink-500";

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(fieldBase, invalid && "border-red-400 focus:ring-red-300", "border-ink-200", className)}
        {...props}
      />
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function Textarea({ className, invalid, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        className={cn(fieldBase, invalid && "border-red-400", "border-ink-200 min-h-28 resize-y", className)}
        {...props}
      />
    );
  },
);

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  function Select({ className, invalid, children, ...props }, ref) {
    return (
      <select
        ref={ref}
        className={cn(
          fieldBase,
          invalid && "border-red-400",
          "border-ink-200 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 fill=%22none%22 stroke=%22%2355555e%22 stroke-width=%222%22><path d=%22M4 6l4 4 4-4%22/></svg>')] bg-[length:16px] bg-[right_1rem_center] bg-no-repeat pr-10",
          className,
        )}
        {...props}
      >
        {children}
      </select>
    );
  },
);
