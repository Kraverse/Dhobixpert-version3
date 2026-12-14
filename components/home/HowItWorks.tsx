const STEPS = [
  ["Book a pickup", "Choose your services and a pickup day. No account needed."],
  ["We collect and check", "We come to your door and check the weight or count."],
  ["We confirm the price", "If the total changes, we contact you for approval before going ahead."],
  ["We clean", "Washing, drying and ironing as your service needs. Follow the stage online."],
  ["We deliver", "Your clothes come back to your door."],
];

export function HowItWorks() {
  return (
    <section className="section navy" id="how">
      <div className="wrap">
        <h2>How it works</h2>
        <ol className="steps">
          {STEPS.map(([title, text]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
