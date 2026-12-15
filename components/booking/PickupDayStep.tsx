"use client";

import { useMemo } from "react";
import { upcomingPickupDays } from "@/lib/schedule";
import { SITE } from "@/lib/site";

/** Step 2: choose the day for pickup. The time window is fixed for now. */
export function PickupDayStep({
  value,
  onChange,
  onBack,
  onNext,
}: {
  value: string | null;
  onChange: (iso: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  // Computed once per visit so the list does not shift while the customer chooses.
  const days = useMemo(() => upcomingPickupDays(), []);

  return (
    <section aria-labelledby="step-day">
      <h2 id="step-day">When should we pick up?</h2>
      <p className="muted">
        Pickup time is {SITE.pickupWindow}. We pick up in {SITE.areaName}, PIN {SITE.pinCodes.join(", ")}.
      </p>

      <div className="day-grid" role="radiogroup" aria-label="Pickup day">
        {days.map((day) => (
          <label key={day.iso} className={`day-option${value === day.iso ? " is-on" : ""}`}>
            <input type="radio" name="pickup-day" value={day.iso} checked={value === day.iso} onChange={() => onChange(day.iso)} />
            <strong>{day.label}</strong>
            <span className="small muted">{SITE.pickupWindow}</span>
          </label>
        ))}
      </div>

      <div className="booking-bar">
        <button type="button" className="btn btn-line" onClick={onBack}>
          Back
        </button>
        <button type="button" className="btn btn-orange" disabled={!value} onClick={onNext}>
          Continue
        </button>
      </div>
    </section>
  );
}
