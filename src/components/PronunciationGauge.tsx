import type { Closeness, Comparison } from "../pronunciation";
import { useStore } from "../store";

const LEVELS: Closeness[] = ["far", "close", "veryClose"];
const CHART_WIDTH = 280;
const CHART_HEIGHT = 72;
/** The chart always spans at least this many semitones, so a flat tone looks flat. */
const MIN_SPAN = 8;

/** SVG path through the voiced stretches of a contour; gaps stay gaps. */
function contourPath(values: (number | null)[], low: number, high: number): string {
  const last = Math.max(1, values.length - 1);
  let path = "";
  let drawing = false;
  values.forEach((value, i) => {
    if (value === null) {
      drawing = false;
      return;
    }
    const x = (i / last) * CHART_WIDTH;
    const y = CHART_HEIGHT - ((value - low) / (high - low)) * CHART_HEIGHT;
    path += `${drawing ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    drawing = true;
  });
  return path;
}

function ToneChart({ contour }: { contour: Comparison["contour"] }) {
  const { t } = useStore();
  const voiced = [...contour.reference, ...contour.attempt].filter((v): v is number => v !== null);
  if (voiced.length === 0) return null;
  const middle = (Math.max(...voiced) + Math.min(...voiced)) / 2;
  const span = Math.max(MIN_SPAN, Math.max(...voiced) - Math.min(...voiced) + 2);
  const low = middle - span / 2;
  const high = middle + span / 2;
  return (
    <figure className="tone-chart">
      <figcaption>
        <span>{t.exercise.toneChart}</span>
        <span className="tone-legend">
          <i className="tone-swatch tone-reference" /> {t.exercise.sample}
          <i className="tone-swatch tone-attempt" /> {t.exercise.compareYou}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} preserveAspectRatio="none" role="img" aria-label={t.exercise.toneChart}>
        <path className="tone-reference" d={contourPath(contour.reference, low, high)} />
        <path className="tone-attempt" d={contourPath(contour.attempt, low, high)} />
      </svg>
    </figure>
  );
}

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div className="gauge-bar">
      <span>{label}</span>
      <div className="progress">
        <div className="progress-fill" style={{ transform: `scaleX(${value / 100})` }} />
      </div>
      <span className="gauge-value">{value}</span>
    </div>
  );
}

/** How close the learner's recording is to the word's stored recording. */
export function PronunciationGauge({ result }: { result: Comparison }) {
  const { t } = useStore();
  const level = LEVELS.indexOf(result.closeness);
  return (
    <div className={`gauge gauge-${result.closeness}`} role="status">
      <div className="gauge-head">
        <strong>{t.exercise.closeness[result.closeness]}</strong>
        <div className="gauge-meter" aria-hidden="true">
          {LEVELS.map((name, i) => (
            <span key={name} className={i <= level ? "is-on" : ""} />
          ))}
        </div>
      </div>
      <Bar label={t.exercise.compareSounds} value={result.sounds} />
      {result.tone !== null && <Bar label={t.exercise.compareTone} value={result.tone} />}
      {result.tone !== null && <ToneChart contour={result.contour} />}
      <p className="gauge-note">{t.exercise.compareNote}</p>
    </div>
  );
}
