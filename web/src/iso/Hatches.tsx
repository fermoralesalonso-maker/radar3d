// Rayados de corte: material principal a 45° y pieza vecina a -45°.
export function Hatches({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={`${id}-hatch`} width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="3.2" stroke="var(--anatomy-lo)" strokeWidth="0.45" />
      </pattern>
      <pattern id={`${id}-alt`} width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <line x1="0" y1="0" x2="0" y2="2.4" stroke="var(--anatomy-mid)" strokeWidth="0.45" />
      </pattern>
    </defs>
  )
}
