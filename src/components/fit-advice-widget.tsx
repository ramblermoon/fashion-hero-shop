"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { track } from "@/lib/track";
import { SizeSelector } from "@/components/size-selector";
import type { ProductCategory } from "@/types";

type Mode = "widget" | "manual" | "submitted";
type ApparelSize = "XXS" | "XS" | "S" | "M" | "L" | "XL" | "XXL";
type FieldName = "field1" | "field2" | "field3";

const APPAREL_SIZES_FULL: readonly ApparelSize[] = [
  "XXS",
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
] as const;

const APPAREL_LABELS_BY_COUNT: Record<number, ApparelSize[]> = {
  3: ["S", "M", "L"],
  4: ["S", "M", "L", "XL"],
  5: ["XS", "S", "M", "L", "XL"],
  6: ["XS", "S", "M", "L", "XL", "XXL"],
  7: ["XXS", "XS", "S", "M", "L", "XL", "XXL"],
};

function apparelLabelsForSizes(sizes: number[]): string[] {
  return (
    APPAREL_LABELS_BY_COUNT[sizes.length] ?? sizes.map((s) => String(s))
  );
}

const t = {
  title: "Pomóż mi dobrać rozmiar",
  cta: "Dobierz mój rozmiar",
  manualLink: "Wybiorę sam",
  backLink: "← Pomóż mi dobrać rozmiar",
  thanksTitle: "Funkcja w przygotowaniu — dziękujemy!",
  thanksBody: "Pracujemy nad rekomendacją rozmiaru. Na razie wybierz rozmiar poniżej.",
  validationError: "Uzupełnij wszystkie pola w podanych zakresach.",
  apparel: {
    field1Label: "Twój wzrost (cm)",
    field1Hint: "140–210",
    field2Label: "Twoja waga (kg)",
    field2Hint: "40–150",
    field3Label: "Jaki rozmiar zwykle nosisz w innych ubraniach?",
  },
  shoes: {
    field1Label: "Długość wkładki (cm)",
    field1Hint: "20–35",
    field2Label: "Szerokość stopy (cm)",
    field2Hint: "7–15",
    field3Label: "Jaki rozmiar nosisz w innym obuwiu?",
    field3Hint: "35–48",
  },
};

interface FitAdviceWidgetProps {
  sizes: number[];
  selectedSize: number | null;
  onSelect: (size: number) => void;
  productCategory: ProductCategory;
}

interface ApparelSizeSelectorProps {
  sizes: number[];
  selectedSize: number | null;
  onSelect: (size: number) => void;
}

function ApparelSizeSelector({ sizes, selectedSize, onSelect }: ApparelSizeSelectorProps) {
  const labels = apparelLabelsForSizes(sizes);
  const cols = Math.min(sizes.length, 6);
  return (
    <div>
      <p className="text-[12px] font-medium uppercase tracking-[0.5px] text-charcoal mb-3">
        Wybierz rozmiar
      </p>
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {sizes.map((size, idx) => (
          <button
            key={size}
            type="button"
            onClick={() => onSelect(size)}
            className={cn(
              "py-2.5 text-[13px] font-medium rounded-sm transition-all",
              selectedSize === size
                ? "bg-charcoal text-white"
                : "bg-white border border-border text-charcoal hover:border-charcoal"
            )}
          >
            {labels[idx]}
          </button>
        ))}
      </div>
    </div>
  );
}

export function FitAdviceWidget({
  sizes,
  selectedSize,
  onSelect,
  productCategory,
}: FitAdviceWidgetProps) {
  const isApparel = productCategory === "apparel";

  const [mode, setMode] = useState<Mode>("widget");
  const [field1, setField1] = useState("");
  const [field2, setField2] = useState("");
  const [field3, setField3] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showError, setShowError] = useState(false);

  const focusedFieldsRef = useRef<Set<FieldName>>(new Set());

  const isComplete = useMemo(() => {
    if (isApparel) {
      const validHeight =
        /^\d{3}$/.test(field1) && Number(field1) >= 140 && Number(field1) <= 210;
      const weight = parseFloat(field2.replace(",", "."));
      const validWeight =
        /^\d{2,3}(,\d)?$/.test(field2) && weight >= 40 && weight <= 150;
      const validSize = APPAREL_SIZES_FULL.includes(field3 as ApparelSize);
      return validHeight && validWeight && validSize;
    }
    const insole = parseFloat(field1.replace(",", "."));
    const validInsole =
      /^\d{2}(,\d)?$/.test(field1) && insole >= 20 && insole <= 35;
    const width = parseFloat(field2.replace(",", "."));
    const validWidth =
      /^\d{1,2}(,\d)?$/.test(field2) && width >= 7 && width <= 15;
    const sz = parseInt(field3, 10);
    const validSz = /^\d{2}$/.test(field3) && sz >= 35 && sz <= 48;
    return validInsole && validWidth && validSz;
  }, [isApparel, field1, field2, field3]);

  useEffect(() => {
    if (mode === "widget") {
      focusedFieldsRef.current = new Set();
      track("widget_view", { productCategory });
    }
  }, [mode, productCategory]);

  function handleFocus(field: FieldName) {
    if (focusedFieldsRef.current.has(field)) return;
    focusedFieldsRef.current.add(field);
    track("field_focus", { field, productCategory });
  }

  function setNumericField(
    setter: (v: string) => void,
    pattern: RegExp,
    value: string
  ) {
    if (value === "" || pattern.test(value)) setter(value);
  }

  function handleSubmit() {
    track("submit_click", { complete: isComplete, productCategory });
    if (!isComplete) {
      setShowError(true);
      return;
    }
    setShowError(false);
    setIsSubmitting(true);
    window.setTimeout(() => {
      setIsSubmitting(false);
      setMode("submitted");
    }, 700);
  }

  function goManual() {
    setMode("manual");
  }

  function backToWidget() {
    setField1("");
    setField2("");
    setField3("");
    setShowError(false);
    setMode("widget");
  }

  function renderManualSelector() {
    return isApparel ? (
      <ApparelSizeSelector
        sizes={sizes}
        selectedSize={selectedSize}
        onSelect={onSelect}
      />
    ) : (
      <SizeSelector sizes={sizes} selectedSize={selectedSize} onSelect={onSelect} />
    );
  }

  if (mode === "manual") {
    return (
      <div>
        <button
          type="button"
          onClick={backToWidget}
          className="text-[12px] text-warm-gray hover:text-charcoal underline mb-3"
        >
          {t.backLink}
        </button>
        {renderManualSelector()}
      </div>
    );
  }

  if (mode === "submitted") {
    return (
      <div className="flex flex-col gap-4">
        <div className="bg-charcoal/5 border border-border rounded-sm p-4">
          <p className="text-[13px] font-medium text-charcoal mb-1">{t.thanksTitle}</p>
          <p className="text-[12px] text-warm-gray">{t.thanksBody}</p>
        </div>
        {renderManualSelector()}
      </div>
    );
  }

  // Mode "widget"
  const labels = isApparel ? t.apparel : t.shoes;
  const field1Pattern = isApparel ? /^\d{0,3}$/ : /^\d{0,2}(,\d{0,1})?$/;
  const field2Pattern = isApparel ? /^\d{0,3}(,\d{0,1})?$/ : /^\d{0,2}(,\d{0,1})?$/;
  const field3Pattern = /^\d{0,2}$/;

  return (
    <div className="border border-border rounded-sm p-4 bg-white">
      <p className="text-[13px] font-medium uppercase tracking-[0.5px] text-charcoal mb-4">
        {t.title}
      </p>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[12px] text-charcoal">{labels.field1Label}</span>
          <input
            type="text"
            inputMode={isApparel ? "numeric" : "decimal"}
            placeholder={labels.field1Hint}
            value={field1}
            onChange={(e) => setNumericField(setField1, field1Pattern, e.target.value)}
            onFocus={() => handleFocus("field1")}
            className="border border-border rounded-sm px-3 py-2 text-[14px] text-charcoal focus:outline-none focus:border-charcoal w-full"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] text-charcoal">{labels.field2Label}</span>
          <input
            type="text"
            inputMode="decimal"
            placeholder={labels.field2Hint}
            value={field2}
            onChange={(e) => setNumericField(setField2, field2Pattern, e.target.value)}
            onFocus={() => handleFocus("field2")}
            className="border border-border rounded-sm px-3 py-2 text-[14px] text-charcoal focus:outline-none focus:border-charcoal w-full"
          />
        </label>

        {isApparel ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] text-charcoal">{labels.field3Label}</span>
            <div className="grid grid-cols-7 gap-1.5">
              {APPAREL_SIZES_FULL.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => {
                    handleFocus("field3");
                    setField3(size);
                  }}
                  className={cn(
                    "py-2 text-[12px] font-medium rounded-sm transition-all",
                    field3 === size
                      ? "bg-charcoal text-white"
                      : "bg-white border border-border text-charcoal hover:border-charcoal"
                  )}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-charcoal">{t.shoes.field3Label}</span>
            <input
              type="text"
              inputMode="numeric"
              placeholder={t.shoes.field3Hint}
              value={field3}
              onChange={(e) => setNumericField(setField3, field3Pattern, e.target.value)}
              onFocus={() => handleFocus("field3")}
              className="border border-border rounded-sm px-3 py-2 text-[14px] text-charcoal focus:outline-none focus:border-charcoal w-full"
            />
          </label>
        )}
      </div>

      {showError && !isComplete && (
        <p className="mt-3 text-[12px] text-amber-700">{t.validationError}</p>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={isSubmitting}
        className="mt-4 w-full py-3 bg-charcoal text-white text-[12px] font-medium uppercase tracking-[0.6px] rounded-full hover:bg-charcoal-light transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
      >
        {isSubmitting ? (
          <>
            <svg
              className="animate-spin h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeOpacity="0.25"
                strokeWidth="4"
              />
              <path
                fill="currentColor"
                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
              />
            </svg>
            <span>{t.cta}</span>
          </>
        ) : (
          t.cta
        )}
      </button>

      <div className="mt-3 text-center">
        <button
          type="button"
          onClick={goManual}
          className="text-[12px] text-warm-gray hover:text-charcoal underline"
        >
          {t.manualLink}
        </button>
      </div>
    </div>
  );
}
