"use client";
import { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import FlashOnRoundedIcon from "@mui/icons-material/FlashOnRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import { useStore } from "@/lib/store";
import {
  computeMatchAwards,
  currentOverBalls,
  fmtDate,
  fmtNum,
  formatRelativeAgo,
  inningsScore,
  livePartnership,
  nameOf,
  oversStr,
  target,
  teamScoreIn,
  type Match,
} from "@/lib/cricket";
import { computeWeeklyStreak, computeYourStats } from "@/lib/analytics";
import { shareTextScorecard } from "@/lib/share";
import { AppLogo, BallCircle, ballDisplay, GreenPillButton, GullyCard, IvoryPillButton, SectionHeader, TeamBadge } from "./ui";

const TIPS = [
  "Gully Tip: In 5-over cricket, bowling tight yorkers in overs 4 & 5 cuts 30% of chasing runs.",
  "Rule Tip: Turn on Auto Free Hit in Gully Rules to trigger an automatic free ball after every no-ball.",
  "Single Player Tip: Try Single Player mode with 6 friends — everyone bats for themselves in 1 over!",
  "Squad Tip: Tap any player in Squad Book to mark them as YOU so Your Stats appear right on Home.",
];

export default function HomeTab({
  onOpenMatch,
  onResumeScoring,
  onOpenPlayer,
  onOpenTeam,
  onOpenNewMatch,
  onOpenSquad,
  onOpenTeams,
  onOpenStats,
  onRematch,
  onToast,
}: {
  onOpenMatch: (id: string) => void;
  onResumeScoring: (id: string) => void;
  onOpenPlayer: (id: string) => void;
  onOpenTeam: (id: string) => void;
  onOpenNewMatch: (mode?: "quick" | "full" | "single") => void;
  onOpenSquad: () => void;
  onOpenTeams: () => void;
  onOpenStats: () => void;
  onRematch: (m: Match) => void;
  onToast: (msg: string) => void;
}) {
  const { state } = useStore();
  const [tick, setTick] = useState(0);
  const tipIdx = useMemo(() => new Date().getDate() % TIPS.length, []);

  const sorted = useMemo(() => [...state.matches].sort((a, b) => +new Date(b.date) - +new Date(a.date)), [state.matches]);
  const liveMatch = sorted.find((m) => m.status === "live") ?? null;
  const lastMatch = sorted.find((m) => m.status === "done") ?? sorted[0] ?? null;

  useEffect(() => {
    if (!liveMatch) return;
    const id = setInterval(() => setTick((t) => t + 1), 5000);
    return () => clearInterval(id);
  }, [liveMatch]);

  void tick;

  const youId =
    state.settings.youPlayerId ??
    state.squadPlayers.find((p) => p.isYou)?.id ??
    state.teams[0]?.players[0]?.id ??
    null;

  const yourStats = useMemo(() => (youId ? computeYourStats(youId, state.matches) : null), [youId, state.matches]);
  const streak = useMemo(() => computeWeeklyStreak(state.matches), [state.matches]);

  return (
    <Box className="anim-tab" sx={{ pb: 11, pt: 1.5, px: 2 }}>
      {/* Top Gully Crix Brand Header */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.3 }}>
          <AppLogo size={42} radius={12} glow />
          <Box>
            <Typography sx={{ fontWeight: 900, fontSize: "1.32rem", letterSpacing: "-0.03em", lineHeight: 1.1, color: "var(--ivory)" }}>
              Gully Crix
            </Typography>
            <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>
              {state.matches.length} matches · Offline scorer
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: "flex", gap: 0.8 }}>
          <Button
            size="small"
            onClick={onOpenSquad}
            startIcon={<MenuBookRoundedIcon sx={{ fontSize: "1rem !important" }} />}
            sx={{
              bgcolor: "var(--sc)",
              color: "var(--ivory)",
              border: "1px solid var(--gully-border)",
              borderRadius: "999px",
              px: 1.6,
              minHeight: 36,
              fontSize: "0.8rem",
            }}
          >
            Squad
          </Button>
          <Button
            size="small"
            onClick={() => onOpenNewMatch("quick")}
            startIcon={<AddRoundedIcon sx={{ fontSize: "1.1rem !important" }} />}
            sx={{
              bgcolor: "var(--primary)",
              color: "var(--on-primary)",
              borderRadius: "999px",
              px: 1.8,
              minHeight: 36,
              fontSize: "0.84rem",
              fontWeight: 800,
            }}
          >
            New Match
          </Button>
        </Box>
      </Box>

      {/* LIVE MATCH HERO CARD (Matches Screenshot 152840!) */}
      {liveMatch && <LiveMatchHeroCard m={liveMatch} onResume={() => onResumeScoring(liveMatch.id)} onOpen={() => onOpenMatch(liveMatch.id)} />}

      {/* LAST MATCH HERO CARD (Exact Pixel Match to Screenshot 152350!) */}
      {lastMatch ? (
        <LastMatchHeroCard
          m={lastMatch}
          onOpen={() => onOpenMatch(lastMatch.id)}
          onShare={async () => {
            const res = await shareTextScorecard(lastMatch);
            onToast(res === "copied" ? "Scorecard copied to clipboard!" : "Scorecard shared!");
          }}
          onRematch={() => onRematch(lastMatch)}
        />
      ) : (
        <GullyCard hero watermark sx={{ mb: 2 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)" }}>Welcome to Gully Crix 🏏</Typography>
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 0.5, mb: 2 }}>
            Start a 2-tap Quick Match, Full Team Match, or Single Player Round right now.
          </Typography>
          <GreenPillButton fullWidth onClick={() => onOpenNewMatch("quick")} startIcon={<AddRoundedIcon />}>
            Start Your First Match
          </GreenPillButton>
        </GullyCard>
      )}

      {/* YOUR STATS CARD (Exact Pixel Match to Screenshot 152716!) */}
      {yourStats && (
        <GullyCard hero index={1} onClick={() => onOpenPlayer(yourStats.playerId)} sx={{ mt: 1.8 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.6 }}>
            <Typography sx={{ fontWeight: 700, fontSize: "0.92rem", color: "var(--on-surface-variant)" }}>Your stats</Typography>
            <ChevronRightRoundedIcon sx={{ color: "var(--on-surface-variant)" }} />
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2.2 }}>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: "50%",
                bgcolor: "rgba(92,224,117,0.14)",
                color: "#B7F2C2",
                display: "grid",
                placeItems: "center",
                fontWeight: 800,
                fontSize: "1.18rem",
                flexShrink: 0,
              }}
            >
              {yourStats.initials}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Typography sx={{ fontWeight: 800, fontSize: "1.45rem", color: "var(--ivory)", lineHeight: 1.15 }}>
                  {yourStats.name}
                </Typography>
                <Box
                  sx={{
                    px: 0.9,
                    py: 0.1,
                    borderRadius: "999px",
                    bgcolor: "var(--ivory)",
                    color: "var(--on-ivory)",
                    fontSize: "0.62rem",
                    fontWeight: 800,
                  }}
                >
                  YOU
                </Box>
              </Box>
              <Typography variant="body2" noWrap sx={{ color: "var(--on-surface-variant)", mt: 0.2 }}>
                {yourStats.matches} matches, for {yourStats.teamName}
              </Typography>
            </Box>
          </Box>

          {/* Runs | Wkts 2-column split */}
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1px 1fr", gap: 2, alignItems: "center", mb: 2.2 }}>
            <Box>
              <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.8 }}>
                <Typography sx={{ fontWeight: 900, fontSize: "2.45rem", lineHeight: 1, color: "var(--ivory)", letterSpacing: "-0.03em" }}>
                  {yourStats.runs}
                </Typography>
                <Typography sx={{ fontWeight: 600, fontSize: "1rem", color: "var(--on-surface-variant)" }}>runs</Typography>
              </Box>
              <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 0.5 }}>
                Avg {fmtNum(yourStats.avg, 1)}&nbsp;&nbsp;SR {fmtNum(yourStats.sr, 0)}
              </Typography>
            </Box>
            <Box sx={{ width: "1px", height: 52, bgcolor: "var(--gully-border)" }} />
            <Box sx={{ pl: 0.5 }}>
              <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.8 }}>
                <Typography sx={{ fontWeight: 900, fontSize: "2.45rem", lineHeight: 1, color: "var(--ivory)", letterSpacing: "-0.03em" }}>
                  {yourStats.wkts}
                </Typography>
                <Typography sx={{ fontWeight: 600, fontSize: "1rem", color: "var(--on-surface-variant)" }}>wkts</Typography>
              </Box>
              <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 0.5 }}>
                Econ {fmtNum(yourStats.econ, 1)}&nbsp;&nbsp;Best {yourStats.bestW}/{yourStats.bestR}
              </Typography>
            </Box>
          </Box>

          {/* Last 5 matches oldest first */}
          {yourStats.last5.length > 0 && (
            <Box sx={{ mb: 1.8 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.9 }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: "var(--on-surface-variant)" }}>
                  Last 5 matches
                </Typography>
                <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                  oldest first
                </Typography>
              </Box>
              <Box sx={{ display: "grid", gridTemplateColumns: `repeat(${yourStats.last5.length}, 1fr)`, gap: 1 }}>
                {yourStats.last5.map((tile, i) => (
                  <Box
                    key={i}
                    sx={{
                      bgcolor: "var(--sc-high)",
                      borderRadius: "12px",
                      py: 1,
                      textAlign: "center",
                      border: "1px solid var(--gully-border)",
                    }}
                  >
                    <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--ivory)", lineHeight: 1.2 }}>
                      {tile.runs}
                      {tile.notOut ? "*" : ""}
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        color: tile.wkts > 0 ? "#EF4444" : "var(--on-surface-variant)",
                      }}
                    >
                      {tile.wkts}/{tile.bowlRuns}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          )}

          {/* Rivalry line + Milestone progress bar (Screenshot 152716!) */}
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mb: 1.3 }}>
            {yourStats.rivalryLine}
          </Typography>
          <Box sx={{ height: 6, borderRadius: 999, bgcolor: "rgba(255,255,255,0.09)", overflow: "hidden", mb: 0.9 }}>
            <Box
              className="bar-growx"
              sx={{
                height: "100%",
                width: `${yourStats.milestonePct}%`,
                bgcolor: "var(--primary)",
                borderRadius: 999,
              }}
            />
          </Box>
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", fontSize: "0.86rem" }}>
            <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>
              {yourStats.milestoneRemaining}
            </Box>{" "}
            runs to {yourStats.milestoneTarget}
          </Typography>
        </GullyCard>
      )}

      {/* WEEKLY STREAK CARD (Exact Pixel Match to Screenshot 152412!) */}
      <GullyCard hero index={2} sx={{ mt: 1.8 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.4 }}>
            <Typography className="flame-anim" sx={{ fontSize: "1.8rem", lineHeight: 1 }}>
              🔥
            </Typography>
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: "1.08rem", color: "var(--ivory)" }}>
                {streak.currentWeeks}-week streak
              </Typography>
              <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                {streak.safeThisWeek ? "Streak safe this week" : "Score a match this week to keep your streak"}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.65 }}>
            {streak.bars.map((b, idx) => (
              <Box
                key={b.label}
                className="bar-grow"
                style={{ animationDelay: `${idx * 55}ms` }}
                sx={{
                  width: 9,
                  height: 26,
                  borderRadius: "5px",
                  bgcolor: b.active ? "#F97316" : "rgba(255,255,255,0.1)",
                }}
                title={`Week ${idx + 1}: ${b.matches} matches`}
              />
            ))}
          </Box>
        </Box>
      </GullyCard>

      {/* QUICK ACTIONS (Quick Match / Full Match / Single Player / Teams & Squad) */}
      <SectionHeader title="Start scoring" subtitle="Gully Crix match modes" />
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.3 }}>
        <GullyCard index={3} onClick={() => onOpenNewMatch("quick")} sx={{ p: 1.8 }}>
          <Box sx={{ width: 40, height: 40, borderRadius: "12px", bgcolor: "rgba(9,122,10,0.22)", color: "var(--green-bright)", display: "grid", placeItems: "center", mb: 1 }}>
            <FlashOnRoundedIcon />
          </Box>
          <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>Quick Match</Typography>
          <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
            2 names, One-Tap pad
          </Typography>
        </GullyCard>

        <GullyCard index={4} onClick={() => onOpenNewMatch("full")} sx={{ p: 1.8 }}>
          <Box sx={{ width: 40, height: 40, borderRadius: "12px", bgcolor: "rgba(30,136,229,0.16)", color: "#60A5FA", display: "grid", placeItems: "center", mb: 1 }}>
            <GroupsRoundedIcon />
          </Box>
          <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>Full Match</Typography>
          <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
            Teams, squads &amp; 12+ rules
          </Typography>
        </GullyCard>

        <GullyCard index={5} onClick={() => onOpenNewMatch("single")} sx={{ p: 1.8 }}>
          <Box sx={{ width: 40, height: 40, borderRadius: "12px", bgcolor: "rgba(168,85,247,0.16)", color: "#C084FC", display: "grid", placeItems: "center", mb: 1 }}>
            <EmojiEventsRoundedIcon />
          </Box>
          <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>Single Player</Typography>
          <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
            Beta · Round honours
          </Typography>
        </GullyCard>

        <GullyCard index={6} onClick={onOpenTeams} sx={{ p: 1.8 }}>
          <Box sx={{ width: 40, height: 40, borderRadius: "12px", bgcolor: "rgba(245,158,11,0.16)", color: "#FBBF24", display: "grid", placeItems: "center", mb: 1 }}>
            <MenuBookRoundedIcon />
          </Box>
          <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>Team Sheets</Typography>
          <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
            {state.teams.length} teams · 32 colours
          </Typography>
        </GullyCard>
      </Box>

      {/* Team quick chips */}
      {state.teams.length > 0 && (
        <>
          <SectionHeader title="Your teams" actionLabel="All stats" onAction={onOpenStats} />
          <Box sx={{ display: "flex", gap: 1, overflowX: "auto", pb: 0.5 }}>
            {state.teams.map((t) => (
              <Box
                key={t.id}
                onClick={() => onOpenTeam(t.id)}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  px: 1.4,
                  py: 1,
                  borderRadius: "16px",
                  bgcolor: "var(--sc)",
                  border: "1px solid var(--gully-border)",
                  cursor: "pointer",
                  flexShrink: 0,
                  "&:active": { transform: "scale(0.97)" },
                }}
              >
                <TeamBadge code={t.short} color={t.color} size={34} fontSize={12} />
                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--ivory)", lineHeight: 1.15 }}>{t.name}</Typography>
                  <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                    {t.players.length} players
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </>
      )}

      {/* Tip of the Day */}
      <GullyCard index={7} sx={{ mt: 2, p: 1.8, bgcolor: "var(--sc-low)" }}>
        <Typography variant="caption" sx={{ color: "var(--green-bright)", fontWeight: 800, letterSpacing: "0.04em" }}>
          TIP OF THE DAY
        </Typography>
        <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 0.4 }}>
          {TIPS[tipIdx]}
        </Typography>
      </GullyCard>
    </Box>
  );
}

/* ---------- Last Match Hero Card (Exact Match to Screenshot 152350!) ---------- */
function LastMatchHeroCard({
  m,
  onOpen,
  onShare,
  onRematch,
}: {
  m: Match;
  onOpen: () => void;
  onShare: () => void;
  onRematch: () => void;
}) {
  if (m.mode === "single" && m.singlePlayer) {
    const entries = m.singlePlayer.entries;
    return (
      <GullyCard hero watermark onClick={onOpen} sx={{ mb: 2 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.4 }}>
          <Typography sx={{ color: "var(--on-surface-variant)", fontWeight: 600, fontSize: "0.92rem" }}>
            Last match, {fmtDate(m.date)}
          </Typography>
          <Typography sx={{ color: "var(--green-bright)", fontWeight: 800, fontSize: "0.92rem" }}>Scorecard</Typography>
        </Box>
        <Typography sx={{ fontWeight: 800, fontSize: "1.2rem", color: "var(--ivory)" }}>
          Single Player Round ({entries.length} batters)
        </Typography>
        <Typography sx={{ color: "var(--green-bright)", fontWeight: 800, mt: 0.8 }}>
          {m.resultText || "Round completed"}
        </Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.3, mt: 2 }} onClick={(e) => e.stopPropagation()}>
          <IvoryPillButton onClick={onShare} startIcon={<ShareRoundedIcon />}>
            Share
          </IvoryPillButton>
          <GreenPillButton onClick={onRematch} startIcon={<ReplayRoundedIcon />}>
            Rematch
          </GreenPillButton>
        </Box>
      </GullyCard>
    );
  }

  const s0 = teamScoreIn(m, 0);
  const s1 = teamScoreIn(m, 1);
  const winIdx = m.winnerIdx;
  const awards = computeMatchAwards(m);

  return (
    <GullyCard hero watermark onClick={onOpen} sx={{ mb: 0.5, p: 2.4 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
        <Typography sx={{ color: "var(--on-surface-variant)", fontWeight: 600, fontSize: "0.94rem" }}>
          Last match, {fmtDate(m.date)}
        </Typography>
        <Typography sx={{ color: "var(--green-bright)", fontWeight: 800, fontSize: "0.94rem" }}>Scorecard</Typography>
      </Box>

      {/* Team 0 Row */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.8 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
          <TeamBadge code={m.teams[0].short} color={m.teams[0].color} size={48} />
          <Typography noWrap sx={{ fontWeight: 800, fontSize: "1.22rem", color: winIdx === 1 ? "#A5B6AA" : "var(--ivory)" }}>
            {m.teams[0].name}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.2, flexShrink: 0 }}>
          <Typography sx={{ fontWeight: 900, fontSize: "2.25rem", lineHeight: 1, color: winIdx === 1 ? "#A5B6AA" : "var(--ivory)", letterSpacing: "-0.03em" }}>
            {s0.runs}
          </Typography>
          <Typography sx={{ fontWeight: 700, fontSize: "1.5rem", color: winIdx === 1 ? "#7C8E82" : "var(--on-surface-variant)" }}>
            /{s0.wkts}
          </Typography>
        </Box>
      </Box>

      {/* Team 1 Row */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
          <TeamBadge code={m.teams[1].short} color={m.teams[1].color} size={48} />
          <Typography noWrap sx={{ fontWeight: 800, fontSize: "1.22rem", color: winIdx === 0 ? "#A5B6AA" : "var(--ivory)" }}>
            {m.teams[1].name}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.2, flexShrink: 0 }}>
          <Typography sx={{ fontWeight: 900, fontSize: "2.25rem", lineHeight: 1, color: winIdx === 0 ? "#A5B6AA" : "var(--ivory)", letterSpacing: "-0.03em" }}>
            {s1.runs}
          </Typography>
          <Typography sx={{ fontWeight: 700, fontSize: "1.5rem", color: winIdx === 0 ? "#7C8E82" : "var(--on-surface-variant)" }}>
            /{s1.wkts}
          </Typography>
        </Box>
      </Box>

      {/* Winner callout + PotM line (Exact match to screenshot 152350!) */}
      <Typography sx={{ fontWeight: 800, fontSize: "1.08rem", color: "var(--green-bright)", mb: 0.7 }}>
        {m.resultText || (m.status === "live" ? "Match in progress" : "Match completed")}
      </Typography>

      {awards.playerOfTheMatch && (
        <Typography sx={{ color: "var(--on-surface-variant)", fontSize: "0.94rem", mb: 2.2 }}>
          <Box component="span" sx={{ mr: 0.5 }}>
            🏆
          </Box>
          <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>
            {awards.playerOfTheMatch.name}
          </Box>{" "}
          Player of the Match, {awards.playerOfTheMatch.reason}
        </Typography>
      )}

      {/* Ivory Share Pill + Vibrant Green Rematch Pill */}
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.4 }} onClick={(e) => e.stopPropagation()}>
        <IvoryPillButton onClick={onShare} startIcon={<ShareRoundedIcon />}>
          Share
        </IvoryPillButton>
        <GreenPillButton onClick={onRematch} startIcon={<ReplayRoundedIcon />}>
          Rematch
        </GreenPillButton>
      </Box>
    </GullyCard>
  );
}

/* ---------- Live Match Card (Exact Match to Screenshot 152840!) ---------- */
function LiveMatchHeroCard({ m, onResume, onOpen }: { m: Match; onResume: () => void; onOpen: () => void }) {
  const sc0 = teamScoreIn(m, 0);
  const sc1 = teamScoreIn(m, 1);
  const curInn = m.innings[m.innings.length - 1];
  const chaseTarget = target(m);
  const curSc = inningsScore(curInn);
  const needRuns = chaseTarget !== null ? Math.max(0, chaseTarget - curSc.runs) : null;
  const remBalls = m.overs > 0 ? Math.max(0, m.overs * 6 - curSc.balls) : null;
  const rrr = needRuns !== null && remBalls ? (needRuns / remBalls) * 6 : null;
  const part = curInn ? livePartnership(curInn) : null;
  const thisOver = curInn ? currentOverBalls(curInn) : [];
  const curBowlerName = curInn?.bowler ? nameOf(m, curInn.bowler) : "";
  const batters = curInn ? battingCardsForLive(m, curInn) : [];
  const maxOvBowler = m.rules?.maxOversPerBowler ?? 2;

  return (
    <GullyCard hero watermark onClick={onOpen} sx={{ mb: 2 }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
          <Box className="live-dot" sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: "#DC2626" }} />
          <Typography sx={{ fontWeight: 900, fontSize: "0.92rem", color: "#EF5350", letterSpacing: "0.04em" }}>LIVE</Typography>
        </Box>
        <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
          Updated {formatRelativeAgo(m.updatedAt)}
        </Typography>
      </Box>

      {/* Scores */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.3 }}>
          <TeamBadge code={m.teams[0].short} color={m.teams[0].color} size={42} />
          <Typography sx={{ fontWeight: 800, fontSize: "1.08rem", color: curInn?.battingIdx === 0 ? "var(--ivory)" : "#A5B6AA" }}>
            {m.teams[0].name}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.5 }}>
          <Typography sx={{ fontWeight: 900, fontSize: "1.85rem", color: curInn?.battingIdx === 0 ? "var(--ivory)" : "#A5B6AA" }}>
            {sc0.runs}/{sc0.wkts}
          </Typography>
          <Typography sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>({oversStr(sc0.balls)})</Typography>
        </Box>
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.4 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.3 }}>
          <TeamBadge code={m.teams[1].short} color={m.teams[1].color} size={42} />
          <Typography sx={{ fontWeight: 800, fontSize: "1.08rem", color: curInn?.battingIdx === 1 ? "var(--ivory)" : "#A5B6AA" }}>
            {m.teams[1].name}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.5 }}>
          <Typography sx={{ fontWeight: 900, fontSize: "1.85rem", color: curInn?.battingIdx === 1 ? "var(--ivory)" : "#A5B6AA" }}>
            {sc1.runs}/{sc1.wkts}
          </Typography>
          <Typography sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>({oversStr(sc1.balls)})</Typography>
        </Box>
      </Box>

      {needRuns !== null && remBalls !== null && (
        <Typography sx={{ fontWeight: 800, color: "var(--green-bright)", fontSize: "0.96rem", mb: 1.8 }}>
          Need {needRuns} from {remBalls} balls{rrr !== null ? ` · RRR ${fmtNum(rrr, 2)}` : ""}
        </Typography>
      )}

      {/* At the crease + This over (Screenshot 152840) */}
      {batters.length > 0 && (
        <Box sx={{ borderTop: "1px solid var(--gully-border)", pt: 1.4, mb: 1.4 }}>
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mb: 1 }}>
            <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>At the crease</Typography>
            {part && (
              <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                Partnership {part.runs} ({part.balls})
              </Typography>
            )}
          </Box>
          {batters.map((b) => (
            <Box key={b.id} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", py: 0.6 }}>
              <Box>
                <Typography sx={{ fontWeight: 700, color: "var(--ivory)" }}>{b.name}</Typography>
                {b.onStrike && (
                  <Typography variant="caption" sx={{ color: "var(--green-bright)", fontWeight: 700 }}>
                    on strike
                  </Typography>
                )}
              </Box>
              <Box sx={{ display: "flex", gap: 2.2, textAlign: "right" }}>
                <Typography sx={{ fontWeight: 800, color: "var(--ivory)", minWidth: 24 }}>{b.runs}</Typography>
                <Typography sx={{ color: "var(--on-surface-variant)", minWidth: 24 }}>{b.balls}</Typography>
                <Typography sx={{ color: "var(--on-surface-variant)", minWidth: 24 }}>{b.fours}</Typography>
                <Typography sx={{ color: "var(--on-surface-variant)", minWidth: 24 }}>{b.sixes}</Typography>
                <Typography sx={{ color: "var(--on-surface-variant)", minWidth: 30 }}>{Math.round(b.sr)}</Typography>
              </Box>
            </Box>
          ))}
        </Box>
      )}

      {thisOver.length > 0 && (
        <Box sx={{ mb: 1.6 }}>
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mb: 0.9 }}>
            <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>This over</Typography>
            {curBowlerName && <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>{curBowlerName}</Typography>}
          </Box>
          <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap" }}>
            {thisOver.map((b) => {
              const d = ballDisplay(b);
              return <BallCircle key={b.id} label={d.label} variant={d.variant} size={34} />;
            })}
          </Box>
        </Box>
      )}

      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
          Spells up to {maxOvBowler} overs each
        </Typography>
        <Box onClick={(e) => e.stopPropagation()}>
          <GreenPillButton onClick={onResume} size="small" sx={{ minHeight: 38, px: 2 }}>
            Resume scoring
          </GreenPillButton>
        </Box>
      </Box>
    </GullyCard>
  );
}

function battingCardsForLive(m: Match, inn: Match["innings"][number]) {
  const ids = [inn.striker, inn.nonStriker].filter(Boolean) as string[];
  const map = new Map<string, { runs: number; balls: number; fours: number; sixes: number }>();
  for (const b of inn.balls) {
    if (b.extra !== "b" && b.extra !== "lb" && b.extra !== "wd") {
      const cur = map.get(b.batterId) ?? { runs: 0, balls: 0, fours: 0, sixes: 0 };
      cur.runs += b.runs;
      cur.balls++;
      if (b.runs === 4) cur.fours++;
      if (b.runs === 6) cur.sixes++;
      map.set(b.batterId, cur);
    }
  }
  return ids.map((id) => {
    const s = map.get(id) ?? { runs: 0, balls: 0, fours: 0, sixes: 0 };
    return {
      id,
      name: nameOf(m, id),
      runs: s.runs,
      balls: s.balls,
      fours: s.fours,
      sixes: s.sixes,
      sr: s.balls ? (s.runs / s.balls) * 100 : 0,
      onStrike: inn.striker === id,
    };
  });
}
