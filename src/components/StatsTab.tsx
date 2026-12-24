"use client";
import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import CompareArrowsRoundedIcon from "@mui/icons-material/CompareArrowsRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { useStore } from "@/lib/store";
import { computeLeaderboards } from "@/lib/analytics";
import { AchievementBadgeTile, GullyCard, PlayerAvatar, SectionHeader, TeamBadge } from "./ui";

type SubView = "leaders" | "players" | "teams" | "badges";
type MetricKey = "runs" | "wkts" | "sixes" | "sr" | "econ" | "potm";

export default function StatsTab({
  onOpenPlayer,
  onOpenTeam,
  onOpenHeadToHead,
  onOpenSquad,
}: {
  onOpenPlayer: (id: string) => void;
  onOpenTeam: (id: string) => void;
  onOpenHeadToHead: (playerAId?: string, playerBId?: string) => void;
  onOpenSquad: () => void;
}) {
  const { state } = useStore();
  const [sub, setSub] = useState<SubView>("leaders");
  const [metric, setMetric] = useState<MetricKey>("runs");

  const leaders = useMemo(() => computeLeaderboards(state.matches), [state.matches]);

  const ranked = useMemo(() => {
    const arr = [...leaders];
    if (metric === "runs") return arr.sort((a, b) => b.runs - a.runs);
    if (metric === "wkts") return arr.sort((a, b) => b.wkts - a.wkts || a.econ - b.econ);
    if (metric === "sixes") return arr.sort((a, b) => b.sixes - a.sixes || b.runs - a.runs);
    if (metric === "sr") return arr.filter((x) => x.balls >= 3).sort((a, b) => b.sr - a.sr);
    if (metric === "econ") return arr.filter((x) => x.bowlBalls >= 3).sort((a, b) => a.econ - b.econ);
    return arr.sort((a, b) => b.potm - a.potm || b.runs - a.runs);
  }, [leaders, metric]);

  const metrics: { id: MetricKey; label: string }[] = [
    { id: "runs", label: "Most Runs" },
    { id: "wkts", label: "Most Wickets" },
    { id: "sixes", label: "Most Sixes" },
    { id: "sr", label: "Strike Rate" },
    { id: "econ", label: "Best Econ" },
    { id: "potm", label: "PotM" },
  ];

  const allPlayers = useMemo(() => {
    const map = new Map<string, { id: string; name: string; teamName: string; color: string; isYou: boolean; matches: number; runs: number; wkts: number }>();
    for (const p of state.squadPlayers) {
      const owner = state.teams.find((t) => t.players.some((x) => x.id === p.id));
      const l = leaders.find((x) => x.id === p.id);
      map.set(p.id, {
        id: p.id,
        name: p.name,
        teamName: owner?.name ?? "Squad",
        color: owner?.color ?? "#097A0A",
        isYou: p.id === state.settings.youPlayerId || !!p.isYou,
        matches: l?.matches ?? 0,
        runs: l?.runs ?? 0,
        wkts: l?.wkts ?? 0,
      });
    }
    for (const l of leaders) {
      if (!map.has(l.id)) {
        map.set(l.id, { id: l.id, name: l.name, teamName: l.teamName, color: l.color, isYou: l.id === state.settings.youPlayerId, matches: l.matches, runs: l.runs, wkts: l.wkts });
      }
    }
    return [...map.values()].sort((a, b) => b.runs - a.runs || a.name.localeCompare(b.name));
  }, [state.squadPlayers, state.teams, state.settings.youPlayerId, leaders]);

  return (
    <Box className="anim-tab" sx={{ pb: 11, pt: 1.8, px: 2 }}>
      {/* Header */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
        <Box>
          <Typography sx={{ fontWeight: 900, fontSize: "1.7rem", color: "var(--ivory)", letterSpacing: "-0.03em" }}>Stats</Typography>
          <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
            Deep Gully Crix analytics &amp; records
          </Typography>
        </Box>
        <Button
          size="small"
          onClick={() => onOpenHeadToHead(allPlayers[0]?.id, allPlayers[1]?.id)}
          startIcon={<CompareArrowsRoundedIcon />}
          sx={{
            bgcolor: "var(--primary)",
            color: "var(--on-primary)",
            fontWeight: 800,
            borderRadius: "999px",
            px: 1.8,
            minHeight: 38,
          }}
        >
          Head to Head
        </Button>
      </Box>

      {/* Segmented Switcher */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          p: 0.5,
          borderRadius: "999px",
          bgcolor: "var(--sc)",
          border: "1px solid var(--gully-border)",
          mb: 2,
        }}
      >
        {(
          [
            { id: "leaders", label: "Leaders" },
            { id: "players", label: "Players" },
            { id: "teams", label: "Teams" },
            { id: "badges", label: "Badges" },
          ] as { id: SubView; label: string }[]
        ).map((t) => (
          <Box
            key={t.id}
            onClick={() => setSub(t.id)}
            sx={{
              py: 1,
              textAlign: "center",
              borderRadius: "999px",
              cursor: "pointer",
              fontWeight: 800,
              fontSize: "0.84rem",
              bgcolor: sub === t.id ? "#0B3010" : "transparent",
              color: sub === t.id ? "var(--green-bright)" : "var(--on-surface-variant)",
              transition: "all 0.2s ease",
            }}
          >
            {t.label}
          </Box>
        ))}
      </Box>

      {/* LEADERS VIEW */}
      {sub === "leaders" && (
        <Box className="anim-tab">
          <Box sx={{ display: "flex", gap: 0.9, overflowX: "auto", pb: 1, mb: 1.5 }}>
            {metrics.map((m) => (
              <Box
                key={m.id}
                onClick={() => setMetric(m.id)}
                sx={{
                  px: 1.6,
                  py: 0.8,
                  borderRadius: "999px",
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                  fontWeight: 700,
                  fontSize: "0.82rem",
                  bgcolor: metric === m.id ? "var(--ivory)" : "var(--sc-high)",
                  color: metric === m.id ? "var(--on-ivory)" : "var(--on-surface-variant)",
                }}
              >
                {m.label}
              </Box>
            ))}
          </Box>

          <GullyCard hero>
            <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--ivory)", mb: 1.4 }}>
              {metrics.find((x) => x.id === metric)?.label} Leaderboard
            </Typography>
            {ranked.length === 0 ? (
              <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                Score a match to populate leaderboards.
              </Typography>
            ) : (
              ranked.slice(0, 12).map((p, idx) => {
                let val = String(p.runs);
                let subText = `${p.balls} balls · ${p.matches} matches`;
                if (metric === "wkts") {
                  val = String(p.wkts);
                  subText = `Best ${p.bestW}/${p.bestR} · Econ ${p.econ.toFixed(1)}`;
                } else if (metric === "sixes") {
                  val = String(p.sixes);
                  subText = `${p.fours} fours · ${p.runs} runs`;
                } else if (metric === "sr") {
                  val = String(Math.round(p.sr));
                  subText = `${p.runs} runs off ${p.balls} balls`;
                } else if (metric === "econ") {
                  val = p.econ.toFixed(2);
                  subText = `${p.wkts} wkts · ${p.bowlBalls} balls`;
                } else if (metric === "potm") {
                  val = String(p.potm);
                  subText = `Player of the Match awards`;
                }
                return (
                  <Box
                    key={p.id}
                    onClick={() => onOpenPlayer(p.id)}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      py: 1.2,
                      borderTop: idx === 0 ? "none" : "1px solid var(--gully-border)",
                      cursor: "pointer",
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, minWidth: 0 }}>
                      <Typography
                        sx={{
                          width: 24,
                          fontWeight: 900,
                          fontSize: "0.95rem",
                          color: idx === 0 ? "#F5C542" : idx === 1 ? "#CBD5E1" : idx === 2 ? "#D98A4E" : "var(--on-surface-variant)",
                        }}
                      >
                        {idx + 1}
                      </Typography>
                      <PlayerAvatar name={p.name} size={40} color={p.color} you={p.id === state.settings.youPlayerId} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography noWrap sx={{ fontWeight: 800, color: "var(--ivory)" }}>
                          {p.name}
                        </Typography>
                        <Typography variant="caption" noWrap sx={{ color: "var(--on-surface-variant)" }}>
                          {p.teamName} · {subText}
                        </Typography>
                      </Box>
                    </Box>
                    <Typography sx={{ fontWeight: 900, fontSize: "1.3rem", color: "var(--green-bright)", pl: 1 }}>{val}</Typography>
                  </Box>
                );
              })
            )}
          </GullyCard>
        </Box>
      )}

      {/* PLAYERS DIRECTORY */}
      {sub === "players" && (
        <Box className="anim-tab">
          <SectionHeader title="All players" subtitle={`${allPlayers.length} players in squad book`} actionLabel="Squad Book" onAction={onOpenSquad} />
          {allPlayers.map((p, idx) => (
            <GullyCard key={p.id} index={idx} onClick={() => onOpenPlayer(p.id)} sx={{ mb: 1.2, p: 1.7 }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.4, minWidth: 0 }}>
                  <PlayerAvatar name={p.name} size={46} you={p.isYou} color={p.color} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography noWrap sx={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--ivory)" }}>
                      {p.name}
                    </Typography>
                    <Typography variant="caption" noWrap sx={{ color: "var(--on-surface-variant)" }}>
                      {p.teamName} · {p.matches} matches · {p.runs} runs · {p.wkts} wkts
                    </Typography>
                  </Box>
                </Box>
                <ChevronRightRoundedIcon sx={{ color: "var(--on-surface-variant)" }} />
              </Box>
            </GullyCard>
          ))}
        </Box>
      )}

      {/* TEAMS DIRECTORY */}
      {sub === "teams" && (
        <Box className="anim-tab">
          <SectionHeader title="Team analytics" subtitle="Tap any team for full Gully Crix charts" />
          {state.teams.length === 0 ? (
            <GullyCard>
              <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                Create teams in Team Sheets to see win rates, run rate lines, extras, and scorer charts.
              </Typography>
            </GullyCard>
          ) : (
            state.teams.map((t, idx) => {
              const playedMatches = state.matches.filter((m) => m.status === "done" && m.teams.some((x) => x.id === t.id));
              const won = playedMatches.filter((m) => m.winnerIdx !== null && m.winnerIdx !== undefined && m.teams[m.winnerIdx]?.id === t.id).length;
              const lost = playedMatches.length - won;
              const winPct = playedMatches.length ? Math.round((won / playedMatches.length) * 100) : 0;
              const recentForm = playedMatches
                .slice(0, 5)
                .map((m) => (m.winnerIdx !== null && m.winnerIdx !== undefined && m.teams[m.winnerIdx]?.id === t.id ? "W" : "L"));
              return (
                <GullyCard key={t.id} index={idx} hero onClick={() => onOpenTeam(t.id)} sx={{ mb: 1.4 }}>
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1.2 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.4, minWidth: 0 }}>
                      <TeamBadge code={t.short} color={t.color} size={52} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography noWrap sx={{ fontWeight: 800, fontSize: "1.12rem", color: "var(--ivory)" }}>
                          {t.name}
                        </Typography>
                        <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                          {won} won · {lost} lost · Win rate {winPct}%
                        </Typography>
                      </Box>
                    </Box>
              <Box sx={{ display: "flex", gap: 0.5 }}>
                {recentForm.map((f, i) => (
                  <Box
                    key={i}
                    sx={{
                      width: 26,
                      height: 26,
                      borderRadius: "8px",
                      bgcolor: f === "W" ? "#097A0A" : "#DC2626",
                      color: "#FFF",
                      fontWeight: 800,
                      fontSize: "0.78rem",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {f}
                  </Box>
                ))}
              </Box>
                  </Box>
                </GullyCard>
              );
            })
          )}
        </Box>
      )}

      {/* ACHIEVEMENTS SHOWCASE (Bronze -> Diamond, Screenshot 153927) */}
      {sub === "badges" && (
        <BadgesShowcase
          onOpenPlayer={onOpenPlayer}
          onOpenHeadToHead={onOpenHeadToHead}
        />
      )}
    </Box>
  );
}

function BadgesShowcase({
  onOpenPlayer,
  onOpenHeadToHead,
}: {
  onOpenPlayer: (id: string) => void;
  onOpenHeadToHead: (a?: string, b?: string) => void;
}) {
  const { state } = useStore();
  const sampleBadges = [
    { id: "run-machine", name: "Run Machine", tier: "Silver" as const, icon: "🏏", kind: "hex" as const, description: "150+ career runs", earnedDetail: "Earned across 12 matches" },
    { id: "opener", name: "Opener", tier: "Bronze" as const, icon: "⚔️", kind: "shield" as const, description: "Opening batting impact", earnedDetail: "Top order starter" },
    { id: "captain", name: "Captain", tier: "Bronze" as const, icon: "👑", kind: "shield" as const, description: "Leading winning side", earnedDetail: "Guided team to wins" },
    { id: "big-knock", name: "Big Knock", tier: "Gold" as const, icon: "⭐", kind: "hex" as const, description: "50+ in 6-over cricket", earnedDetail: "Scored 50+ knock" },
    { id: "sixer-king", name: "Sixer King", tier: "Silver" as const, icon: "💥", kind: "hex" as const, description: "10+ maximums", earnedDetail: "Cleared ropes in gully" },
    { id: "haul", name: "Haul", tier: "Silver" as const, icon: "🎯", kind: "hex" as const, description: "3+ wicket haul", earnedDetail: "3 wickets in a match" },
    { id: "safe-hands", name: "Safe Hands", tier: "Bronze" as const, icon: "🧤", kind: "shield" as const, description: "Fielding dismissals", earnedDetail: "Catches & direct hits" },
    { id: "potm", name: "Match Star", tier: "Gold" as const, icon: "🏆", kind: "shield" as const, description: "Player of the Match", earnedDetail: "Match-winning impact" },
  ];

  const firstPlayerId = state.settings.youPlayerId ?? state.squadPlayers[0]?.id;

  return (
    <Box className="anim-tab">
      <GullyCard hero sx={{ mb: 2 }}>
        <Typography sx={{ fontWeight: 800, fontSize: "1.1rem", color: "var(--ivory)" }}>Gully Crix Achievements</Typography>
        <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 0.4, mb: 1.8 }}>
          Tuned for 6-over gully cricket. Five tiers: Bronze → Silver → Gold → Platinum → Diamond. Tap your profile to inspect exact ball-by-ball unlock details.
        </Typography>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          {firstPlayerId && (
            <Button
              size="small"
              onClick={() => onOpenPlayer(firstPlayerId)}
              sx={{ bgcolor: "var(--primary)", color: "var(--on-primary)", fontWeight: 800 }}
            >
              View My Earned Badges
            </Button>
          )}
          <Button
            size="small"
            onClick={() => onOpenHeadToHead(state.squadPlayers[0]?.id, state.squadPlayers[1]?.id)}
            sx={{ bgcolor: "var(--sc-highest)", color: "var(--ivory)", fontWeight: 700 }}
          >
            Open Head to Head
          </Button>
        </Box>
      </GullyCard>

      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 1.3 }}>
        {sampleBadges.map((b) => (
          <AchievementBadgeTile key={b.id} badge={b} onClick={() => firstPlayerId && onOpenPlayer(firstPlayerId)} />
        ))}
      </Box>
    </Box>
  );
}
