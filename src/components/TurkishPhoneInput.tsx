"use client";

import React from "react";
import {
  extractTurkishPhoneBodyDigits,
  formatTurkishPhoneBody,
  PHONE_BODY_DIGITS,
  PHONE_BODY_MAX_LENGTH,
} from "@/lib/security";

interface TurkishPhoneInputProps {
  id: string;
  label?: string;
  value: string;
  onChange: (nextFormattedBody: string) => void;
  error?: string;
}

export function TurkishPhoneInput({
  id,
  label = "Telefon *",
  value,
  onChange,
  error,
}: TurkishPhoneInputProps) {
  const digitCount = extractTurkishPhoneBodyDigits(value).length;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label htmlFor={id} className="block text-xs font-medium text-[#334155]">
          {label}
        </label>
        <span className="font-mono-label text-[10px] text-[#475569]">
          {digitCount}/{PHONE_BODY_DIGITS}
        </span>
      </div>

      <div
        className={`flex items-stretch overflow-hidden rounded-lg border bg-white focus-within:border-[#242464] focus-within:ring-1 focus-within:ring-[#242464] ${
          error ? "border-rose-500" : "border-slate-300"
        }`}
      >
        <span
          aria-hidden="true"
          className="font-mono-label inline-flex items-center border-r border-slate-300 bg-[#F5F7FA] px-3 text-sm font-semibold text-[#242464] select-none"
        >
          0
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={PHONE_BODY_MAX_LENGTH}
          placeholder="5XX XXX XXXX"
          value={value}
          onChange={(e) => onChange(formatTurkishPhoneBody(e.target.value))}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : hintId}
          className="w-full px-3 py-2 text-sm font-mono-label text-[#141829] focus:outline-none"
        />
      </div>

      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-xs text-rose-600">
          {error}
        </p>
      ) : (
        <p id={hintId} className="mt-1 text-[10px] text-[#475569]">
          Başındaki 0 otomatik eklenir (5XX XXX XXXX biçiminde 10 haneli numara yazınız).
        </p>
      )}
    </div>
  );
}
