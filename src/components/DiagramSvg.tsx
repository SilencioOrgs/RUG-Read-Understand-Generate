import React from 'react';
import { SimulationType } from '../types';

interface DiagramSvgProps {
  kind: SimulationType;
  angle?: number;
  friction?: number;
  mass?: number;
  velocity?: number;
  upperBound?: number;
  resistance?: number;
  compact?: boolean;
}

export const DiagramSvg: React.FC<DiagramSvgProps> = ({
  kind,
  angle = 30,
  friction = 0.15,
  mass = 5.0,
  velocity = 24,
  upperBound = 3,
  resistance = 4,
  compact = false,
}) => {
  if (kind === 'incline') {
    const rad = (angle * Math.PI) / 180;
    const normalForce = mass * 9.8 * Math.cos(rad);
    const fk = friction * normalForce;

    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-auto"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`Inclined plane at ${angle} degrees with force vectors`}
      >
        <path d="M24 110H336" stroke="var(--color-edge)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M68 110L276 110L276 32Z" fill="var(--color-card)" stroke="var(--color-ink)" strokeWidth="1.5" strokeLinejoin="round" />
        {!compact && (
          <>
            <path d="M276 32L302 20L302 98L276 110" fill="var(--color-stone)" stroke="var(--color-muted)" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M68 110L94 98L302 20" stroke="var(--color-muted)" strokeWidth="1.5" strokeDasharray="3 3" />
          </>
        )}
        <path d="M114 110a46 46 0 0 0-7-22" stroke="var(--color-ink)" strokeWidth="1.5" />
        <text x="122" y="102" fill="var(--color-ink)" fontFamily="Inter, sans-serif" fontSize="11" fontWeight="600">
          θ = {angle}°
        </text>

        <rect
          x="164"
          y="52"
          width="38"
          height="24"
          rx="4"
          transform="rotate(-21 164 52)"
          fill="var(--color-blue-pale)"
          stroke="var(--color-blue)"
          strokeWidth="1.5"
        />
        <text x="174" y="63" fill="var(--color-ink)" fontFamily="Inter, sans-serif" fontSize="10" fontWeight="600">
          {mass.toFixed(0)} kg
        </text>

        {/* Normal Force N */}
        <path d="M186 56L172 20" stroke="var(--color-blue)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M169 26l3-6 5 4" stroke="var(--color-blue)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="150" y="16" fill="var(--color-ink)" fontFamily="Inter, sans-serif" fontSize="10.5" fontWeight="600">
          N = {normalForce.toFixed(1)} N
        </text>

        {/* Down-slope Force mg sin θ */}
        <path d="M186 56L130 77" stroke="var(--color-orange)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M137 79l-7-2 4-6" stroke="var(--color-orange)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="68" y="73" fill="var(--color-orange-dark)" fontFamily="Inter, sans-serif" fontSize="10.5" fontWeight="600">
          mg sin θ
        </text>

        {/* Kinetic Friction f_k */}
        <path d="M186 56L228 40" stroke="var(--color-red)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M221 38l7 2-4 6" stroke="var(--color-red)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="228" y="34" fill="var(--color-ink)" fontFamily="Inter, sans-serif" fontSize="10.5" fontWeight="600">
          f_k = {fk.toFixed(2)} N
        </text>
      </svg>
    );
  }

  if (kind === 'projectile') {
    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-auto"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`Projectile launch at ${velocity} m/s and ${angle} degrees`}
      >
        <path d="M24 112H336" stroke="var(--color-edge)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M28 112V68H86V112" fill="var(--color-stone)" stroke="var(--color-ink)" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M84 68Q182 10 296 112" stroke="var(--color-orange)" strokeWidth="2" strokeDasharray="5 4" />
        <circle cx="84" cy="68" r="6" fill="var(--color-blue)" stroke="var(--color-ink)" strokeWidth="1.5" />
        <path d="M84 68L124 44" stroke="var(--color-orange)" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M117 44l7 0-3 6" stroke="var(--color-orange)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="296" cy="112" r="4" fill="var(--color-green)" />
        <text x="128" y="42" fill="var(--color-orange-dark)" fontFamily="Inter, sans-serif" fontSize="10.5" fontWeight="600">
          v₀ = {velocity} m/s @ {angle}°
        </text>
        <text x="242" y="102" fill="var(--color-ink)" fontFamily="Inter, sans-serif" fontSize="10.5" fontWeight="600">
          Range R
        </text>
      </svg>
    );
  }

  if (kind === 'integral') {
    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-auto"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Area between y = x^2 and y = 2x + 3"
      >
        <path d="M40 108H324M140 16V116" stroke="var(--color-edge)" strokeWidth="1.2" strokeLinecap="round" />
        <path
          d="M108 92 L256 26 Q216 96 140 104 Q118 102 108 92 Z"
          fill="var(--color-blue-pale)"
          fillOpacity="0.65"
        />
        <path d="M74 106L284 14" stroke="var(--color-orange)" strokeWidth="2" strokeLinecap="round" />
        <path d="M84 36Q140 168 272 20" stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round" fill="none" />
        <circle cx="108" cy="91" r="4" fill="var(--color-orange)" />
        <circle cx="256" cy="26" r="4" fill="var(--color-orange)" />
        <text x="196" y="34" fill="var(--color-orange-dark)" fontFamily="Inter, sans-serif" fontSize="10" fontWeight="600">
          y = 2x + 3
        </text>
        <text x="176" y="96" fill="var(--color-ink)" fontFamily="Inter, sans-serif" fontSize="10" fontWeight="600">
          y = x² (b={upperBound})
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 360 128"
      className="w-full h-auto"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Thevenin equivalent two-terminal resistor network"
    >
      <path d="M60 32H130L140 24L152 40L164 24L176 40L188 32H290" stroke="var(--color-ink)" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M60 96H290" stroke="var(--color-ink)" strokeWidth="1.8" />
      <path d="M60 32V52M60 76V96" stroke="var(--color-ink)" strokeWidth="1.8" />
      <circle cx="60" cy="64" r="14" fill="var(--color-yellow-pale)" stroke="var(--color-ink)" strokeWidth="1.8" />
      <text x="53" y="68" fill="var(--color-ink)" fontFamily="Inter, sans-serif" fontSize="10" fontWeight="700">
        12V
      </text>
      <path d="M225 32V48L217 54L233 64L217 74L225 80V96" stroke="var(--color-blue)" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="290" cy="32" r="4" fill="var(--color-orange)" />
      <circle cx="290" cy="96" r="4" fill="var(--color-orange)" />
      <text x="142" y="18" fill="var(--color-ink)" fontFamily="Inter, sans-serif" fontSize="10" fontWeight="600">
        R₁ = {resistance} Ω
      </text>
      <text x="240" y="68" fill="var(--color-blue)" fontFamily="Inter, sans-serif" fontSize="10" fontWeight="600">
        R₂ = 12 Ω
      </text>
    </svg>
  );
};
