export function NetworkFacts({ className }: { className: string }) {
  return (
    <div className={className}>
      <span>
        <svg className="fact-mark" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="5.2" fill="none" stroke="#1c1c1a" strokeWidth="1.4" />
          <circle cx="8" cy="8" r="2" fill="#1c1c1a" />
        </svg>
        Non-custodial
      </span>
      <span>
        <svg className="fact-mark" viewBox="0 0 16 16" aria-hidden="true">
          <rect x="2" y="2" width="12" height="12" rx="3.5" fill="#2f6bff" />
          <rect x="6.15" y="8.3" width="1.45" height="3.1" rx="0.4" fill="#8eb6ff" />
          <rect x="8.35" y="5.5" width="1.5" height="5.9" rx="0.4" fill="#ffffff" />
        </svg>
        Base
      </span>
      <span className="fact-chain">
        <span className="fact-k">Chain</span>
        <span className="fact-id">8453</span>
      </span>
    </div>
  );
}
