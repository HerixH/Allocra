export function Loader({ label }: { label: string }) {
  return (
    <div className="loader" role="status">
      <svg className="loader-mark" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#eef3ff" />
        <rect className="live-bar" x="11.7" y="20.6" width="2.2" height="4.2" rx="0.65" fill="#93c5fd" />
        <rect className="live-bar live-bar-b" x="14.85" y="15.5" width="2.3" height="9.3" rx="0.7" fill="#1d4ed8" />
        <rect className="live-bar live-bar-c" x="18" y="18.7" width="2.2" height="6.1" rx="0.65" fill="#60a5fa" />
        <path d="M7.6 26.3 L16 5.4 L24.4 26.3" fill="none" stroke="#1d4ed8" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12.5 14.2 H19.5" fill="none" stroke="#1d4ed8" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
      <p>{label}</p>
    </div>
  );
}
