"use client";
import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import FlashOnRoundedIcon from "@mui/icons-material/FlashOnRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import ExpandLessRoundedIcon from "@mui/icons-material/ExpandLessRounded";
import { useStore } from "@/lib/store";
import {
  ARENA_PRESETS,
  BALL_TYPES,
  DEFAULT_GULLY_RULES,
  uid,
  type ArenaType,
  type BallType,
  type GullyRules,
  type Match,
  type MatchMode,
  type Player,
  type TeamSnap,
  type Toss,
} from "@/lib/cricket";
import { AppLogo, GreenPillButton, GullyCard, GullyHeader, TeamBadge } from "./ui";

const OVER_PRESETS = [2, 5, 6, 8, 10, 15, 20];

export default function NewMatchFlow({
  initialMode = "quick",
  rematchFrom,
  onBack,
  onMatchReady,
  onToast,
}: {
  initialMode?: MatchMode;
  rematchFrom?: Match | null;
  onBack: () => void;
  onMatchReady: (matchId: string) => void;
  onToast: (msg: string) => void;
}) {
  const { state, saveTeam, saveMatch, takeTossCheat, peekTossCheat } = useStore();

  const [mode, setMode] = useState<MatchMode>(rematchFrom?.mode ?? initialMode);

  // Quick Match fields
  const [quickA, setQuickA] = useState(rematchFrom?.teams[0]?.name ?? "");
  const [quickB, setQuickB] = useState(rematchFrom?.teams[1]?.name ?? "");

  // Full Match team picks
  const [teamAId, setTeamAId] = useState(rematchFrom?.teams[0]?.id ?? state.teams[0]?.id ?? "");
  const [teamBId, setTeamBId] = useState(rematchFrom?.teams[1]?.id ?? state.teams[1]?.id ?? "");
  const [venue, setVenue] = useState(rematchFrom?.venue ?? "");

  // Single Player fields
  const [spSelectedIds, setSpSelectedIds] = useState<string[]>(() => {
    if (rematchFrom?.singlePlayer) return rematchFrom.singlePlayer.entries.map((e) => e.playerId);
    return state.squadPlayers.slice(0, 6).map((p) => p.id);
  });
  const [spCustomName, setSpCustomName] = useState("");
  const [spCustomPlayers, setSpCustomPlayers] = useState<{ id: string; name: string }[]>([]);
  const [spOvers, setSpOvers] = useState(rematchFrom?.singlePlayer?.oversPerPlayer ?? 1);

  // Shared match settings
  const [overs, setOvers] = useState(rematchFrom?.overs ?? state.settings.defaultOvers ?? 5);
  const [arena, setArena] = useState<ArenaType>(rematchFrom?.ground ?? "Concrete");
  const [ballType, setBallType] = useState<BallType>(rematchFrom?.ballType ?? "Tennis");
  const [rules, setRules] = useState<GullyRules>({ ...(rematchFrom?.rules ?? DEFAULT_GULLY_RULES) });
  const [showRules, setShowRules] = useState(false);

  // Coin Toss state
  const [step, setStep] = useState<"setup" | "toss">("setup");
  const [tossTeams, setTossTeams] = useState<[TeamSnap, TeamSnap] | null>(null);
  const [tossHeadsIdx, setTossHeadsIdx] = useState<0 | 1>(0);
  const [flipping, setFlipping] = useState(false);
  const [tossResult, setTossResult] = useState<{ result: "heads" | "tails"; winnerIdx: 0 | 1 } | null>(null);
  const [tossAutoDecision, setTossAutoDecision] = useState<"ask" | "bat" | "bowl">("ask");

  const teamAObj = state.teams.find((t) => t.id === teamAId);
  const teamBObj = state.teams.find((t) => t.id === teamBId);

  const toggleSpPlayer = (id: string) => {
    setSpSelectedIds((arr) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]));
  };

  const addSpCustom = () => {
    if (!spCustomName.trim()) return;
    setSpCustomPlayers((arr) => [...arr, { id: uid(), name: spCustomName.trim() }]);
    setSpCustomName("");
  };

  // Step 1 -> Prepare teams & enter Coin Toss (or start Single Player directly!)
  const handleProceed = () => {
    if (mode === "single") {
      const pool: { id: string; name: string; teamId?: string; teamColor?: string }[] = [];
      for (const p of state.squadPlayers) {
        if (spSelectedIds.includes(p.id)) {
          const owner = state.teams.find((t) => t.players.some((x) => x.id === p.id));
          pool.push({ id: p.id, name: p.name, teamId: owner?.id, teamColor: owner?.color ?? "#097A0A" });
        }
      }
      for (const cp of spCustomPlayers) pool.push({ id: cp.id, name: cp.name, teamColor: "#097A0A" });
      if (pool.length < 2) {
        onToast("Select at least 2 players for Single Player mode");
        return;
      }
      const snapTeam: TeamSnap = {
        id: uid(),
        name: "Single Player Round",
        short: "1P",
        color: "#9333EA",
        players: pool.map((x) => ({ id: x.id, name: x.name })),
      };
      const bowlers = pool.map((x) => ({ id: x.id, name: x.name }));
      const entries = pool.map((pl, idx) => {
        const bowler = pool[(idx + 1) % pool.length];
        return {
          playerId: pl.id,
          playerName: pl.name,
          teamId: pl.teamId,
          teamColor: pl.teamColor,
          balls: [],
          bowlerId: bowler.id,
          bowlerName: bowler.name,
          done: false,
        };
      });
      const m: Match = {
        id: uid(),
        date: new Date().toISOString(),
        teams: [snapTeam, { ...snapTeam, id: uid(), name: "Gully Bowlers", short: "GBW", color: "#097A0A" }],
        overs: spOvers,
        mode: "single",
        venue: venue.trim() || undefined,
        ground: arena,
        ballType,
        rules,
        liveCode: Math.random().toString(16).slice(2, 10).toUpperCase(),
        updatedAt: Date.now(),
        status: "live",
        sample: false,
        innings: [],
        singlePlayer: {
          oversPerPlayer: spOvers,
          wicketsPerPlayer: 1,
          entries,
          activeIdx: 0,
          bowlers,
        },
      };
      saveMatch(m);
      onMatchReady(m.id);
      return;
    }

    let snapA: TeamSnap;
    let snapB: TeamSnap;

    if (mode === "quick") {
      const nameA = quickA.trim() || "Team A";
      const nameB = quickB.trim() || "Team B";
      const makeQ = (name: string, color: string) => {
        const t = {
          id: uid(),
          name,
          short: name.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase() || "TM",
          color,
          createdAt: Date.now(),
          sample: false,
          players: [1, 2, 3, 4, 5, 6].map((n) => ({ id: uid(), name: `${name} P${n}`, role: (n <= 2 ? "Batter" : n <= 4 ? "All-rounder" : "Bowler") as Player["role"] })),
        };
        saveTeam(t);
        return t;
      };
      const tA = makeQ(nameA, "#1976D2");
      const tB = makeQ(nameB, "#DC2626");
      snapA = { id: tA.id, name: tA.name, short: tA.short, color: tA.color, players: tA.players.map((p) => ({ id: p.id, name: p.name })) };
      snapB = { id: tB.id, name: tB.name, short: tB.short, color: tB.color, players: tB.players.map((p) => ({ id: p.id, name: p.name })) };
    } else {
      const tA = teamAObj;
      const tB = teamBObj;
      if (!tA || !tB) {
        onToast("Select two teams (or create teams in Team Sheets)");
        return;
      }
      if (tA.id === tB.id) {
        onToast("Choose two different teams");
        return;
      }
      snapA = { id: tA.id, name: tA.name, short: tA.short, color: tA.color, players: tA.players.map((p) => ({ id: p.id, name: p.name, nickname: p.nickname })) };
      snapB = { id: tB.id, name: tB.name, short: tB.short, color: tB.color, players: tB.players.map((p) => ({ id: p.id, name: p.name, nickname: p.nickname })) };
      if (rules.commonPlayerId) {
        const cp = state.squadPlayers.find((p) => p.id === rules.commonPlayerId);
        if (cp) {
          if (!snapA.players.some((p) => p.id === cp.id)) snapA.players.push({ id: cp.id, name: cp.name });
          if (!snapB.players.some((p) => p.id === cp.id)) snapB.players.push({ id: cp.id, name: cp.name });
        }
      }
    }

    setTossTeams([snapA, snapB]);
    setTossResult(null);
    setFlipping(false);
    setStep("toss");
  };

  /* ---------- 3D Coin Toss with SILENT Secret Toss Cheat Integration! ---------- */
  const handleFlipCoin = () => {
    if (!tossTeams || flipping || tossResult) return;

    // Silently consult Secret Toss Cheat (zero visual hint on toss screen!)
    const cheat = takeTossCheat([
      { id: tossTeams[0].id, name: tossTeams[0].name },
      { id: tossTeams[1].id, name: tossTeams[1].name },
    ]);

    let resultSide: "heads" | "tails";
    let winnerIdx: 0 | 1;
    let effectiveHeadsIdx = tossHeadsIdx;

    if (cheat) {
      winnerIdx = cheat.winnerIdx;
      resultSide = cheat.winnerSide;
      // Ensure the team that is supposed to get Heads actually holds Heads silently!
      effectiveHeadsIdx = cheat.winnerSide === "heads" ? cheat.winnerIdx : ((1 - cheat.winnerIdx) as 0 | 1);
      setTossHeadsIdx(effectiveHeadsIdx);
      setTossAutoDecision(cheat.autoDecision);
    } else {
      resultSide = Math.random() < 0.5 ? "heads" : "tails";
      winnerIdx = resultSide === "heads" ? tossHeadsIdx : ((1 - tossHeadsIdx) as 0 | 1);
      setTossAutoDecision("ask");
    }

    setFlipping(true);
    window.setTimeout(() => {
      setFlipping(false);
      setTossResult({ result: resultSide, winnerIdx });
      if (cheat?.autoDecision && cheat.autoDecision !== "ask") {
        window.setTimeout(() => {
          launchMatch({ result: resultSide, winnerIdx }, effectiveHeadsIdx, cheat.autoDecision as "bat" | "bowl");
        }, 900);
      }
    }, 2150);
  };

  const launchMatch = (
    tr: { result: "heads" | "tails"; winnerIdx: 0 | 1 },
    headsIdx: 0 | 1,
    decision: "bat" | "bowl",
  ) => {
    if (!tossTeams) return;
    const toss: Toss = { winnerIdx: tr.winnerIdx, headsIdx, result: tr.result, decision };
    const batFirst = (decision === "bat" ? tr.winnerIdx : 1 - tr.winnerIdx) as 0 | 1;
    const m: Match = {
      id: uid(),
      date: new Date().toISOString(),
      teams: tossTeams,
      overs,
      mode: mode === "quick" ? "quick" : "full",
      venue: venue.trim() || undefined,
      ground: arena,
      ballType,
      rules,
      toss,
      liveCode: Math.random().toString(16).slice(2, 10).toUpperCase(),
      updatedAt: Date.now(),
      innings: [{ battingIdx: batFirst, balls: [], striker: null, nonStriker: null, bowler: null, done: false }],
      status: "live",
      sample: false,
    };
    saveMatch(m);
    onMatchReady(m.id);
  };

  const cheatPreviewForDisplay = useMemo(() => {
    // Peek silently to set default Heads assignment BEFORE flip so the assigned side displays accurately!
    if (!tossTeams) return null;
    return peekTossCheat([
      { id: tossTeams[0].id, name: tossTeams[0].name },
      { id: tossTeams[1].id, name: tossTeams[1].name },
    ]);
  }, [tossTeams, peekTossCheat]);

  const displayHeadsIdx: 0 | 1 = useMemo(() => {
    if (!tossTeams || flipping || tossResult) return tossHeadsIdx;
    if (!cheatPreviewForDisplay) return tossHeadsIdx;
    return cheatPreviewForDisplay.winnerSide === "heads"
      ? cheatPreviewForDisplay.winnerIdx
      : ((1 - cheatPreviewForDisplay.winnerIdx) as 0 | 1);
  }, [tossTeams, flipping, tossResult, tossHeadsIdx, cheatPreviewForDisplay]);

  return (
    <Box className="anim-slide-in" sx={{ pb: 10, px: 2 }}>
      <GullyHeader
        title={step === "toss" ? "Coin Toss" : "New Match"}
        subtitle={step === "toss" ? "Flip the coin to decide who bats" : "Gully Crix match setup"}
        onBack={() => (step === "toss" ? setStep("setup") : onBack())}
      />

      {step === "setup" ? (
        <>
          {/* 3 Mode Cards: Quick Match | Full Match | Single Player (Beta) */}
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1.1, my: 1.6 }}>
            {(
              [
                { id: "quick", title: "Quick Match", sub: "2 names", icon: <FlashOnRoundedIcon fontSize="small" />, color: "#097A0A" },
                { id: "full", title: "Full Match", sub: "Squads", icon: <GroupsRoundedIcon fontSize="small" />, color: "#022EA6" },
                { id: "single", title: "Single Player", sub: "Beta", icon: <EmojiEventsRoundedIcon fontSize="small" />, color: "#A855F7" },
              ] as { id: MatchMode; title: string; sub: string; icon: React.ReactNode; color: string }[]
            ).map((m) => {
              const active = mode === m.id;
              return (
                <Box
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className="anim-pop"
                  sx={{
                    p: 1.5,
                    borderRadius: "18px",
                    cursor: "pointer",
                    bgcolor: active ? "#0B3010" : "var(--sc)",
                    border: active ? "1.5px solid var(--primary)" : "1px solid var(--gully-border)",
                    textAlign: "center",
                    transition: "all 0.2s ease",
                  }}
                >
                  <Box sx={{ color: active ? "var(--green-bright)" : m.color, display: "flex", justifyContent: "center", mb: 0.5 }}>{m.icon}</Box>
                  <Typography sx={{ fontWeight: 800, fontSize: "0.84rem", color: "var(--ivory)" }}>{m.title}</Typography>
                  <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                    {m.sub}
                  </Typography>
                </Box>
              );
            })}
          </Box>

          {/* QUICK MATCH SETUP */}
          {mode === "quick" && (
            <GullyCard hero sx={{ mb: 2 }}>
              <Typography sx={{ fontWeight: 800, fontSize: "1.08rem", color: "var(--ivory)", mb: 1.6 }}>Quick Match Teams</Typography>
              <TextField
                fullWidth
                label="Team 1 Name"
                placeholder="e.g. Sector 9 Strikers or Team A"
                value={quickA}
                onChange={(e) => setQuickA(e.target.value)}
                sx={{ mb: 1.6, "& .MuiOutlinedInput-root": { bgcolor: "var(--sc-high)" } }}
              />
              <TextField
                fullWidth
                label="Team 2 Name"
                placeholder="e.g. Lake Road Rangers or Team B"
                value={quickB}
                onChange={(e) => setQuickB(e.target.value)}
                sx={{ mb: 1, "& .MuiOutlinedInput-root": { bgcolor: "var(--sc-high)" } }}
              />
              {state.teams.length >= 2 && (
                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mt: 1.5 }}>
                  <Button
                    size="small"
                    onClick={() => {
                      setQuickA(state.teams[0].name);
                      setQuickB(state.teams[1].name);
                    }}
                    sx={{ bgcolor: "var(--sc-high)", color: "var(--green-bright)", fontSize: "0.76rem", fontWeight: 700 }}
                  >
                    Fill {state.teams[0].short} vs {state.teams[1].short}
                  </Button>
                </Box>
              )}
            </GullyCard>
          )}

          {/* FULL MATCH SETUP */}
          {mode === "full" && (
            <GullyCard hero sx={{ mb: 2 }}>
              <Typography sx={{ fontWeight: 800, fontSize: "1.08rem", color: "var(--ivory)", mb: 1.6 }}>Select Teams</Typography>
              {state.teams.length < 2 ? (
                <Box>
                  <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mb: 1.5 }}>
                    You need at least 2 saved teams for Full Match. Use Quick Match or add teams in Team Sheets.
                  </Typography>
                </Box>
              ) : (
                <>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.4, mb: 1.6 }}>
                    {teamAObj && <TeamBadge code={teamAObj.short} color={teamAObj.color} size={46} />}
                    <TextField
                      select
                      fullWidth
                      label="Team 1"
                      value={teamAId}
                      onChange={(e) => setTeamAId(e.target.value)}
                      sx={{ "& .MuiOutlinedInput-root": { bgcolor: "var(--sc-high)" } }}
                    >
                      {state.teams.map((t) => (
                        <MenuItem key={t.id} value={t.id}>
                          {t.name} ({t.players.length})
                        </MenuItem>
                      ))}
                    </TextField>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.4, mb: 1.6 }}>
                    {teamBObj && <TeamBadge code={teamBObj.short} color={teamBObj.color} size={46} />}
                    <TextField
                      select
                      fullWidth
                      label="Team 2"
                      value={teamBId}
                      onChange={(e) => setTeamBId(e.target.value)}
                      sx={{ "& .MuiOutlinedInput-root": { bgcolor: "var(--sc-high)" } }}
                    >
                      {state.teams.map((t) => (
                        <MenuItem key={t.id} value={t.id}>
                          {t.name} ({t.players.length})
                        </MenuItem>
                      ))}
                    </TextField>
                  </Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="Venue / Ground Name (optional)"
                    placeholder="e.g. Sector 9 Pitch #2"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    sx={{ "& .MuiOutlinedInput-root": { bgcolor: "var(--sc-high)" } }}
                  />
                </>
              )}
            </GullyCard>
          )}

          {/* SINGLE PLAYER (BETA) SETUP */}
          {mode === "single" && (
            <GullyCard hero sx={{ mb: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                <Typography sx={{ fontWeight: 800, fontSize: "1.08rem", color: "var(--ivory)" }}>Single Player (Beta)</Typography>
                <Box sx={{ px: 1, py: 0.2, borderRadius: "999px", bgcolor: "rgba(168,85,247,0.2)", color: "#D8B4FE", fontSize: "0.72rem", fontWeight: 800 }}>
                  7 Round Honours
                </Box>
              </Box>
              <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mb: 1.6 }}>
                Everyone bats for themselves with 1 wicket each. Highest score wins the round!
              </Typography>

              <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 700, display: "block", mb: 0.8 }}>
                Overs per batter
              </Typography>
              <Box sx={{ display: "flex", gap: 1, mb: 2 }}>
                {[1, 2, 3, 5].map((ov) => (
                  <Button
                    key={ov}
                    size="small"
                    onClick={() => setSpOvers(ov)}
                    sx={{
                      flex: 1,
                      bgcolor: spOvers === ov ? "var(--primary)" : "var(--sc-high)",
                      color: spOvers === ov ? "var(--on-primary)" : "var(--ivory)",
                      fontWeight: 800,
                    }}
                  >
                    {ov} ov
                  </Button>
                ))}
              </Box>

              <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 700, display: "block", mb: 1 }}>
                Pick batters ({spSelectedIds.length + spCustomPlayers.length} selected)
              </Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.9, mb: 1.6 }}>
                {state.squadPlayers.map((p) => {
                  const sel = spSelectedIds.includes(p.id);
                  return (
                    <Box
                      key={p.id}
                      onClick={() => toggleSpPlayer(p.id)}
                      sx={{
                        px: 1.4,
                        py: 0.7,
                        borderRadius: "999px",
                        cursor: "pointer",
                        fontWeight: 700,
                        fontSize: "0.84rem",
                        bgcolor: sel ? "var(--primary)" : "var(--sc-high)",
                        color: sel ? "var(--on-primary)" : "var(--on-surface-variant)",
                      }}
                    >
                      {p.name} {sel ? "✓" : ""}
                    </Box>
                  );
                })}
                {spCustomPlayers.map((p) => (
                  <Box key={p.id} sx={{ px: 1.4, py: 0.7, borderRadius: "999px", bgcolor: "#A855F7", color: "#FFF", fontWeight: 700, fontSize: "0.84rem" }}>
                    {p.name}
                  </Box>
                ))}
              </Box>

              <Box sx={{ display: "flex", gap: 1 }}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Add guest batter name..."
                  value={spCustomName}
                  onChange={(e) => setSpCustomName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addSpCustom()}
                />
                <Button onClick={addSpCustom} sx={{ bgcolor: "var(--sc-highest)", color: "var(--ivory)", fontWeight: 800 }}>
                  Add
                </Button>
              </Box>
            </GullyCard>
          )}

          {/* OVERS SELECTOR (for Quick & Full) */}
          {mode !== "single" && (
            <GullyCard sx={{ mb: 2 }}>
              <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--ivory)", mb: 1.4 }}>Overs per innings</Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.9 }}>
                {OVER_PRESETS.map((ov) => (
                  <Button
                    key={ov}
                    size="small"
                    onClick={() => setOvers(ov)}
                    sx={{
                      minWidth: 50,
                      bgcolor: overs === ov ? "var(--primary)" : "var(--sc-high)",
                      color: overs === ov ? "var(--on-primary)" : "var(--ivory)",
                      fontWeight: 800,
                    }}
                  >
                    {ov}
                  </Button>
                ))}
                <Button
                  size="small"
                  onClick={() => setOvers(0)}
                  sx={{
                    px: 1.8,
                    bgcolor: overs === 0 ? "var(--primary)" : "var(--sc-high)",
                    color: overs === 0 ? "var(--on-primary)" : "var(--ivory)",
                    fontWeight: 800,
                  }}
                >
                  Unlimited
                </Button>
              </Box>
            </GullyCard>
          )}

          {/* 5 ARENA PRESETS (Gully Crix Feature!) */}
          <GullyCard sx={{ mb: 2 }}>
            <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--ivory)", mb: 1.4 }}>Arena &amp; Ball</Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 1, mb: 1.6 }}>
              {ARENA_PRESETS.map((ap) => {
                const sel = arena === ap.name;
                return (
                  <Box
                    key={ap.id}
                    onClick={() => {
                      setArena(ap.name);
                      setBallType(ap.defaultBall);
                    }}
                    sx={{
                      p: 1.3,
                      borderRadius: "14px",
                      cursor: "pointer",
                      bgcolor: sel ? "#0B3010" : "var(--sc-high)",
                      border: sel ? "1.5px solid var(--primary)" : "1px solid var(--gully-border)",
                    }}
                  >
                    <Typography sx={{ fontWeight: 800, fontSize: "0.88rem", color: "var(--ivory)" }}>
                      {ap.icon} {ap.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontSize: "0.7rem" }}>
                      {ap.desc}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
            <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap" }}>
              {BALL_TYPES.map((bt) => (
                <Box
                  key={bt}
                  onClick={() => setBallType(bt)}
                  sx={{
                    px: 1.4,
                    py: 0.6,
                    borderRadius: "999px",
                    cursor: "pointer",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    bgcolor: ballType === bt ? "var(--ivory)" : "var(--sc-high)",
                    color: ballType === bt ? "var(--on-ivory)" : "var(--on-surface-variant)",
                  }}
                >
                  {bt} ball
                </Box>
              ))}
            </Box>
          </GullyCard>

          {/* 12+ GULLY RULES ACCORDION */}
          <GullyCard sx={{ mb: 2.2 }}>
            <Box
              onClick={() => setShowRules((v) => !v)}
              sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}
            >
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--ivory)" }}>Gully Rules (12+)</Typography>
                <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                  Free Hit, One Tip One Hand, Direct Hit, Last Man, Powerplays &amp; more
                </Typography>
              </Box>
              {showRules ? <ExpandLessRoundedIcon /> : <ExpandMoreRoundedIcon />}
            </Box>

            {showRules && (
              <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 1.1 }}>
                {(
                  [
                    ["autoFreeHit", "Auto Free Hit after No Ball"],
                    ["noFreeHits", "No Free Hits"],
                    ["oneTipOneHand", "One Tip One Hand Out"],
                    ["directHit", "Direct Hit Run Out"],
                    ["threeStrikes", "Three Strikes (3 consecutive dots = OUT)"],
                    ["lastManStanding", "Last Man Standing (single batter bats alone)"],
                    ["wideNoRuns", "No Runs for Wides (0-run wide)"],
                    ["nbNoRuns", "No Runs for No-Balls (0-run no-ball)"],
                    ["singleSideBatting", "Single-Side Batting"],
                    ["lateJoiners", "Allow Late Joiners mid-match"],
                    ["unequalTeams", "Allow Unequal Teams"],
                  ] as [keyof GullyRules, string][]
                ).map(([key, label]) => (
                  <Box key={key} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <Typography variant="body2" sx={{ color: "var(--ivory)", fontWeight: 600 }}>
                      {label}
                    </Typography>
                    <Switch
                      checked={!!rules[key]}
                      onChange={(e) => setRules((r) => ({ ...r, [key]: e.target.checked }))}
                    />
                  </Box>
                ))}

                <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.2, mt: 1 }}>
                  <TextField
                    select
                    size="small"
                    label="Powerplays"
                    value={rules.powerplayOvers ?? 1}
                    onChange={(e) => setRules((r) => ({ ...r, powerplayOvers: Number(e.target.value) }))}
                  >
                    <MenuItem value={0}>No Powerplay</MenuItem>
                    <MenuItem value={1}>P1 (1 over)</MenuItem>
                    <MenuItem value={2}>P1 + P2 (2 ov)</MenuItem>
                  </TextField>
                  <TextField
                    select
                    size="small"
                    label="Max overs / bowler"
                    value={rules.maxOversPerBowler ?? 2}
                    onChange={(e) => setRules((r) => ({ ...r, maxOversPerBowler: Number(e.target.value) }))}
                  >
                    <MenuItem value={0}>No limit</MenuItem>
                    <MenuItem value={1}>1 over</MenuItem>
                    <MenuItem value={2}>2 overs</MenuItem>
                    <MenuItem value={3}>3 overs</MenuItem>
                    <MenuItem value={4}>4 overs</MenuItem>
                  </TextField>
                </Box>

                {mode === "full" && state.squadPlayers.length > 0 && (
                  <TextField
                    select
                    size="small"
                    label="Common Player (plays for both sides)"
                    value={rules.commonPlayerId ?? ""}
                    onChange={(e) => setRules((r) => ({ ...r, commonPlayerId: e.target.value || undefined }))}
                  >
                    <MenuItem value="">None</MenuItem>
                    {state.squadPlayers.map((p) => (
                      <MenuItem key={p.id} value={p.id}>
                        {p.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              </Box>
            )}
          </GullyCard>

          <GreenPillButton fullWidth onClick={handleProceed} sx={{ minHeight: 52, fontSize: "1.05rem" }}>
            {mode === "single" ? "Start Single Player Round →" : "Continue to Coin Toss →"}
          </GreenPillButton>
        </>
      ) : (
        /* ==================== 3D COIN TOSS SCREEN ==================== */
        tossTeams && (
          <GullyCard hero className="anim-pop" sx={{ textAlign: "center", py: 3, px: 2.2 }}>
            <Box sx={{ display: "flex", justifyContent: "center", mb: 1.5 }}>
              <AppLogo size={54} radius={15} glow />
            </Box>
            <Typography sx={{ fontWeight: 900, fontSize: "1.45rem", color: "var(--ivory)" }}>Match Coin Toss</Typography>
            <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 0.4, mb: 2.2 }}>
              Assign Heads or Tails, then flip the coin!
            </Typography>

            {/* Side assignment cards */}
            <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.4, mb: 3 }}>
              {([0, 1] as const).map((idx) => {
                const t = tossTeams[idx];
                const isHeads = displayHeadsIdx === idx;
                return (
                  <Box
                    key={t.id}
                    onClick={() => !flipping && !tossResult && setTossHeadsIdx(displayHeadsIdx === 0 ? 1 : 0)}
                    sx={{
                      p: 1.6,
                      borderRadius: "18px",
                      bgcolor: "var(--sc-high)",
                      border: `1.5px solid ${isHeads ? "rgba(245,197,66,0.45)" : "rgba(148,163,184,0.35)"}`,
                      cursor: flipping || tossResult ? "default" : "pointer",
                    }}
                  >
                    <Box sx={{ display: "flex", justifyContent: "center", mb: 0.8 }}>
                      <TeamBadge code={t.short} color={t.color} size={44} />
                    </Box>
                    <Typography noWrap sx={{ fontWeight: 800, fontSize: "0.98rem", color: "var(--ivory)" }}>
                      {t.name}
                    </Typography>
                    <Box
                      sx={{
                        display: "inline-block",
                        mt: 0.8,
                        px: 1.4,
                        py: 0.3,
                        borderRadius: "999px",
                        bgcolor: isHeads ? "rgba(245,197,66,0.18)" : "rgba(203,213,225,0.16)",
                        color: isHeads ? "#F5C542" : "#CBD5E1",
                        fontWeight: 800,
                        fontSize: "0.8rem",
                      }}
                    >
                      {isHeads ? "HEADS (H)" : "TAILS (T)"}
                    </Box>
                  </Box>
                );
              })}
            </Box>

            {/* 3D Animated Coin */}
            <Box className="coin-scene" sx={{ my: 3 }}>
              <Box
                className={`coin ${
                  flipping && tossResult
                    ? tossResult.result === "heads"
                      ? "flip-heads"
                      : "flip-tails"
                    : tossResult?.result === "tails"
                      ? "rest-tails"
                      : ""
                }`}
              >
                <Box className="coin-face">
                  <Typography sx={{ fontSize: "2.8rem", fontWeight: 900, lineHeight: 1 }}>H</Typography>
                  <Typography sx={{ fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.08em" }}>HEADS</Typography>
                </Box>
                <Box className="coin-face coin-back">
                  <Typography sx={{ fontSize: "2.8rem", fontWeight: 900, lineHeight: 1 }}>T</Typography>
                  <Typography sx={{ fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.08em" }}>TAILS</Typography>
                </Box>
              </Box>
            </Box>

            {!tossResult ? (
              <GreenPillButton fullWidth onClick={handleFlipCoin} disabled={flipping} sx={{ minHeight: 52, fontSize: "1.08rem" }}>
                {flipping ? "Flipping coin..." : "🪙 Flip Coin"}
              </GreenPillButton>
            ) : (
              <Box className="anim-pop">
                <Typography sx={{ fontWeight: 900, fontSize: "1.35rem", color: "var(--green-bright)", mb: 0.5 }}>
                  It&apos;s {tossResult.result.toUpperCase()}! {tossTeams[tossResult.winnerIdx].name} won the toss!
                </Typography>
                <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mb: 2 }}>
                  {tossAutoDecision !== "ask" ? `Choosing to ${tossAutoDecision} first...` : `${tossTeams[tossResult.winnerIdx].name} chooses to:`}
                </Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.4 }}>
                  <GreenPillButton onClick={() => launchMatch(tossResult, displayHeadsIdx, "bat")} sx={{ minHeight: 50 }}>
                    🏏 Bat First
                  </GreenPillButton>
                  <Button
                    onClick={() => launchMatch(tossResult, displayHeadsIdx, "bowl")}
                    sx={{ bgcolor: "var(--ivory)", color: "var(--on-ivory)", fontWeight: 800, minHeight: 50, borderRadius: "999px" }}
                  >
                    ⚾ Bowl First
                  </Button>
                </Box>
              </Box>
            )}
          </GullyCard>
        )
      )}
    </Box>
  );
}
