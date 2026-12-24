"use client";
import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Fab from "@mui/material/Fab";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import { useStore } from "@/lib/store";
import { fmtMonthYear, fmtTime, oversStr, teamScoreIn, type Match } from "@/lib/cricket";
import { shareTextScorecard } from "@/lib/share";
import { FilterChip, SwipeableMatchRow, TeamBadge } from "./ui";

type FilterKey = "all" | "full" | "quick" | "single" | "live";

export default function MatchesTab({
  onOpenMatch,
  onResumeScoring,
  onNewMatch,
  onToast,
}: {
  onOpenMatch: (id: string) => void;
  onResumeScoring: (id: string) => void;
  onNewMatch: () => void;
  onToast: (msg: string) => void;
}) {
  const { state, removeMatch } = useStore();
  const [filter, setFilter] = useState<FilterKey>("all");

  const sorted = useMemo(() => [...state.matches].sort((a, b) => +new Date(b.date) - +new Date(a.date)), [state.matches]);
  const fullCount = sorted.filter((m) => (m.mode ?? "full") === "full").length;
  const quickCount = sorted.filter((m) => m.mode === "quick").length;
  const singleCount = sorted.filter((m) => m.mode === "single").length;
  const liveCount = sorted.filter((m) => m.status === "live").length;

  const now = new Date();
  const thisMonthCount = sorted.filter((m) => {
    const d = new Date(m.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const filtered = useMemo(() => {
    if (filter === "all") return sorted;
    if (filter === "live") return sorted.filter((m) => m.status === "live");
    if (filter === "full") return sorted.filter((m) => (m.mode ?? "full") === "full");
    if (filter === "quick") return sorted.filter((m) => m.mode === "quick");
    return sorted.filter((m) => m.mode === "single");
  }, [sorted, filter]);

  // Group by month/year (e.g. "December 2026")
  const grouped = useMemo(() => {
    const map = new Map<string, Match[]>();
    for (const m of filtered) {
      const key = fmtMonthYear(m.date);
      const arr = map.get(key) ?? [];
      arr.push(m);
      map.set(key, arr);
    }
    return [...map.entries()];
  }, [filtered]);

  return (
    <Box className="anim-tab" sx={{ pb: 12, pt: 1.8, px: 2 }}>
      {/* Header */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
        <Typography sx={{ fontWeight: 900, fontSize: "1.7rem", color: "var(--ivory)", letterSpacing: "-0.03em" }}>Matches</Typography>
        <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>
          Swipe left for Share / Delete
        </Typography>
      </Box>

      {/* 3 Summary Stat Tiles (Exact Match to Screenshot 152503!) */}
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1.2, mb: 2 }}>
        {[
          { val: sorted.length, label: "Matches" },
          { val: fullCount, label: "Full" },
          { val: thisMonthCount, label: "This month" },
        ].map((s, idx) => (
          <Box
            key={s.label}
            className="anim-stagger"
            style={{ "--i": idx } as React.CSSProperties}
            sx={{
              p: 1.7,
              borderRadius: "18px",
              bgcolor: "var(--sc)",
              border: "1px solid var(--gully-border)",
            }}
          >
            <Typography sx={{ fontWeight: 900, fontSize: "1.85rem", lineHeight: 1.05, color: "var(--ivory)" }}>{s.val}</Typography>
            <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>
              {s.label}
            </Typography>
          </Box>
        ))}
      </Box>

      {/* Filter Chips (All 15 / Full 12 / Quick 2 / Single Player 1 / Live) */}
      <Box sx={{ display: "flex", gap: 1, overflowX: "auto", pb: 1, mb: 1.5 }}>
        <FilterChip label="All" count={sorted.length} active={filter === "all"} onClick={() => setFilter("all")} />
        <FilterChip label="Full" count={fullCount} active={filter === "full"} onClick={() => setFilter("full")} />
        <FilterChip label="Quick" count={quickCount} active={filter === "quick"} onClick={() => setFilter("quick")} />
        <FilterChip label="Single Player" count={singleCount} active={filter === "single"} onClick={() => setFilter("single")} />
        {liveCount > 0 && <FilterChip label="Live" count={liveCount} active={filter === "live"} onClick={() => setFilter("live")} />}
      </Box>

      {/* Grouped Match List */}
      {grouped.length === 0 ? (
        <Box sx={{ py: 8, textAlign: "center" }}>
          <Typography sx={{ fontSize: "2.4rem", mb: 1 }}>🏏</Typography>
          <Typography sx={{ fontWeight: 700, color: "var(--ivory)" }}>No matches in this filter</Typography>
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 0.5 }}>
            Tap the green + button below to start a Quick, Full, or Single Player match.
          </Typography>
        </Box>
      ) : (
        grouped.map(([monthLabel, list]) => (
          <Box key={monthLabel} sx={{ mb: 2 }}>
            <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--on-surface-variant)", mb: 1.3, px: 0.3 }}>
              {monthLabel}
            </Typography>

            {list.map((m) => {
              const isLive = m.status === "live";
              const modeLabel = m.mode === "single" ? "Single Player" : m.mode === "quick" ? "Quick Match" : "Full Match";
              const s0 = teamScoreIn(m, 0);
              const s1 = teamScoreIn(m, 1);
              const spEntries = m.mode === "single" ? m.singlePlayer?.entries ?? [] : [];
              const spTop = spEntries
                .map((e) => ({
                  name: e.playerName,
                  runs: e.balls.reduce((a, b) => a + b.runs, 0),
                  balls: e.balls.length,
                }))
                .sort((a, b) => b.runs - a.runs)[0];

              return (
                <SwipeableMatchRow
                  key={m.id}
                  onTap={() => (isLive ? onResumeScoring(m.id) : onOpenMatch(m.id))}
                  onShare={async () => {
                    const r = await shareTextScorecard(m);
                    onToast(r === "copied" ? "Scorecard copied!" : "Scorecard shared!");
                  }}
                  onDelete={() => {
                    removeMatch(m.id);
                    onToast("Match deleted");
                  }}
                >
                  {/* Top time + mode pill */}
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.3 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                      <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>
                        {fmtTime(m.date)}
                      </Typography>
                      {m.ground && (
                        <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                          · {m.ground}
                        </Typography>
                      )}
                    </Box>
                    <Box
                      sx={{
                        px: 1.2,
                        py: 0.3,
                        borderRadius: "999px",
                        bgcolor: isLive ? "rgba(220,38,38,0.18)" : "var(--sc-high)",
                        color: isLive ? "#FF6B6B" : "var(--on-surface-variant)",
                        fontSize: "0.72rem",
                        fontWeight: 800,
                        display: "flex",
                        alignItems: "center",
                        gap: 0.6,
                      }}
                    >
                      {isLive && <Box className="live-dot" sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: "#EF4444" }} />}
                      {isLive ? "LIVE" : modeLabel}
                    </Box>
                  </Box>

                  {m.mode === "single" ? (
                    <Box>
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--ivory)" }}>
                          Single Player ({spEntries.length} batters)
                        </Typography>
                        <Typography sx={{ fontWeight: 800, fontSize: "1.2rem", color: "var(--green-bright)" }}>
                          {spTop ? `${spTop.runs} (${spTop.balls})` : "—"}
                        </Typography>
                      </Box>
                      <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", display: "block", mt: 0.4 }}>
                        {m.resultText || `Top scorer: ${spTop?.name ?? "—"}`}
                      </Typography>
                    </Box>
                  ) : (
                    <Box>
                      {/* Team 0 */}
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.9 }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, minWidth: 0 }}>
                          <TeamBadge code={m.teams[0].short} color={m.teams[0].color} size={32} fontSize={11} />
                          <Typography noWrap sx={{ fontWeight: 800, fontSize: "1.02rem", color: m.winnerIdx === 1 ? "#9FB0A4" : "var(--ivory)" }}>
                            {m.teams[0].name}
                          </Typography>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.6 }}>
                          <Typography sx={{ fontWeight: 900, fontSize: "1.38rem", color: m.winnerIdx === 1 ? "#9FB0A4" : "var(--ivory)" }}>
                            {s0.runs}/{s0.wkts}
                          </Typography>
                          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>
                            ({oversStr(s0.balls)})
                          </Typography>
                        </Box>
                      </Box>

                      {/* Team 1 */}
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, minWidth: 0 }}>
                          <TeamBadge code={m.teams[1].short} color={m.teams[1].color} size={32} fontSize={11} />
                          <Typography noWrap sx={{ fontWeight: 800, fontSize: "1.02rem", color: m.winnerIdx === 0 ? "#9FB0A4" : "var(--ivory)" }}>
                            {m.teams[1].name}
                          </Typography>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.6 }}>
                          <Typography sx={{ fontWeight: 900, fontSize: "1.38rem", color: m.winnerIdx === 0 ? "#9FB0A4" : "var(--ivory)" }}>
                            {s1.runs}/{s1.wkts}
                          </Typography>
                          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>
                            ({oversStr(s1.balls)})
                          </Typography>
                        </Box>
                      </Box>

                      {m.resultText && (
                        <Typography sx={{ fontSize: "0.84rem", fontWeight: 700, color: isLive ? "#EF5350" : "var(--green-bright)", mt: 0.4 }}>
                          {m.resultText}
                        </Typography>
                      )}
                    </Box>
                  )}
                </SwipeableMatchRow>
              );
            })}
          </Box>
        ))
      )}

      {/* Floating + New Match FAB */}
      <Fab
        onClick={onNewMatch}
        variant="extended"
        className="anim-pop"
        sx={{
          position: "fixed",
          bottom: 76,
          right: 20,
          zIndex: 20,
          bgcolor: "var(--primary)",
          color: "var(--on-primary)",
          fontWeight: 800,
          px: 2.4,
          gap: 0.6,
          boxShadow: "0 10px 26px rgba(34,196,75,0.38)",
          "&:hover": { bgcolor: "var(--green-bright)" },
        }}
      >
        <AddRoundedIcon />
        New Match
      </Fab>
    </Box>
  );
}
