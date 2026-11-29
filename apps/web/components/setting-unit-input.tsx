"use client";
import { useEffect, useRef, useState } from "react";
import { FieldCaption } from "./field-caption";
import { FormInput } from "./password-input";
import {
  settingUnitLabel,
  settingsInputDecimal,
  settingsInputUnits,
} from "../../../packages/business-rules/src/settings-units";
export default function SettingUnitInput({
  field,
  value,
  onChange,
  required = true,
  nullable = false,
}: {
  field: string;
  value: number | null;
  onChange: (value: number | null) => void;
  required?: boolean;
  nullable?: boolean;
}) {
  const [raw, setRaw] = useState(() => settingsInputDecimal(value)),
    last = useRef(value),
    error = useRef("");
  useEffect(() => {
    if (!Object.is(value, last.current)) {
      last.current = value;
      setRaw(settingsInputDecimal(value));
    }
  }, [value]);
  return (
    <label>
      <FieldCaption required={required}>{settingUnitLabel(field)}</FieldCaption>
      <FormInput
        inputMode="decimal"
        type="text"
        value={raw}
        required={required}
        onChange={(e) => {
          const text = e.target.value;
          setRaw(text);
          let next: number | null;
          try {
            next = settingsInputUnits(
              text,
              field === "maximumDiscountBps",
              nullable,
            );
            error.current = "";
          } catch (err) {
            next = NaN;
            error.current = (err as Error).message;
          }
          e.target.setCustomValidity(error.current);
          last.current = next;
          onChange(next);
        }}
        onBlur={() => {
          try {
            setRaw(
              settingsInputDecimal(
                settingsInputUnits(
                  raw,
                  field === "maximumDiscountBps",
                  nullable,
                ),
              ),
            );
          } catch {}
        }}
      />
    </label>
  );
}
