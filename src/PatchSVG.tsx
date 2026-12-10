import type { Patch } from "./Patch";

interface PatchSVGProps {
  patch: Patch;
}

export const PatchSVG = ({ patch }: PatchSVGProps) => {
  const fillColor = generatePatchColor(patch.name);
  const cellSize = 20;
  const buttonRadius = 5;

  const shape = patch.shape;

  const buttonPositions = [];
  let buttonsPlaced = 0;
  for (let rowIndex = 0; rowIndex < shape.length; rowIndex++) {
    for (let colIndex = 0; colIndex < shape[rowIndex].length; colIndex++) {
      if (shape[rowIndex][colIndex] && buttonsPlaced < patch.buttons) {
        buttonPositions.push({
          x: colIndex * cellSize + cellSize / 2,
          y: rowIndex * cellSize + cellSize / 2,
        });
        buttonsPlaced++;
      }
    }
  }

  return (
    <svg
      width={shape[0].length * cellSize}
      height={shape.length * cellSize}
      viewBox={`0 0 ${shape[0].length * cellSize} ${shape.length * cellSize}`}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {shape.map((row: boolean[], rowIndex: number) =>
        row.map((cell: boolean, colIndex: number) => (
          <rect
            key={`${rowIndex}-${colIndex}`}
            x={colIndex * cellSize}
            y={rowIndex * cellSize}
            width={cellSize}
            height={cellSize}
            fill={cell ? fillColor : undefined}
            className={cell ? undefined : "patch-cell-empty"}
            stroke="none"
          />
        )),
      )}
      {buttonPositions.map(
        (position: { x: number; y: number }, index: number) => (
          <circle
            key={`button-${index}`}
            cx={position.x}
            cy={position.y}
            r={buttonRadius}
            fill="rgba(255,255,255,0.85)"
            stroke="rgba(0,0,0,0.25)"
            strokeWidth={1}
          />
        ),
      )}
    </svg>
  );
};

function generatePatchColor(str: string): string {
  const seed1 = seedFromString(str);
  const seed2 = seedFromString(str + str);
  const seed3 = seedFromString(str + str + str);

  const hue = Math.abs(seed1) % 360;
  const saturation = 55 + (Math.abs(seed2) % 20);
  const lightness = 48 + (Math.abs(seed3) % 14);
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

function seedFromString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return hash;
}
