interface ProgressSliderProps {
  value: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
  showLabel?: boolean;
}

export default function ProgressSlider({
  value,
  onChange,
  disabled = false,
  showLabel = true,
}: ProgressSliderProps) {
  const getColor = (val: number) => {
    if (val >= 70) return { track: 'bg-success', text: 'text-success', shadow: 'shadow-success/20' };
    if (val >= 30) return { track: 'bg-warning', text: 'text-warning', shadow: 'shadow-warning/20' };
    return { track: 'bg-danger', text: 'text-danger', shadow: 'shadow-danger/20' };
  };

  const colors = getColor(value);

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-text-secondary">Tiến độ</span>
          <span className={`text-lg font-bold ${colors.text}`}>{value}%</span>
        </div>
      )}
      <div className="relative">
        {/* Track background */}
        <div className="w-full h-3 bg-bg-primary rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${colors.track}`}
            style={{ width: `${value}%` }}
          />
        </div>

        {/* Slider input */}
        {!disabled && onChange && (
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            className="absolute inset-0 w-full h-3 opacity-0 cursor-pointer"
          />
        )}
      </div>

      {/* Step markers */}
      {!disabled && (
        <div className="flex justify-between mt-1 px-0.5">
          {[0, 25, 50, 75, 100].map((step) => (
            <span
              key={step}
              className={`text-xs ${value >= step ? colors.text : 'text-text-muted'}`}
            >
              {step}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
