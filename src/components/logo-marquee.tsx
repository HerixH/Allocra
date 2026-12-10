import { BrandMark, BrandName } from "@/components/brand-mark";

const CYCLES = 8;

function Group({ hidden }: { hidden?: boolean }) {
  return (
    <div className="logo-marquee-group" aria-hidden={hidden ? true : undefined}>
      {Array.from({ length: CYCLES }, (_, i) => (
        <span className="marquee-cycle" key={i}>
          <BrandMark />
          <BrandMark />
          <BrandMark />
          <BrandName />
          <span className="marquee-meta">Non-custodial · Base · Chain 8453</span>
        </span>
      ))}
    </div>
  );
}

export function LogoMarquee() {
  return (
    <div className="logo-marquee" aria-label="Allocra. Non-custodial on Base.">
      <div className="logo-marquee-track">
        <Group />
        <Group hidden />
      </div>
    </div>
  );
}
