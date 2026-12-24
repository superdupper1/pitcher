"use client";
import { useMemo } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import { useStore } from "@/lib/store";
import { computeTeamDeepAnalytics } from "@/lib/analytics";
import { fmtDate, fmtNum } from "@/lib/cricket";
import { GullyCard, GullyHeader, PlayerAvatar, TeamBadge } from "./ui";

export default function TeamProfileView({
  teamId,
  onBack,
  onOpenPlayer,
  onOpenMatch,
  onEditTeam,
  onToast,
}: {
  teamId: string;
  onBack: () => void;
  onOpenPlayer: (id: string) => void;
  onOpenMatch: (id: string) => void;
  onEditTeam: (teamId: string) => void;
  onToast: (msg: string) => void;
}) {
  const { state } = useStore();
  const team = state.teams.find((t) => t.id === teamId);
  const analytics = useMemo(() => computeTeamDeepAnalytics(teamId, state.matches), [teamId, state.matches]);

  if (!team) {
    return (
      <Box sx={{ p: 2 }}>
        <GullyHeader title="Team" onBack={onBack} />
        <Typography sx={{ color: "var(--on-surface-variant)", mt: 3 }}>Team not found.</Typography>
      </Box>
    );
  }

  const recentMatches = state.matches
    .filter((m) => m.teams.some((t) => t.id === teamId))
    .sort((a, b) => +new Date(b.date) - +new Date(a.date))
    .slice(0, 6);

  const weVsOpp = analytics?.weVsOpponent ?? [];
  const maxDual = Math.max(10, ...weVsOpp.flatMap((x) => [x.ourScore, x.oppScore]));

  const rrTrend = analytics?.runRateTrend ?? [];
  const maxRR = Math.max(12, ...rrTrend.flatMap((x) => [x.ourRR, x.oppRR]));

  const extrasList = analytics?.extrasGivenAway ?? [];
  const maxExtras = Math.max(3, ...extrasList.map((x) => x.extras));

  const rs = analytics?.runSources;
  const sb = analytics?.scorerBreakdown;
  const bf = analytics?.battingFirstOrChasing;

  return (
    <Box className="anim-slide-in" sx={{ pb: 10, px: 2 }}>
      <GullyHeader
        title="Team"
        onBack={onBack}
        right={
          <>
            <Button size="small" onClick={() => onToast(`${team.name}: ${analytics?.won ?? 0}W ${analytics?.lost ?? 0}L`)} sx={{ minWidth: 36, px: 1, color: "var(--ivory)" }}>
              <ShareRoundedIcon fontSize="small" />
            </Button>
            <Button
              size="small"
              startIcon={<EditRoundedIcon fontSize="small" />}
              onClick={() => onEditTeam(team.id)}
              sx={{ bgcolor: "var(--sc-high)", color: "var(--ivory)", borderRadius: "999px", fontWeight: 800, px: 1.6 }}
            >
              Edit
            </Button>
          </>
        }
      />

      {/* HERO TEAM CARD (Exact Match to Screenshot 153516!) */}
      <GullyCard hero index={0} sx={{ mb: 2, borderTop: `5px solid ${team.color}`, p: 2.4 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.6, mb: 2 }}>
          <TeamBadge code={team.short} color={team.color} size={62} fontSize={22} />
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 900, fontSize: "1.7rem", color: "var(--ivory)", lineHeight: 1.15, letterSpacing: "-0.02em" }}>
              {team.name}
            </Typography>
            <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 0.3 }}>
              {team.short}. {analytics?.played ?? 0} full matches
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1.5, mb: 1.5 }}>
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 2 }}>
            <Box>
              <Box component="span" sx={{ fontWeight: 900, fontSize: "2.3rem", color: "var(--ivory)", mr: 0.6 }}>
                {analytics?.won ?? 0}
              </Box>
              <Typography component="span" sx={{ fontWeight: 700, color: "var(--on-surface-variant)" }}>
                won
              </Typography>
            </Box>
            <Box>
              <Box component="span" sx={{ fontWeight: 900, fontSize: "2.3rem", color: "#A5B6AA", mr: 0.6 }}>
                {analytics?.lost ?? 0}
              </Box>
              <Typography component="span" sx={{ fontWeight: 700, color: "var(--on-surface-variant)" }}>
                lost
              </Typography>
            </Box>
          </Box>

          {/* Form pills L L W W L */}
          <Box sx={{ display: "flex", gap: 0.7 }}>
            {(analytics?.form ?? []).map((f, i) => (
              <Box
                key={i}
                sx={{
                  width: 34,
                  height: 34,
                  borderRadius: "10px",
                  bgcolor: f === "W" ? "#097A0A" : f === "L" ? "#DC2626" : "#475569",
                  color: "#FFF",
                  fontWeight: 800,
                  fontSize: "0.9rem",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                {f}
              </Box>
            ))}
          </Box>
        </Box>

        <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
          Win rate <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>{analytics?.winPct ?? 0}%</Box>&nbsp;&nbsp; Tied{" "}
          <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>{analytics?.tied ?? 0}</Box>&nbsp;&nbsp; No result{" "}
          <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>{analytics?.noResult ?? 0}</Box>
        </Typography>
      </GullyCard>

      {/* WE SCORED vs OPPONENT SCORED (Exact Match to Screenshot 153532!) */}
      {weVsOpp.length > 0 && (
        <GullyCard index={1} sx={{ mb: 2 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)" }}>We scored vs Opponent scored</Typography>
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mb: 2 }}>
            Our score in green, opponent in gray across recent matches.
          </Typography>

          <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 0.8, height: 150, pt: 2 }}>
            {weVsOpp.map((d, idx) => {
              const hOur = Math.max(12, Math.round((d.ourScore / maxDual) * 104));
              const hOpp = Math.max(12, Math.round((d.oppScore / maxDual) * 104));
              return (
                <Box
                  key={d.matchId}
                  onClick={() => onOpenMatch(d.matchId)}
                  sx={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 0.5, minWidth: 0, cursor: "pointer" }}
                >
                  <Box sx={{ display: "flex", alignItems: "flex-end", gap: 0.4, width: "100%", justifyContent: "center", height: 108 }}>
                    <Box
                      className="bar-grow"
                      style={{ animationDelay: `${idx * 40}ms` }}
                      sx={{ width: "42%", maxWidth: 14, height: hOur, bgcolor: d.result === "W" ? "#097A0A" : "#1976D2", borderRadius: "4px 4px 2px 2px" }}
                    />
                    <Box
                      className="bar-grow"
                      style={{ animationDelay: `${idx * 40 + 30}ms` }}
                      sx={{ width: "42%", maxWidth: 14, height: hOpp, bgcolor: "#64748B", borderRadius: "4px 4px 2px 2px" }}
                    />
                  </Box>
                  <Box
                    sx={{
                      px: 0.5,
                      py: 0.1,
                      borderRadius: "5px",
                      bgcolor: d.result === "W" ? "#097A0A" : "#DC2626",
                      color: "#FFF",
                      fontWeight: 800,
                      fontSize: "0.62rem",
                    }}
                  >
                    {d.result}
                  </Box>
                  <Typography variant="caption" noWrap sx={{ color: "var(--on-surface-variant)", fontSize: "0.62rem" }}>
                    {d.oppShort}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </GullyCard>
      )}

      {/* RUN RATE, OURS AND THEIRS SVG LINE CHART (Exact Match to Screenshot 153549!) */}
      {rrTrend.length > 0 && (
        <GullyCard index={2} sx={{ mb: 2 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)" }}>Run rate, ours and theirs</Typography>
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mb: 1.2 }}>
            Our line above theirs means we scored faster.
          </Typography>

          <Box sx={{ display: "flex", gap: 2, mb: 1.4 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
              <Box sx={{ width: 16, height: 3.5, borderRadius: 2, bgcolor: "#022EA6" }} />
              <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                Our run rate
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
              <Box sx={{ width: 16, height: 3, borderRadius: 2, bgcolor: "#94A3B8" }} />
              <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                Opponent&apos;s run rate
              </Typography>
            </Box>
          </Box>

          <RunRateLineChart points={rrTrend} maxRR={maxRR} teamColor={team.color} />
        </GullyCard>
      )}

      {/* EXTRAS WE GIVE AWAY (Exact Match to Screenshot 153604!) */}
      {extrasList.length > 0 && (
        <GullyCard index={3} sx={{ mb: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mb: 0.4 }}>
            <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)" }}>Extras we give away</Typography>
            <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", fontWeight: 700 }}>
              Avg {fmtNum(analytics?.avgExtras ?? 0, 1)}
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mb: 1.8 }}>
            Wides &amp; no-balls conceded per match (lower is tighter).
          </Typography>

          <Box sx={{ display: "flex", alignItems: "flex-end", gap: 0.9, height: 118 }}>
            {extrasList.map((e, i) => (
              <Box key={e.matchId} sx={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 0.4, minWidth: 0 }}>
                <Typography variant="caption" sx={{ fontWeight: 800, color: "#F59E0B", fontSize: "0.7rem" }}>
                  {e.extras}
                </Typography>
                <Box
                  className="bar-grow"
                  style={{ animationDelay: `${i * 45}ms` }}
                  sx={{
                    width: "100%",
                    maxWidth: 24,
                    height: Math.max(10, Math.round((e.extras / maxExtras) * 74)),
                    bgcolor: "#E58E26",
                    borderRadius: "6px 6px 3px 3px",
                  }}
                />
                <Typography variant="caption" noWrap sx={{ color: "var(--on-surface-variant)", fontSize: "0.62rem" }}>
                  {e.oppShort}
                </Typography>
              </Box>
            ))}
          </Box>
        </GullyCard>
      )}

      {/* BATTING FIRST OR CHASING (Exact Match to Screenshots 153604 & 153830!) */}
      {bf && (
        <GullyCard index={4} sx={{ mb: 2 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)", mb: 1.6 }}>Batting first or chasing</Typography>

          {[
            { label: "Batting first", data: bf.battingFirst },
            { label: "Chasing", data: bf.chasing },
          ].map((row) => (
            <Box key={row.label} sx={{ mb: 1.8 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mb: 0.7 }}>
                <Box>
                  <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>{row.label}</Typography>
                  <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                    Won {row.data.won} of {row.data.played}
                  </Typography>
                </Box>
                <Typography sx={{ fontWeight: 900, fontSize: "1.45rem", color: "var(--ivory)" }}>{row.data.pct}%</Typography>
              </Box>
              <Box sx={{ height: 8, borderRadius: 999, bgcolor: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                <Box className="bar-growx" sx={{ height: "100%", width: `${row.data.pct}%`, bgcolor: "#097A0A", borderRadius: 999 }} />
              </Box>
            </Box>
          ))}
        </GullyCard>
      )}

      {/* OUR RUNS: WHERE RUNS COME FROM + WHO SCORES OUR RUNS (Exact Match to Screenshot 153830!) */}
      {rs && rs.totalRuns > 0 && (
        <GullyCard index={5} sx={{ mb: 2 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)" }}>Where our runs come from</Typography>
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mb: 1.6 }}>
            All {rs.totalRuns} runs across {rs.matchesCount} matches.
          </Typography>

          {/* Stacked Bar */}
          <Box sx={{ display: "flex", height: 14, borderRadius: 999, overflow: "hidden", bgcolor: "var(--sc-high)", mb: 1.6 }}>
            <Box sx={{ width: `${rs.pctRunning}%`, bgcolor: "#94A3B8" }} />
            <Box sx={{ width: `${rs.pctFours}%`, bgcolor: "#097A0A" }} />
            <Box sx={{ width: `${rs.pctSixes}%`, bgcolor: "#9333EA" }} />
            <Box sx={{ width: `${rs.pctExtras}%`, bgcolor: "#E58E26" }} />
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.2 }}>
            {[
              { label: "Running", val: rs.running, pct: rs.pctRunning, color: "#94A3B8" },
              { label: "Fours", val: rs.fours, pct: rs.pctFours, color: "#097A0A" },
              { label: "Sixes", val: rs.sixes, pct: rs.pctSixes, color: "#9333EA" },
              { label: "Extras", val: rs.extras, pct: rs.pctExtras, color: "#E58E26" },
            ].map((item) => (
              <Box key={item.label} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Box sx={{ width: 10, height: 10, borderRadius: "3px", bgcolor: item.color, flexShrink: 0 }} />
                <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                  {item.label} <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>{item.val}</Box> · {item.pct}%
                </Typography>
              </Box>
            ))}
          </Box>
        </GullyCard>
      )}

      {sb && sb.segments.length > 0 && (
        <GullyCard index={6} sx={{ mb: 2 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)" }}>Who scores our runs</Typography>
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mb: 1.6 }}>
            {sb.topScorerSummary}
          </Typography>

          {/* Multi-segment Bar */}
          <Box sx={{ display: "flex", height: 10, borderRadius: 999, overflow: "hidden", bgcolor: "var(--sc-high)", mb: 2 }}>
            {sb.segments.map((seg) => (
              <Box key={seg.id} sx={{ width: `${Math.max(2, seg.pct)}%`, bgcolor: seg.color }} />
            ))}
          </Box>

          {sb.segments.map((seg) => (
            <Box
              key={seg.id}
              onClick={() => seg.id !== "others" && seg.id !== "extras" && onOpenPlayer(seg.id)}
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                py: 1.1,
                borderTop: "1px solid var(--gully-border)",
                cursor: seg.id !== "others" && seg.id !== "extras" ? "pointer" : "default",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: "50%",
                    bgcolor: "var(--sc-high)",
                    color: "var(--ivory)",
                    fontWeight: 800,
                    fontSize: "0.78rem",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  {seg.initials}
                </Box>
                <Box>
                  <Typography sx={{ fontWeight: 700, color: "var(--ivory)" }}>{seg.name}</Typography>
                  {seg.subtitle && (
                    <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                      {seg.subtitle}
                    </Typography>
                  )}
                </Box>
              </Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.4 }}>
                <Box sx={{ width: 10, height: 10, borderRadius: "3px", bgcolor: seg.color }} />
                <Typography sx={{ fontWeight: 900, fontSize: "1.15rem", color: "var(--ivory)" }}>{seg.runs}</Typography>
                <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", minWidth: 34, textAlign: "right" }}>
                  {seg.pct}%
                </Typography>
              </Box>
            </Box>
          ))}
        </GullyCard>
      )}

      {/* SQUAD LIST */}
      <GullyCard index={7} sx={{ mb: 2 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.4 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)" }}>Squad ({team.players.length})</Typography>
          <Button size="small" onClick={() => onEditTeam(team.id)} sx={{ color: "var(--green-bright)", fontWeight: 700 }}>
            Manage
          </Button>
        </Box>
        {team.players.map((p, idx) => (
          <Box
            key={p.id}
            onClick={() => onOpenPlayer(p.id)}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              py: 1.1,
              borderTop: idx === 0 ? "none" : "1px solid var(--gully-border)",
              cursor: "pointer",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
              <PlayerAvatar name={p.name} size={38} color={team.color} you={p.isYou} />
              <Box>
                <Typography sx={{ fontWeight: 700, color: "var(--ivory)" }}>
                  {p.name}
                  {team.captainId === p.id ? " (C)" : ""}
                  {team.keeperId === p.id ? " (WK)" : ""}
                </Typography>
                <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                  {p.role} · {p.battingHand ?? "Right"}
                </Typography>
              </Box>
            </Box>
          </Box>
        ))}
      </GullyCard>

      {/* RECENT MATCHES */}
      {recentMatches.length > 0 && (
        <GullyCard index={8}>
          <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)", mb: 1.2 }}>Recent matches</Typography>
          {recentMatches.map((m, i) => (
            <Box
              key={m.id}
              onClick={() => onOpenMatch(m.id)}
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                py: 1.1,
                borderTop: i === 0 ? "none" : "1px solid var(--gully-border)",
                cursor: "pointer",
              }}
            >
              <Box>
                <Typography sx={{ fontWeight: 700, color: "var(--ivory)" }}>
                  {m.teams[0].short} vs {m.teams[1].short}
                </Typography>
                <Typography variant="caption" sx={{ color: "var(--green-bright)" }}>
                  {m.resultText || "Live"}
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                {fmtDate(m.date)}
              </Typography>
            </Box>
          ))}
        </GullyCard>
      )}
    </Box>
  );
}

/* ---------- Smooth SVG Dual Run Rate Line Chart (Screenshot 153549!) ---------- */
function RunRateLineChart({
  points,
  maxRR,
  teamColor,
}: {
  points: { matchId: string; date: string; oppShort: string; oppColor: string; ourRR: number; oppRR: number }[];
  maxRR: number;
  teamColor: string;
}) {
  const W = 320;
  const H = 140;
  const padX = 24;
  const padY = 24;
  const usableW = W - padX * 2;
  const usableH = H - padY * 2;
  const n = Math.max(1, points.length);
  const xOf = (i: number) => padX + (n === 1 ? usableW / 2 : (i / (n - 1)) * usableW);
  const yOf = (v: number) => H - padY - (Math.min(maxRR, v) / Math.max(1, maxRR)) * usableH;

  const ourPath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${xOf(i)} ${yOf(p.ourRR)}`).join(" ");
  const oppPath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${xOf(i)} ${yOf(p.oppRR)}`).join(" ");

  return (
    <Box>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ overflow: "visible", display: "block" }}>
        {/* Opponent dashed line */}
        <path d={oppPath} fill="none" stroke="#94A3B8" strokeWidth="2.2" strokeDasharray="5 4" />
        {/* Our solid blue line */}
        <path d={ourPath} fill="none" stroke={teamColor || "#022EA6"} strokeWidth="2.8" />
        {points.map((p, i) => (
          <g key={p.matchId}>
            <circle cx={xOf(i)} cy={yOf(p.oppRR)} r="3.6" fill="#0E1D12" stroke="#94A3B8" strokeWidth="2" />
            <text x={xOf(i)} y={yOf(p.oppRR) + 13} textAnchor="middle" fontSize="8.2" fill="#94A3B8" fontWeight="700">
              {p.oppRR.toFixed(1)}
            </text>
            <circle cx={xOf(i)} cy={yOf(p.ourRR)} r="4.2" fill="#0E1D12" stroke={teamColor || "#022EA6"} strokeWidth="2.4" />
            <text x={xOf(i)} y={yOf(p.ourRR) - 8} textAnchor="middle" fontSize="8.4" fill="#E8EFE9" fontWeight="800">
              {p.ourRR.toFixed(1)}
            </text>
          </g>
        ))}
      </svg>
      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 0.4, mt: 0.5 }}>
        {points.map((p) => (
          <Box key={p.matchId} sx={{ flex: 1, textAlign: "center", minWidth: 0 }}>
            <Box
              sx={{
                display: "inline-block",
                px: 0.45,
                py: 0.1,
                borderRadius: "4px",
                bgcolor: `${p.oppColor}28`,
                color: "#F8B4B4",
                fontSize: "0.56rem",
                fontWeight: 800,
              }}
            >
              {p.oppShort}
            </Box>
            <Typography sx={{ fontSize: "0.56rem", color: "var(--on-surface-variant)", mt: 0.2 }}>
              {fmtDate(p.date)}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
