import React, { useMemo, useState } from "react";

/**
 * Intelligent Decision Support System (IDSS) — simple base
 * ----------------------------------------------------------
 * A self-contained multi-criteria decision support tool built on the
 * Weighted Sum Model (WSM):
 *
 *      score(alternative) = Σ ( criterionScore × criterionWeight ) / Σ weights
 *
 * Users define criteria (with weights), define alternatives, score each
 * alternative against each criterion (0–10), and the system ranks the
 * alternatives and recommends the top one. Every ranking bar is drawn as a
 * stacked segment per criterion, so the math behind the recommendation is
 * always visible — nothing is a black box.
 *
 * Drop this component into any React app (Vite, Create React App, Next.js).
 * No external UI libraries required — only React itself.
 */

// ---------- Design tokens (kept local so the file is fully portable) ----------
const theme = {
  bg: "#12181f",
  panel: "#1c2530",
  panelAlt: "#212b38",
  line: "#2e3a48",
  ink: "#eef2f6",
  inkDim: "#93a3b5",
  inkFaint: "#5c6b7d",
  signal: "#e9a23b", // amber — top recommendation
  calc: "#3fae82", // teal-green — positive weight of contribution
  danger: "#d96a6a",
  fontDisplay: "'Space Grotesk', 'Segoe UI', sans-serif",
  fontBody: "'Inter', 'Segoe UI', sans-serif",
  fontMono: "'JetBrains Mono', 'Courier New', monospace",
};

// A small rotating palette used only to color per-criterion contribution
// segments inside the stacked ranking bars — purely categorical, not semantic.
const segmentPalette = ["#3fae82", "#4c8fe9", "#e9a23b", "#c46be0", "#e97b6b", "#5fc7d4"];

let idCounter = 1;
const nextId = () => `id-${idCounter++}`;

// ---------- Sample starting data so the tool is usable immediately ----------
const initialCriteria = [
  { id: nextId(), name: "Cost efficiency", weight: 8 },
  { id: nextId(), name: "Time to deliver", weight: 6 },
  { id: nextId(), name: "Risk level", weight: 7 },
  { id: nextId(), name: "Strategic fit", weight: 9 },
];

function makeAlternative(name, scores) {
  return { id: nextId(), name, scores };
}

const initialAlternatives = [
  makeAlternative("Vendor A — in-house build", { 0: 5, 1: 4, 2: 6, 3: 8 }),
  makeAlternative("Vendor B — SaaS platform", { 0: 8, 1: 9, 2: 7, 3: 6 }),
  makeAlternative("Vendor C — hybrid outsourced", { 0: 6, 1: 6, 2: 5, 3: 7 }),
];

// Re-key initial scores against actual criterion ids
function bootstrapAlternatives() {
  const ids = initialCriteria.map((c) => c.id);
  return initialAlternatives.map((alt) => {
    const scores = {};
    ids.forEach((critId, i) => {
      scores[critId] = alt.scores[i] ?? 5;
    });
    return { ...alt, scores };
  });
}

export default function IntelligentDecisionSupportSystem() {
  const [criteria, setCriteria] = useState(initialCriteria);
  const [alternatives, setAlternatives] = useState(bootstrapAlternatives);

  const totalWeight = useMemo(
    () => criteria.reduce((sum, c) => sum + Number(c.weight || 0), 0),
    [criteria]
  );

  // ---------- Core WSM calculation ----------
  const ranked = useMemo(() => {
    const rows = alternatives.map((alt) => {
      const contributions = criteria.map((c) => {
        const rawScore = Number(alt.scores[c.id] ?? 0);
        const weighted = rawScore * Number(c.weight || 0);
        return { criterionId: c.id, name: c.name, rawScore, weighted };
      });
      const weightedTotal = contributions.reduce((s, c) => s + c.weighted, 0);
      const normalizedScore = totalWeight > 0 ? weightedTotal / totalWeight : 0;
      return { ...alt, contributions, weightedTotal, normalizedScore };
    });
    return rows.sort((a, b) => b.normalizedScore - a.normalizedScore);
  }, [alternatives, criteria, totalWeight]);

  const maxWeightedTotal = Math.max(1, ...ranked.map((r) => r.weightedTotal));

  // ---------- Mutators ----------
  const updateCriterionName = (id, name) =>
    setCriteria((cs) => cs.map((c) => (c.id === id ? { ...c, name } : c)));

  const updateCriterionWeight = (id, weight) =>
    setCriteria((cs) =>
      cs.map((c) => (c.id === id ? { ...c, weight: clamp(weight, 0, 10) } : c))
    );

  const addCriterion = () =>
    setCriteria((cs) => [...cs, { id: nextId(), name: "New criterion", weight: 5 }]);

  const removeCriterion = (id) => {
    setCriteria((cs) => cs.filter((c) => c.id !== id));
    setAlternatives((as) =>
      as.map((a) => {
        const scores = { ...a.scores };
        delete scores[id];
        return { ...a, scores };
      })
    );
  };

  const updateAlternativeName = (id, name) =>
    setAlternatives((as) => as.map((a) => (a.id === id ? { ...a, name } : a)));

  const updateScore = (altId, critId, value) =>
    setAlternatives((as) =>
      as.map((a) =>
        a.id === altId
          ? { ...a, scores: { ...a.scores, [critId]: clamp(value, 0, 10) } }
          : a
      )
    );

  const addAlternative = () =>
    setAlternatives((as) => [
      ...as,
      {
        id: nextId(),
        name: `Option ${as.length + 1}`,
        scores: Object.fromEntries(criteria.map((c) => [c.id, 5])),
      },
    ]);

  const removeAlternative = (id) =>
    setAlternatives((as) => as.filter((a) => a.id !== id));

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <p style={styles.eyebrow}>Intelligent Decision Support System</p>
        <h1 style={styles.title}>Weigh what matters. See why it wins.</h1>
        <p style={styles.subtitle}>
          Set criteria and weights on the left, score each option, and the
          ranking on the right updates live — every bar shows exactly which
          criterion earned an option its place.
        </p>
      </header>

      <div style={styles.grid}>
        {/* ---------------- LEFT: Criteria & scoring ---------------- */}
        <section style={styles.panel}>
          <PanelHeading label="1 · Criteria & weights" hint={`Total weight: ${totalWeight}`} />
          {criteria.map((c) => (
            <div key={c.id} style={styles.critRow}>
              <input
                style={styles.textInput}
                value={c.name}
                onChange={(e) => updateCriterionName(c.id, e.target.value)}
              />
              <input
                type="range"
                min={0}
                max={10}
                value={c.weight}
                onChange={(e) => updateCriterionWeight(c.id, Number(e.target.value))}
                style={styles.slider}
              />
              <span style={styles.weightBadge}>{c.weight}</span>
              <button
                aria-label={`Remove ${c.name}`}
                onClick={() => removeCriterion(c.id)}
                style={styles.iconBtn}
              >
                ×
              </button>
            </div>
          ))}
          <button style={styles.addBtn} onClick={addCriterion}>
            + Add criterion
          </button>

          <div style={styles.divider} />

          <PanelHeading label="2 · Score each option" hint="0 (poor) – 10 (excellent)" />
          {alternatives.map((alt) => (
            <div key={alt.id} style={styles.altBlock}>
              <div style={styles.altHeaderRow}>
                <input
                  style={{ ...styles.textInput, fontWeight: 500 }}
                  value={alt.name}
                  onChange={(e) => updateAlternativeName(alt.id, e.target.value)}
                />
                <button
                  aria-label={`Remove ${alt.name}`}
                  onClick={() => removeAlternative(alt.id)}
                  style={styles.iconBtn}
                >
                  ×
                </button>
              </div>
              <div style={styles.scoreGrid}>
                {criteria.map((c) => (
                  <label key={c.id} style={styles.scoreLabel}>
                    <span style={styles.scoreLabelText}>{c.name}</span>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={alt.scores[c.id] ?? 0}
                      onChange={(e) =>
                        updateScore(alt.id, c.id, Number(e.target.value))
                      }
                      style={styles.numberInput}
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
          <button style={styles.addBtn} onClick={addAlternative}>
            + Add option
          </button>
        </section>

        {/* ---------------- RIGHT: Ranking ---------------- */}
        <section style={styles.panel}>
          <PanelHeading label="3 · Ranked recommendation" hint="Weighted sum model" />
          {ranked.length === 0 && (
            <p style={{ color: theme.inkDim }}>Add an option to see a ranking.</p>
          )}
          {ranked.map((row, i) => (
            <div key={row.id} style={styles.rankRow}>
              <div style={styles.rankHeaderRow}>
                <span style={styles.rankPosition}>
                  {i === 0 ? "★" : `#${i + 1}`}
                </span>
                <span
                  style={{
                    ...styles.rankName,
                    color: i === 0 ? theme.signal : theme.ink,
                  }}
                >
                  {row.name}
                </span>
                <span style={styles.rankScore}>
                  {row.normalizedScore.toFixed(2)}
                </span>
              </div>
              <div style={styles.stackedBarTrack}>
                {row.contributions.map((contrib, ci) => {
                  const widthPct =
                    (contrib.weighted / maxWeightedTotal) * 100;
                  return (
                    <div
                      key={contrib.criterionId}
                      title={`${contrib.name}: score ${contrib.rawScore} × weight ${criteria[ci]?.weight ?? ""}`}
                      style={{
                        width: `${widthPct}%`,
                        background: segmentPalette[ci % segmentPalette.length],
                        height: "100%",
                      }}
                    />
                  );
                })}
              </div>
            </div>
          ))}

          <div style={styles.divider} />
          <p style={styles.legendHeading}>Criterion key</p>
          <div style={styles.legendWrap}>
            {criteria.map((c, i) => (
              <div key={c.id} style={styles.legendItem}>
                <span
                  style={{
                    ...styles.legendDot,
                    background: segmentPalette[i % segmentPalette.length],
                  }}
                />
                <span style={styles.legendText}>{c.name}</span>
              </div>
            ))}
          </div>

          {ranked[0] && (
            <div style={styles.recommendCard}>
              <p style={styles.recommendEyebrow}>Recommendation</p>
              <p style={styles.recommendName}>{ranked[0].name}</p>
              <p style={styles.recommendReason}>
                Highest weighted score at {ranked[0].normalizedScore.toFixed(2)} / 10,
                driven most by{" "}
                {topDriver(ranked[0], criteria)}.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

// ---------- Small presentational helper ----------
function PanelHeading({ label, hint }) {
  return (
    <div style={styles.panelHeadingRow}>
      <h2 style={styles.panelHeading}>{label}</h2>
      <span style={styles.panelHint}>{hint}</span>
    </div>
  );
}

// ---------- Helpers ----------
function clamp(value, min, max) {
  const n = Number.isFinite(value) ? value : 0;
  return Math.min(max, Math.max(min, n));
}

function topDriver(row, criteria) {
  if (!row.contributions.length) return "no scored criteria";
  const best = [...row.contributions].sort((a, b) => b.weighted - a.weighted)[0];
  return `“${best.name}”`;
}

// ---------- Inline styles (kept in one place for easy re-theming) ----------
const styles = {
  page: {
    minHeight: "100vh",
    background: theme.bg,
    color: theme.ink,
    fontFamily: theme.fontBody,
    padding: "48px 40px 80px",
    boxSizing: "border-box",
  },
  header: { maxWidth: 760, marginBottom: 40 },
  eyebrow: {
    fontFamily: theme.fontMono,
    fontSize: 12,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: theme.calc,
    margin: 0,
  },
  title: {
    fontFamily: theme.fontDisplay,
    fontSize: 34,
    fontWeight: 600,
    margin: "10px 0 12px",
    lineHeight: 1.15,
  },
  subtitle: { fontSize: 15, lineHeight: 1.6, color: theme.inkDim, margin: 0 },
  grid: {
    display: "grid",
    gridTemplateColumns: "minmax(320px, 1fr) minmax(320px, 1fr)",
    gap: 24,
    alignItems: "start",
  },
  panel: {
    background: theme.panel,
    border: `1px solid ${theme.line}`,
    borderRadius: 12,
    padding: "22px 24px 26px",
  },
  panelHeadingRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 14,
  },
  panelHeading: {
    fontFamily: theme.fontDisplay,
    fontSize: 16,
    fontWeight: 600,
    margin: 0,
  },
  panelHint: {
    fontFamily: theme.fontMono,
    fontSize: 12,
    color: theme.inkFaint,
  },
  divider: {
    height: 1,
    background: theme.line,
    margin: "22px 0",
    border: "none",
  },
  critRow: {
    display: "grid",
    gridTemplateColumns: "1fr 100px 28px 24px",
    gap: 10,
    alignItems: "center",
    marginBottom: 10,
  },
  textInput: {
    background: theme.panelAlt,
    border: `1px solid ${theme.line}`,
    borderRadius: 6,
    color: theme.ink,
    fontSize: 13,
    padding: "8px 10px",
    fontFamily: theme.fontBody,
  },
  slider: { width: "100%" },
  weightBadge: {
    fontFamily: theme.fontMono,
    fontSize: 13,
    textAlign: "center",
    color: theme.calc,
  },
  iconBtn: {
    background: "transparent",
    border: `1px solid ${theme.line}`,
    borderRadius: 6,
    color: theme.inkDim,
    cursor: "pointer",
    fontSize: 14,
    lineHeight: "20px",
    width: 24,
    height: 24,
  },
  addBtn: {
    background: "transparent",
    border: `1px dashed ${theme.line}`,
    borderRadius: 8,
    color: theme.inkDim,
    cursor: "pointer",
    fontSize: 13,
    padding: "8px 14px",
    marginTop: 4,
  },
  altBlock: {
    background: theme.panelAlt,
    border: `1px solid ${theme.line}`,
    borderRadius: 10,
    padding: "14px 16px",
    marginBottom: 12,
  },
  altHeaderRow: {
    display: "flex",
    gap: 10,
    alignItems: "center",
    marginBottom: 10,
  },
  scoreGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: 10,
  },
  scoreLabel: { display: "flex", flexDirection: "column", gap: 4 },
  scoreLabelText: { fontSize: 11, color: theme.inkFaint },
  numberInput: {
    background: theme.panel,
    border: `1px solid ${theme.line}`,
    borderRadius: 6,
    color: theme.ink,
    fontFamily: theme.fontMono,
    fontSize: 13,
    padding: "6px 8px",
    width: "100%",
    boxSizing: "border-box",
  },
  rankRow: { marginBottom: 18 },
  rankHeaderRow: {
    display: "flex",
    alignItems: "baseline",
    gap: 10,
    marginBottom: 6,
  },
  rankPosition: {
    fontFamily: theme.fontMono,
    fontSize: 13,
    color: theme.signal,
    width: 24,
  },
  rankName: { fontSize: 14, fontWeight: 500, flex: 1 },
  rankScore: { fontFamily: theme.fontMono, fontSize: 14, color: theme.calc },
  stackedBarTrack: {
    display: "flex",
    height: 10,
    borderRadius: 5,
    overflow: "hidden",
    background: theme.panelAlt,
  },
  legendHeading: {
    fontSize: 12,
    color: theme.inkFaint,
    margin: "0 0 8px",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  legendWrap: { display: "flex", flexWrap: "wrap", gap: "8px 16px" },
  legendItem: { display: "flex", alignItems: "center", gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 2 },
  legendText: { fontSize: 12, color: theme.inkDim },
  recommendCard: {
    marginTop: 22,
    background: "rgba(233,162,59,0.08)",
    border: `1px solid rgba(233,162,59,0.4)`,
    borderRadius: 10,
    padding: "16px 18px",
  },
  recommendEyebrow: {
    fontFamily: theme.fontMono,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    color: theme.signal,
    margin: "0 0 4px",
  },
  recommendName: {
    fontFamily: theme.fontDisplay,
    fontSize: 18,
    fontWeight: 600,
    margin: "0 0 6px",
  },
  recommendReason: { fontSize: 13, color: theme.inkDim, margin: 0, lineHeight: 1.5 },
};
