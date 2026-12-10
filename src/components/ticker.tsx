export function Ticker({ text }: { text: string }) {
  return (
    <span className="ticker" aria-label={text}>
      <span className="ticker-track">
        <span>{text}</span>
        <span aria-hidden="true">{text}</span>
        <span aria-hidden="true">{text}</span>
      </span>
    </span>
  );
}
