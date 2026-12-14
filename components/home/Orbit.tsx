import { SITE } from "@/lib/site";

/** The animated logo graphic beside the headline. */
export function Orbit() {
  return (
    <div className="orbit" aria-hidden="true">
      <svg viewBox="0 0 480 480" className="orbit-svg">
        <circle cx="240" cy="240" r="232" fill="#eaf0f8" />
        <circle cx="240" cy="240" r="196" fill="none" stroke="#084387" strokeOpacity=".16" strokeWidth="1.5" />
        <circle cx="240" cy="240" r="164" fill="#fff" />
        <circle
          cx="240"
          cy="240"
          r="164"
          fill="none"
          stroke="#f36b1d"
          strokeWidth="10"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray="90 10"
          transform="rotate(18 240 240)"
          className="orbit-arc"
        />
        <circle cx="86" cy="86" r="9" fill="none" stroke="#f36b1d" strokeWidth="3" />
        <circle cx="408" cy="104" r="5" fill="#f36b1d" />
        <circle cx="404" cy="400" r="14" fill="#084387" fillOpacity=".12" />
        <circle cx="64" cy="318" r="6" fill="#084387" fillOpacity=".3" />
      </svg>
      <img className="orbit-mark" src="/images/logo-mark.png" alt="" />
      <div className="orbit-chip c1">
        <strong>Pickup</strong>
        <span>{SITE.pickupWindow}</span>
      </div>
      <div className="orbit-chip c2">
        <strong>Wash, dry, iron</strong>
        <span>Follow every stage</span>
      </div>
      <div className="orbit-chip c3">
        <strong>Delivery</strong>
        <span>{SITE.deliveryWindow}</span>
      </div>
    </div>
  );
}
