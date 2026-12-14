interface UrmiaLogoProps {
  size?: number;
  framed?: boolean;
  className?: string;
}

export function UrmiaLogo({
  size = 28,
  framed = true,
  className = '',
}: UrmiaLogoProps) {
  const pixelSvg = (
    <svg
      width={framed ? Math.round(size * 0.72) : size}
      height={framed ? Math.round(size * 0.72) : size}
      viewBox="0 0 14 14"
      fill="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={framed ? '' : className}
    >
      {/* Floating lime-pixel AI spark */}
      <rect x="6" y="2" width="2" height="2" className="fill-lime-500 dark:fill-[#d9fd78]" />
      {/* Left pixel pillar */}
      <rect x="2" y="4" width="2" height="2" className="fill-cyan-500 dark:fill-sky-400" />
      <rect x="2" y="6" width="2" height="4" className="fill-blue-600 dark:fill-blue-500" />
      {/* Right pixel pillar */}
      <rect x="10" y="4" width="2" height="2" className="fill-cyan-500 dark:fill-sky-400" />
      <rect x="10" y="6" width="2" height="4" className="fill-blue-600 dark:fill-blue-500" />
      {/* Stepped pixel U base */}
      <rect x="3" y="10" width="8" height="2" className="fill-blue-700 dark:fill-blue-600" />
      <rect x="5" y="10" width="4" height="1" className="fill-sky-400 dark:fill-sky-300" />
    </svg>
  );

  if (!framed) {
    return pixelSvg;
  }

  return (
    <span
      className={`glass-3d-btn inline-flex items-center justify-center rounded-xl shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {pixelSvg}
    </span>
  );
}
