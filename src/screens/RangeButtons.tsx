import { RANGE_NAMES, type RangeName } from "../netWorth/ranges";

type RangeButtonsProps = {
  range: RangeName;
  onChange: (range: RangeName) => void;
};

export function RangeButtons({ range, onChange }: RangeButtonsProps) {
  return (
    <div className="ranges" role="group" aria-label="Date range">
      {RANGE_NAMES.map((name) => (
        <button
          key={name}
          aria-pressed={name === range}
          onClick={() => onChange(name)}
        >
          <span>{name}</span>
        </button>
      ))}
    </div>
  );
}
