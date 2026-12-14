"use client";

import { useEffect, useRef, useState } from "react";
import { formatRupees } from "@/lib/pricing";
import { UNIT_LABEL, quantityStep, startingQuantity, type Service } from "@/lib/services";

/** Service photo, with the service icon as a stand-in if it cannot load. */
function ServicePhoto({ service }: { service: Service }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // A photo can fail before React is ready to hear the error event.
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) {
    return (
      <div className="photo photo-fallback svc-photo">
        <svg
          viewBox="0 0 24 24"
          width="44"
          height="44"
          fill="none"
          stroke="#084387"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={service.glyph} />
        </svg>
      </div>
    );
  }
  return (
    <img
      ref={ref}
      className="photo svc-photo"
      src={service.photo}
      alt={service.name}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

/** "Add" button that turns into a − quantity + control. */
function QuantityControl({
  service,
  qty,
  onChange,
}: {
  service: Service;
  qty: number;
  onChange: (value: number) => void;
}) {
  const [text, setText] = useState(String(qty || ""));
  const [lastQty, setLastQty] = useState(qty);
  if (lastQty !== qty) {
    setLastQty(qty);
    if (Number(text) !== qty) setText(qty ? String(qty) : "");
  }

  if (!qty) {
    return (
      <button
        type="button"
        className="btn btn-line add"
        onClick={() => onChange(startingQuantity(service.unit))}
        aria-label={`Add ${service.name}`}
      >
        Add
      </button>
    );
  }

  const step = quantityStep(service.unit);
  return (
    <div className="stepper">
      <button type="button" onClick={() => onChange(qty - step)} aria-label={`Less ${service.name}`}>
        −
      </button>
      <label>
        <input
          inputMode="decimal"
          value={text}
          aria-label={`${service.name}: ${UNIT_LABEL[service.unit]}`}
          onChange={(e) => {
            const next = e.target.value.replace(/[^\d.]/g, "");
            setText(next);
            if (Number(next) > 0) onChange(Number(next));
          }}
          onBlur={() => {
            if (Number(text)) setText(String(qty));
            else onChange(0);
          }}
        />
        <span>{UNIT_LABEL[service.unit]}</span>
      </label>
      <button type="button" onClick={() => onChange(qty + step)} aria-label={`More ${service.name}`}>
        +
      </button>
    </div>
  );
}

export function ServiceCard({
  service,
  qty,
  onChange,
}: {
  service: Service;
  qty: number;
  onChange: (value: number) => void;
}) {
  return (
    <li className="svc">
      <ServicePhoto service={service} />
      <div className="svc-body">
        <h3>{service.name}</h3>
        <p className="svc-price">
          <strong>{formatRupees(service.rate)}</strong> per {service.unit}
        </p>
        <p className="svc-note">{service.note}</p>
        <p className="svc-examples">{service.examples}</p>
        <div className="svc-action">
          <QuantityControl service={service} qty={qty} onChange={onChange} />
        </div>
      </div>
    </li>
  );
}
