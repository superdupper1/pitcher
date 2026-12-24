"use client";
import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import UndoRoundedIcon from "@mui/icons-material/UndoRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import { useStore } from "@/lib/store";
import { playBoundarySound, playClickSound, playWicketSound, triggerHaptic } from "@/lib/sounds";
import {
  applyBall,
  battingCards,
  bowlingCards,
  currentOverBalls,
  currentPowerplay,
  DEFAULT_GULLY_RULES,
  fmtNum,
  generateLiveCode,
  inningsScore,
  isMatchTied,
  isWicketDismissal,
  lastCompletedOver,
  livePartnership,
  maxWickets,
  nameOf,
  oversStr,
  projectedScore,
  recordBowlOut,
  settle,
  settleSuperOver,
  singlePlayerStandings,
  startSuperOver,
  target,
  undoBall,
  uid,
  type BallInput,
  type Extra,
  type Match,
  type TeamSnap,
  type WicketType,
} from "@/lib/cricket";
import { CelebrationBurst, BallCircle, GreenPillButton, GullyCard, GullyHeader, TeamBadge } from "./ui";

export default function ScoringView({
  matchId,
  onBack,
  onOpenScorecard,
  onToast,
}: {
  matchId: string;
  onBack: () => void;
  onOpenScorecard: (id: string) => void;
  onToast: (msg: string) => void;
}) {
  const { state, updateMatch, setSettings } = useStore();
  const match = state.matches.find((m) => m.id === matchId);

  // Confirm mode pending ball
  const [pending, setPending] = useState<BallInput | null>(null);
  const [overthrow, setOverthrow] = useState(0);
  const [burst, setBurst] = useState<{ title: string; subtitle?: string; color: string } | null>(null);

  // Dialogs
  const [extraDialog, setExtraDialog] = useState<null | "wd" | "nb" | "b" | "lb">(null);
  const [extraRuns, setExtraRuns] = useState(0);
  const [outOpen, setOutOpen] = useState(false);
  const [outType, setOutType] = useState<WicketType>("bowled");
  const [outBatterId, setOutBatterId] = useState("");
  const [outFielderId, setOutFielderId] = useState("");
  const [outSecondFielderId, setOutSecondFielderId] = useState("");
  const [outEnd, setOutEnd] = useState<"keeper" | "striker">("keeper");
  const [selectPlayerDialog, setSelectPlayerDialog] = useState<null | "striker" | "nonStriker" | "bowler">(null);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [editOversVal, setEditOversVal] = useState(String(match?.overs ?? 5));
  const [joinerName, setJoinerName] = useState("");
  const [bowlOutOpen, setBowlOutOpen] = useState(false);
  const [boScores, setBoScores] = useState<[number, number]>([0, 0]);

  const isOneTap = state.settings.scoringPadMode === "onetap";
  const curInn = match && match.innings.length ? match.innings[match.innings.length - 1] : null;

  const batTeam = match && curInn ? match.teams[curInn.battingIdx] : null;
  const bowlTeam = match && curInn ? match.teams[(1 - curInn.battingIdx) as 0 | 1] : null;

  // Check if active Super Over
  const activeSuperOver = match?.superOvers?.length && match.status === "live" ? match.superOvers[match.superOvers.length - 1] : null;

  const battersAtCrease = useMemo(() => {
    if (!match || !curInn) return [];
    return battingCards(match, match.innings.length - 1).lines.filter((l) => l.id === curInn.striker || l.id === curInn.nonStriker);
  }, [match, curInn]);

  const currentBowlerStats = useMemo(() => {
    if (!match || !curInn?.bowler) return null;
    const bowls = bowlingCards(match, match.innings.length - 1);
    return bowls.find((b) => b.id === curInn.bowler) ?? null;
  }, [match, curInn]);

  if (!match) {
    return (
      <Box sx={{ p: 2 }}>
        <GullyHeader title="Scoring" onBack={onBack} />
        <Typography sx={{ color: "var(--on-surface-variant)", mt: 3 }}>Match not found.</Typography>
      </Box>
    );
  }

  const fireBurst = (title: string, subtitle: string | undefined, color: string) => {
    setBurst({ title, subtitle, color });
    window.setTimeout(() => setBurst(null), 1150);
  };

  /* ---------- SINGLE PLAYER LIVE SCORING ---------- */
  if (match.mode === "single" && match.singlePlayer) {
    return (
      <SinglePlayerScoringScreen
        match={match}
        isOneTap={isOneTap}
        onTogglePadMode={() => setSettings({ scoringPadMode: isOneTap ? "confirm" : "onetap" })}
        onUpdate={(fn) => updateMatch(match.id, fn)}
        onBack={onBack}
        onOpenScorecard={() => onOpenScorecard(match.id)}
        onToast={onToast}
      />
    );
  }

  /* ---------- SUPER OVER LIVE SCORING ---------- */
  if (activeSuperOver && match.superOvers) {
    const sInnIdx = activeSuperOver.innings[0].done ? 1 : 0;
    const soInn = activeSuperOver.innings[sInnIdx];
    const soBatTeam = match.teams[soInn.battingIdx];
    const soBowlTeam = match.teams[(1 - soInn.battingIdx) as 0 | 1];
    const sc0 = inningsScore(activeSuperOver.innings[0]);
    const sc1 = inningsScore(activeSuperOver.innings[1]);
    const ensureSOPlayers = () => {
      let next = { ...soInn };
      if (!next.striker) next.striker = soBatTeam.players[0]?.id ?? null;
      if (!next.nonStriker) next.nonStriker = soBatTeam.players[1]?.id ?? next.striker;
      if (!next.bowler) next.bowler = soBowlTeam.players[soBowlTeam.players.length - 1]?.id ?? soBowlTeam.players[0]?.id ?? null;
      return next;
    };
    const deliverSO = (inp: BallInput) => {
      if (state.settings.vibrate) triggerHaptic(inp.wicket ? "wicket" : inp.runs >= 4 ? "boundary" : "tap");
      if (state.settings.soundEnabled) {
        if (inp.wicket) playWicketSound();
        else if (inp.runs >= 4) playBoundarySound(inp.runs);
        else playClickSound();
      }
      const prepared = ensureSOPlayers();
      const nextInn = applyBall(prepared, inp, { rules: match.rules, autoStrikeRotate: state.settings.autoStrikeRotate, superOver: true });
      updateMatch(match.id, (m) => {
        const sos = m.superOvers!.map((so, i) =>
          i === m.superOvers!.length - 1
            ? { ...so, innings: (sInnIdx === 0 ? [nextInn, so.innings[1]] : [so.innings[0], nextInn]) as [typeof so.innings[0], typeof so.innings[1]] }
            : so,
        );
        return settleSuperOver({ ...m, superOvers: sos });
      });
      if (inp.wicket) fireBurst("OUT!", "Super Over Wicket", "#EF4444");
      else if (inp.runs === 6) fireBurst("SIX!", "Super Over Maximum", "#C084FC");
      else if (inp.runs === 4) fireBurst("FOUR!", "Super Over Boundary", "#097A0A");
    };

    return (
      <Box className="anim-slide-in" sx={{ pb: 10, px: 2 }}>
        <GullyHeader title={`Super Over #${activeSuperOver.number}`} onBack={onBack} />
        <GullyCard hero sx={{ my: 2, border: "1.5px solid #A855F7" }}>
          <Typography sx={{ color: "#D8B4FE", fontWeight: 900, mb: 1 }}>⚡ SUPER OVER #{activeSuperOver.number}</Typography>
          <Typography sx={{ fontWeight: 800, fontSize: "1.25rem", color: "var(--ivory)" }}>
            {soBatTeam.name}: {inningsScore(soInn).runs}/{inningsScore(soInn).wkts} ({oversStr(inningsScore(soInn).balls)}/1.0)
          </Typography>
          {sInnIdx === 1 && (
            <Typography sx={{ color: "var(--green-bright)", fontWeight: 800, mt: 0.6 }}>
              Target: {sc0.runs + 1} · {match.teams[activeSuperOver.innings[0].battingIdx].short} scored {sc0.runs}/{sc0.wkts}
            </Typography>
          )}
          {sInnIdx === 0 && (
            <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 0.5 }}>
              {soBowlTeam.name} will chase next!
            </Typography>
          )}
        </GullyCard>
        <ScoringPad
          isOneTap={isOneTap}
          pending={pending}
          overthrow={overthrow}
          freeHit={!!soInn.freeHit}
          onTogglePadMode={() => setSettings({ scoringPadMode: isOneTap ? "confirm" : "onetap" })}
          onOverthrowChange={setOverthrow}
          onPickRun={(r) => {
            const inp: BallInput = { runs: r, extra: null, overthrow };
            if (isOneTap) {
              deliverSO(inp);
              setOverthrow(0);
            } else setPending(inp);
          }}
          onPickExtra={(ex) => {
            const inp: BallInput = { runs: 0, extra: ex };
            if (isOneTap) deliverSO(inp);
            else setPending(inp);
          }}
          onPickWicket={() => {
            const outId = soInn.striker ?? soBatTeam.players[0]?.id ?? "";
            deliverSO({ runs: 0, extra: null, wicket: { type: "bowled", outId } });
          }}
          onConfirmPending={() => {
            if (pending) {
              deliverSO(pending);
              setPending(null);
              setOverthrow(0);
            }
          }}
          onCancelPending={() => setPending(null)}
          onUndo={() => {
            const undone = undoBall(soInn);
            updateMatch(match.id, (m) => {
              const sos = m.superOvers!.map((so, i) =>
                i === m.superOvers!.length - 1
                  ? { ...so, innings: (sInnIdx === 0 ? [undone, so.innings[1]] : [so.innings[0], undone]) as [typeof so.innings[0], typeof so.innings[1]] }
                  : so,
              );
              return { ...m, superOvers: sos };
            });
          }}
          canUndo={soInn.balls.length > 0}
          onSwapStrike={() => {}}
          onOpenTools={() => {}}
        />
        <CelebrationBurst event={burst} />
      </Box>
    );
  }

  /* ---------- STANDARD FULL / QUICK MATCH LIVE SCORING ---------- */
  const innIdx = match.innings.length - 1;
  const sc0 = inningsScore(match.innings[0]);
  const sc1 = match.innings[1] ? inningsScore(match.innings[1]) : null;
  const curSc = curInn ? inningsScore(curInn) : sc0;
  const chaseTarget = target(match);
  const needRuns = chaseTarget !== null ? Math.max(0, chaseTarget - curSc.runs) : null;
  const remBalls = match.overs > 0 ? Math.max(0, match.overs * 6 - curSc.balls) : null;
  const rrr = needRuns !== null && remBalls ? (needRuns / remBalls) * 6 : null;
  const crr = curSc.balls ? (curSc.runs / curSc.balls) * 6 : 0;
  const proj = projectedScore(match, innIdx);
  const pp = curInn ? currentPowerplay(match.rules, curSc.balls, match.overs) : null;
  const part = curInn ? livePartnership(curInn) : null;
  const thisOver = curInn ? currentOverBalls(curInn) : [];
  const endOfOver = curInn ? lastCompletedOver(curInn, match, innIdx) : null;

  // Check if match already completed!
  if (match.status === "done") {
    return (
      <Box className="anim-pop" sx={{ pb: 10, px: 2 }}>
        <GullyHeader title="Match Finished" onBack={onBack} />
        <GullyCard hero sx={{ my: 2, textAlign: "center", py: 3 }}>
          <Typography sx={{ fontSize: "3rem" }}>🏆</Typography>
          <Typography sx={{ fontWeight: 900, fontSize: "1.5rem", color: "var(--green-bright)", mt: 1 }}>{match.resultText}</Typography>
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 1 }}>
            {match.teams[0].name} {sc0.runs}/{sc0.wkts} ({oversStr(sc0.balls)}) vs {match.teams[1].name} {sc1 ? `${sc1.runs}/${sc1.wkts} (${oversStr(sc1.balls)})` : "—"}
          </Typography>

          {isMatchTied(match) && (
            <Box sx={{ mt: 2.5, display: "flex", gap: 1.2, justifyContent: "center", flexWrap: "wrap" }}>
              <GreenPillButton
                onClick={() => {
                  updateMatch(match.id, (m) => startSuperOver(m));
                  onToast("Super Over started!");
                }}
              >
                ⚡ Play Super Over
              </GreenPillButton>
              <Button
                onClick={() => setBowlOutOpen(true)}
                sx={{ bgcolor: "var(--sc-highest)", color: "var(--ivory)", fontWeight: 800, px: 2.4 }}
              >
                🎳 Bowl Out
              </Button>
            </Box>
          )}

          <Box sx={{ mt: 2.5 }}>
            <GreenPillButton fullWidth onClick={() => onOpenScorecard(match.id)}>
              View Full Scorecard &amp; Awards
            </GreenPillButton>
          </Box>
        </GullyCard>
        <BowlOutDialog
          open={bowlOutOpen}
          teams={match.teams}
          scores={boScores}
          onChange={setBoScores}
          onClose={() => setBowlOutOpen(false)}
          onSave={() => {
            updateMatch(match.id, (m) => recordBowlOut(m, boScores));
            setBowlOutOpen(false);
          }}
        />
      </Box>
    );
  }

  // Ready to start 2nd innings (Innings Break)
  if (curInn?.done && innIdx === 0 && !match.rules?.singleSideBatting) {
    const nextBatIdx = (1 - curInn.battingIdx) as 0 | 1;
    return (
      <Box className="anim-pop" sx={{ pb: 10, px: 2 }}>
        <GullyHeader title="Innings Break" onBack={onBack} />
        <GullyCard hero sx={{ my: 2, textAlign: "center", py: 3 }}>
          <Typography sx={{ fontSize: "2.6rem" }}>🍵</Typography>
          <Typography sx={{ fontWeight: 900, fontSize: "1.45rem", color: "var(--ivory)", mt: 1 }}>
            {match.teams[curInn.battingIdx].name} {curSc.runs}/{curSc.wkts} ({oversStr(curSc.balls)})
          </Typography>
          <Typography sx={{ color: "var(--green-bright)", fontWeight: 800, fontSize: "1.1rem", mt: 1 }}>
            {match.teams[nextBatIdx].name} need {curSc.runs + 1} {match.overs > 0 ? `in ${match.overs} overs` : "to win"}
          </Typography>
          <GreenPillButton
            fullWidth
            sx={{ mt: 3, minHeight: 50 }}
            onClick={() => {
              updateMatch(match.id, (m) => ({
                ...m,
                innings: [...m.innings, { battingIdx: nextBatIdx, balls: [], striker: null, nonStriker: null, bowler: null, done: false }],
                updatedAt: Date.now(),
              }));
            }}
          >
            Start 2nd Innings ({match.teams[nextBatIdx].short} Batting)
          </GreenPillButton>
        </GullyCard>
      </Box>
    );
  }

  const needsPlayers =
    curInn &&
    (!curInn.striker || (!curInn.nonStriker && !curInn.lastManMode) || !curInn.bowler);

  const handleDeliverBall = (inp: BallInput) => {
    if (!curInn) return;
    if (curInn.freeHit && inp.wicket && !isWicketDismissal(inp.wicket.type)) {
      onToast("Free Hit! Batter is NOT OUT!");
    }
    if (state.settings.vibrate) triggerHaptic(inp.wicket ? "wicket" : inp.runs >= 4 ? "boundary" : "tap");
    if (state.settings.soundEnabled) {
      if (inp.wicket) playWicketSound();
      else if (inp.runs >= 4) playBoundarySound(inp.runs);
      else playClickSound();
    }

    // Auto-select next batter or bowler if needed on Quick Match for seamless 2-tap play
    let prepared = { ...curInn };
    if (!prepared.striker && batTeam?.players.length) {
      const outIds = new Set(prepared.balls.filter((b) => b.wicket && isWicketDismissal(b.wicket.type)).map((b) => b.wicket!.outId));
      const nextB = batTeam.players.find((p) => !outIds.has(p.id) && p.id !== prepared.nonStriker);
      if (nextB) prepared.striker = nextB.id;
    }
    if (!prepared.nonStriker && !prepared.lastManMode && batTeam?.players.length) {
      const outIds = new Set(prepared.balls.filter((b) => b.wicket && isWicketDismissal(b.wicket.type)).map((b) => b.wicket!.outId));
      const nextB = batTeam.players.find((p) => !outIds.has(p.id) && p.id !== prepared.striker);
      if (nextB) prepared.nonStriker = nextB.id;
    }
    if (!prepared.bowler && bowlTeam?.players.length) {
      const lastBowler = prepared.balls[prepared.balls.length - 1]?.bowlerId;
      const nextBw = bowlTeam.players.find((p) => p.id !== lastBowler) ?? bowlTeam.players[0];
      if (nextBw) prepared.bowler = nextBw.id;
    }

    let nextInn = applyBall(prepared, inp, { rules: match.rules, autoStrikeRotate: state.settings.autoStrikeRotate });

    // If Last Man Standing triggers (1 wicket left and lastManStanding ON!)
    const wktsNow = inningsScore(nextInn).wkts;
    const squadSize = batTeam?.players.length ?? 2;
    if (match.rules?.lastManStanding && wktsNow === squadSize - 1 && !nextInn.lastManMode) {
      nextInn = { ...nextInn, lastManMode: true, nonStriker: nextInn.striker ?? nextInn.nonStriker };
      onToast("Last Man Standing active! Single batter continues.");
    }

    updateMatch(match.id, (m) => {
      const innings = m.innings.map((x, i) => (i === innIdx ? nextInn : x));
      return settle({ ...m, innings, updatedAt: Date.now() });
    });

    if (inp.wicket && inp.wicket.type !== "retired hurt") {
      fireBurst("OUT!", `${inp.wicket.type.toUpperCase()} · ${nameOf(match, inp.wicket.outId)}`, "#EF4444");
    } else if (inp.runs === 6) {
      fireBurst("SIX!", "6 runs over the ropes!", "#C084FC");
    } else if (inp.runs === 4) {
      fireBurst("FOUR!", "Cracked to the boundary!", "#097A0A");
    } else if (inningsScore(nextInn).balls > 0 && inningsScore(nextInn).balls % 6 === 0) {
      const ovDone = lastCompletedOver(nextInn, match, innIdx);
      if (ovDone && ovDone.runs === 0) fireBurst("MAIDEN!", "0 runs conceded", "#F59E0B");
    }
  };

  const openWicketSheet = () => {
    setOutType("bowled");
    setOutBatterId(curInn?.striker ?? "");
    setOutFielderId("");
    setOutSecondFielderId("");
    setOutEnd("keeper");
    setOutOpen(true);
  };

  return (
    <Box className="anim-slide-in" sx={{ pb: 10, px: 2 }}>
      <GullyHeader
        title="Live Scoring"
        subtitle={`${match.mode === "quick" ? "Quick" : "Full"} · ${match.ground ?? "Gully"} · ${match.ballType ?? "Tennis"}`}
        onBack={onBack}
        right={
          <>
            <IconButton
              size="small"
              onClick={() => setToolsOpen(true)}
              sx={{ color: "var(--ivory)", bgcolor: "var(--sc)", border: "1px solid var(--gully-border)" }}
            >
              <TuneRoundedIcon fontSize="small" />
            </IconButton>
            <Button
              size="small"
              onClick={() => {
                if (!match.liveCode) updateMatch(match.id, (m) => ({ ...m, liveCode: generateLiveCode() }));
                onToast(`Live stream code: ${match.liveCode ?? "DE60836A"} (copied!)`);
                navigator.clipboard?.writeText(`Gully Crix Live · ${match.liveCode ?? "DE60836A"}`).catch(() => {});
              }}
              startIcon={<ShareRoundedIcon sx={{ fontSize: "0.95rem !important" }} />}
              sx={{ bgcolor: "var(--sc-high)", color: "var(--green-bright)", borderRadius: "999px", fontWeight: 800, fontSize: "0.76rem", px: 1.4 }}
            >
              Go Live
            </Button>
          </>
        }
      />

      {/* LIVE SCOREBOARD HERO CARD (Exact Match to Screenshot 152840!) */}
      <GullyCard hero sx={{ my: 1.6 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
            <Box className="live-dot" sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: "#DC2626" }} />
            <Typography sx={{ fontWeight: 900, fontSize: "0.86rem", color: "#EF5350", letterSpacing: "0.04em" }}>LIVE</Typography>
            {pp && (
              <Box sx={{ px: 1, py: 0.15, borderRadius: "999px", bgcolor: "rgba(30,136,229,0.2)", color: "#60A5FA", fontSize: "0.7rem", fontWeight: 800 }}>
                POWERPLAY P{pp}
              </Box>
            )}
            {curInn?.freeHit && (
              <Box className="anim-pop" sx={{ px: 1, py: 0.15, borderRadius: "999px", bgcolor: "#F59E0B", color: "#140C00", fontSize: "0.72rem", fontWeight: 900 }}>
                ★ FREE HIT
              </Box>
            )}
          </Box>
          <Box
            onClick={() => {
              const code = match.liveCode ?? "DE60836A";
              navigator.clipboard?.writeText(code).catch(() => {});
              onToast(`Live Code ${code} copied!`);
            }}
            sx={{ display: "flex", alignItems: "center", gap: 0.5, cursor: "pointer" }}
          >
            <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 700 }}>
              {match.liveCode ?? "DE60836A"}
            </Typography>
            <ContentCopyRoundedIcon sx={{ fontSize: 13, color: "var(--on-surface-variant)" }} />
          </Box>
        </Box>

        {/* Both Team Scores */}
        {([0, 1] as const).map((ti) => {
          const ts = ti === 0 ? sc0 : sc1;
          const t = match.teams[ti];
          const isBattingNow = curInn?.battingIdx === ti;
          return (
            <Box key={t.id} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, minWidth: 0 }}>
                <TeamBadge code={t.short} color={t.color} size={40} />
                <Typography noWrap sx={{ fontWeight: 800, fontSize: "1.06rem", color: isBattingNow ? "var(--ivory)" : "#9FB0A4" }}>
                  {t.name}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.5 }}>
                <Typography className="score-bump" sx={{ fontWeight: 900, fontSize: "1.85rem", color: isBattingNow ? "var(--ivory)" : "#9FB0A4" }}>
                  {ts ? `${ts.runs}/${ts.wkts}` : "0/0"}
                </Typography>
                <Typography sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>
                  ({oversStr(ts?.balls ?? 0)})
                  {match.overs > 0 ? `/${match.overs}` : ""}
                </Typography>
              </Box>
            </Box>
          );
        })}

        {/* Chase Target / CRR / Projected */}
        <Box sx={{ mt: 1.2, pt: 1.2, borderTop: "1px solid var(--gully-border)", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
          {needRuns !== null && remBalls !== null ? (
            <Typography sx={{ fontWeight: 800, color: "var(--green-bright)", fontSize: "0.92rem" }}>
              Need {needRuns} from {remBalls} balls{rrr !== null ? ` · RRR ${fmtNum(rrr, 2)}` : ""}
            </Typography>
          ) : (
            <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>
              CRR {fmtNum(crr, 2)}
              {proj !== null ? ` · Proj ${proj}` : ""} · Max {maxWickets(match, innIdx)} wkts
            </Typography>
          )}
          {match.rules?.maxOversPerBowler ? (
            <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
              Spells up to {match.rules.maxOversPerBowler} ov
            </Typography>
          ) : null}
        </Box>
      </GullyCard>

      {/* AT THE CREASE + THIS OVER (Screenshot 152840) */}
      <GullyCard sx={{ mb: 1.6, p: 1.8 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.2 }}>
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
            <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>At the crease</Typography>
            {part && (
              <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                Partnership {part.runs} ({part.balls})
              </Typography>
            )}
          </Box>
          {curInn?.striker && curInn?.nonStriker && (
            <IconButton
              size="small"
              onClick={() =>
                updateMatch(match.id, (m) => ({
                  ...m,
                  innings: m.innings.map((x, i) => (i === innIdx ? { ...x, striker: x.nonStriker, nonStriker: x.striker } : x)),
                }))
              }
              title="Swap strike"
              sx={{ color: "var(--green-bright)", bgcolor: "var(--sc-high)" }}
            >
              <SwapHorizRoundedIcon fontSize="small" />
            </IconButton>
          )}
        </Box>

        {battersAtCrease.length === 0 ? (
          <Box sx={{ display: "flex", gap: 1, mb: 1 }}>
            <Button
              fullWidth
              onClick={() => setSelectPlayerDialog("striker")}
              sx={{ bgcolor: "var(--primary)", color: "var(--on-primary)", fontWeight: 800 }}
            >
              Select Opening Batters &amp; Bowler
            </Button>
          </Box>
        ) : (
          battersAtCrease.map((b) => (
            <Box
              key={b.id}
              onClick={() => setSelectPlayerDialog(b.id === curInn?.striker ? "striker" : "nonStriker")}
              sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", py: 0.8, borderTop: "1px solid var(--gully-border)", cursor: "pointer" }}
            >
              <Box>
                <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>{b.name}</Typography>
                {curInn?.striker === b.id && (
                  <Typography variant="caption" sx={{ color: "var(--green-bright)", fontWeight: 800 }}>
                    on strike
                  </Typography>
                )}
              </Box>
              <Box sx={{ display: "flex", gap: 2 }}>
                <Typography sx={{ fontWeight: 800, color: "var(--ivory)", minWidth: 22, textAlign: "right" }}>{b.runs}</Typography>
                <Typography sx={{ color: "var(--on-surface-variant)", minWidth: 22, textAlign: "right" }}>{b.balls}</Typography>
                <Typography sx={{ color: "var(--on-surface-variant)", minWidth: 22, textAlign: "right" }}>{b.fours}×4</Typography>
                <Typography sx={{ color: "var(--on-surface-variant)", minWidth: 22, textAlign: "right" }}>{b.sixes}×6</Typography>
              </Box>
            </Box>
          ))
        )}

        {/* Bowler + This Over */}
        <Box sx={{ mt: 1.4, pt: 1.2, borderTop: "1px solid var(--gully-border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Box onClick={() => setSelectPlayerDialog("bowler")} sx={{ cursor: "pointer" }}>
            <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", display: "block" }}>
              Bowler (tap to change)
            </Typography>
            <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>
              {curInn?.bowler ? nameOf(match, curInn.bowler) : "Choose bowler"}
              {currentBowlerStats ? ` · ${oversStr(currentBowlerStats.balls)}-${currentBowlerStats.runs}-${currentBowlerStats.wkts}` : ""}
            </Typography>
          </Box>
          {curInn?.freeHit && (
            <Typography sx={{ fontWeight: 800, fontSize: "0.78rem", color: "#F59E0B" }}>Free Hit active</Typography>
          )}
        </Box>

        <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap", mt: 1.3 }}>
          {thisOver.length === 0 ? (
            <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
              New over ready · tap a run below
            </Typography>
          ) : (
            thisOver.map((b) => {
              const lbl = b.wicket && b.wicket.type !== "retired hurt" ? "W" : b.extra ? (b.extra === "wd" ? "Wd" : b.extra === "nb" ? "Nb" : `${b.extraRuns}${b.extra.toUpperCase()}`) : String(b.runs);
              const v =
                lbl === "W" ? "wicket" : lbl === "4" ? "four" : lbl === "6" ? "six" : lbl === "0" ? "dot" : b.extra ? "extra" : "run";
              return <BallCircle key={b.id} label={lbl} variant={v} size={34} />;
            })
          )}
        </Box>

        {endOfOver && needsPlayers && !curInn?.bowler && (
          <Box sx={{ mt: 1.3, p: 1.2, borderRadius: "12px", bgcolor: "rgba(34,196,75,0.12)", border: "1px solid rgba(34,196,75,0.25)" }}>
            <Typography variant="caption" sx={{ color: "var(--green-bright)", fontWeight: 800 }}>
              End of Over {endOfOver.overNum}: {endOfOver.runs} runs{endOfOver.wkts ? `, ${endOfOver.wkts} wkt` : ""} ({endOfOver.bowlerFigures}) · Pick next bowler!
            </Typography>
          </Box>
        )}
      </GullyCard>

      {/* SCORING PAD (Confirm Mode vs One-Tap Pad Mode!) */}
      <ScoringPad
        isOneTap={isOneTap}
        pending={pending}
        overthrow={overthrow}
        freeHit={!!curInn?.freeHit}
        onTogglePadMode={() => setSettings({ scoringPadMode: isOneTap ? "confirm" : "onetap" })}
        onOverthrowChange={setOverthrow}
        onPickRun={(r) => {
          const inp: BallInput = { runs: r, extra: null, overthrow };
          if (isOneTap) {
            handleDeliverBall(inp);
            setOverthrow(0);
          } else {
            setPending(inp);
          }
        }}
        onPickExtra={(ex) => {
          setExtraRuns(0);
          setExtraDialog(ex);
        }}
        onPickWicket={openWicketSheet}
        onConfirmPending={() => {
          if (pending) {
            handleDeliverBall(pending);
            setPending(null);
            setOverthrow(0);
          }
        }}
        onCancelPending={() => setPending(null)}
        onUndo={() => {
          if (!curInn || !curInn.balls.length) return;
          const undone = undoBall(curInn);
          updateMatch(match.id, (m) => {
            const innings = m.innings.map((x, i) => (i === innIdx ? undone : x));
            return settle({ ...m, innings });
          });
          setPending(null);
          onToast("Last ball undone");
        }}
        canUndo={(curInn?.balls.length ?? 0) > 0}
        onSwapStrike={() =>
          updateMatch(match.id, (m) => ({
            ...m,
            innings: m.innings.map((x, i) => (i === innIdx ? { ...x, striker: x.nonStriker, nonStriker: x.striker } : x)),
          }))
        }
        onOpenTools={() => {
          setEditOversVal(String(match.overs));
          setToolsOpen(true);
        }}
      />

      {/* Extra Runs Dialog (Wide / No Ball / Bye / Leg Bye) */}
      <Dialog open={!!extraDialog} onClose={() => setExtraDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ color: "var(--ivory)", fontWeight: 800 }}>
          {extraDialog === "wd" ? "Wide Ball" : extraDialog === "nb" ? "No Ball" : extraDialog === "b" ? "Bye Runs" : "Leg Bye Runs"}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mb: 1.5 }}>
            Additional runs scored on this {extraDialog === "wd" ? "wide" : extraDialog === "nb" ? "no-ball" : "extra"}:
          </Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 1 }}>
            {[0, 1, 2, 3, 4, 6].map((r) => (
              <Button
                key={r}
                onClick={() => setExtraRuns(r)}
                sx={{
                  minHeight: 46,
                  fontSize: "1.1rem",
                  fontWeight: 800,
                  bgcolor: extraRuns === r ? "var(--primary)" : "var(--sc-high)",
                  color: extraRuns === r ? "var(--on-primary)" : "var(--ivory)",
                }}
              >
                +{r}
              </Button>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setExtraDialog(null)} sx={{ color: "var(--on-surface-variant)" }}>
            Cancel
          </Button>
          <GreenPillButton
            onClick={() => {
              if (!extraDialog) return;
              const ex: Extra = extraDialog;
              const inp: BallInput = { runs: ex === "wd" || ex === "nb" ? extraRuns : 0, extra: ex };
              // For byes/leg-byes applyBall treats inp.runs as extraRuns when extra==='b'||'lb'
              if (ex === "b" || ex === "lb") inp.runs = extraRuns;
              setExtraDialog(null);
              if (isOneTap) handleDeliverBall(inp);
              else setPending(inp);
            }}
          >
            Record {extraDialog?.toUpperCase()}
          </GreenPillButton>
        </DialogActions>
      </Dialog>

      {/* Full Dismissal Sheet (All 12 Gully Crix Wicket Types!) */}
      <Dialog open={outOpen} onClose={() => setOutOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ color: "var(--ivory)", fontWeight: 800 }}>Wicket / Dismissal</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <Box>
            <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 700, display: "block", mb: 0.8 }}>
              Dismissal Type
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.8 }}>
              {(
                [
                  ["bowled", "Bowled"],
                  ["caught", "Caught"],
                  ["lbw", "LBW"],
                  ["run out", "Run Out"],
                  ["stumped", "Stumped"],
                  ["hit wicket", "Hit Wicket"],
                  ["one tip one hand", "One Tip One Hand"],
                  ["direct hit", "Direct Hit"],
                  ["obstructing the field", "Obstructing Field"],
                  ["hit the ball twice", "Hit Ball Twice"],
                  ["timed out", "Timed Out"],
                  ["retired hurt", "Retire Hurt (Not Out)"],
                  ["retired out", "Retire Out"],
                ] as [WicketType, string][]
              ).map(([wt, lbl]) => (
                <Box
                  key={wt}
                  onClick={() => setOutType(wt)}
                  sx={{
                    px: 1.3,
                    py: 0.65,
                    borderRadius: "999px",
                    cursor: "pointer",
                    fontWeight: 700,
                    fontSize: "0.8rem",
                    bgcolor: outType === wt ? "#DC2626" : "var(--sc-high)",
                    color: "#FFF",
                  }}
                >
                  {lbl}
                </Box>
              ))}
            </Box>
          </Box>

          <TextField select size="small" label="Batter Out" value={outBatterId} onChange={(e) => setOutBatterId(e.target.value)}>
            {[curInn?.striker, curInn?.nonStriker]
              .filter(Boolean)
              .map((id) => (
                <option key={id!} value={id!}>
                  {nameOf(match, id)}
                </option>
              ))}
          </TextField>

          {outType === "run out" && (
            <Box>
              <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 700, display: "block", mb: 0.6 }}>
                Run Out End (Gully Crix 2-step)
              </Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
                <Button
                  size="small"
                  onClick={() => setOutEnd("keeper")}
                  sx={{ bgcolor: outEnd === "keeper" ? "var(--primary)" : "var(--sc-high)", color: outEnd === "keeper" ? "var(--on-primary)" : "var(--ivory)", fontWeight: 800 }}
                >
                  Keeper End
                </Button>
                <Button
                  size="small"
                  onClick={() => setOutEnd("striker")}
                  sx={{ bgcolor: outEnd === "striker" ? "var(--primary)" : "var(--sc-high)", color: outEnd === "striker" ? "var(--on-primary)" : "var(--ivory)", fontWeight: 800 }}
                >
                  Bowler End
                </Button>
              </Box>
            </Box>
          )}

          {["caught", "run out", "stumped", "one tip one hand", "direct hit"].includes(outType) && bowlTeam && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.4 }}>
              <TextField select size="small" label="Fielder" value={outFielderId} onChange={(e) => setOutFielderId(e.target.value)}>
                <option value="">Select fielder</option>
                {bowlTeam.players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </TextField>
              {outType === "run out" && (
                <TextField select size="small" label="Second Fielder (optional)" value={outSecondFielderId} onChange={(e) => setOutSecondFielderId(e.target.value)}>
                  <option value="">None</option>
                  {bowlTeam.players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </TextField>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOutOpen(false)} sx={{ color: "var(--on-surface-variant)" }}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              const outId = outBatterId || curInn?.striker || "";
              const inp: BallInput = {
                runs: 0,
                extra: null,
                wicket: {
                  type: outType,
                  outId,
                  fielder: outFielderId || undefined,
                  secondFielder: outSecondFielderId || undefined,
                  end: outType === "run out" ? outEnd : undefined,
                },
              };
              setOutOpen(false);
              handleDeliverBall(inp);
            }}
            sx={{ bgcolor: outType === "retired hurt" ? "#F59E0B" : "#DC2626", color: "#FFF", fontWeight: 800, borderRadius: "999px", px: 2.5 }}
          >
            Confirm {outType === "retired hurt" ? "Retire Hurt" : "OUT"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Select Batter / Bowler Dialog */}
      <Dialog open={!!selectPlayerDialog} onClose={() => setSelectPlayerDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ color: "var(--ivory)", fontWeight: 800 }}>
          {selectPlayerDialog === "bowler" ? "Select Bowler" : selectPlayerDialog === "striker" ? "Select Striker (On Strike)" : "Select Non-Striker"}
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          {(selectPlayerDialog === "bowler" ? bowlTeam?.players ?? [] : batTeam?.players ?? []).map((p) => (
            <Button
              key={p.id}
              onClick={() => {
                const role = selectPlayerDialog;
                setSelectPlayerDialog(null);
                updateMatch(match.id, (m) => ({
                  ...m,
                  innings: m.innings.map((x, i) => {
                    if (i !== innIdx) return x;
                    if (role === "striker") return { ...x, striker: p.id };
                    if (role === "nonStriker") return { ...x, nonStriker: p.id };
                    return { ...x, bowler: p.id };
                  }),
                }));
              }}
              sx={{ justifyContent: "flex-start", bgcolor: "var(--sc)", color: "var(--ivory)", py: 1.2, px: 2, borderRadius: "14px", fontWeight: 700 }}
            >
              {p.name}
            </Button>
          ))}
        </DialogContent>
      </Dialog>

      {/* In-Match Tools Dialog (Change Overs Mid-Match, Late Joiner, Declare, End Match, Super Over!) */}
      <Dialog open={toolsOpen} onClose={() => setToolsOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ color: "var(--ivory)", fontWeight: 800 }}>Match Controls</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {/* Change Overs Mid-Match (Gully Crix Feature!) */}
          <Box sx={{ p: 1.5, borderRadius: "16px", bgcolor: "var(--sc)" }}>
            <Typography variant="caption" sx={{ color: "var(--green-bright)", fontWeight: 800 }}>
              CHANGE OVERS MID-MATCH
            </Typography>
            <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
              <TextField size="small" type="number" fullWidth label="Overs" value={editOversVal} onChange={(e) => setEditOversVal(e.target.value)} />
              <Button
                onClick={() => {
                  const n = Math.max(0, Number(editOversVal) || 0);
                  updateMatch(match.id, (m) => settle({ ...m, overs: n }));
                  onToast(`Overs updated to ${n || "Unlimited"}`);
                }}
                sx={{ bgcolor: "var(--primary)", color: "var(--on-primary)", fontWeight: 800, px: 2 }}
              >
                Update
              </Button>
            </Box>
          </Box>

          {/* Late Joiner */}
          {match.rules?.lateJoiners && batTeam && (
            <Box sx={{ p: 1.5, borderRadius: "16px", bgcolor: "var(--sc)" }}>
              <Typography variant="caption" sx={{ color: "var(--green-bright)", fontWeight: 800 }}>
                ADD LATE JOINER TO {batTeam.short}
              </Typography>
              <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
                <TextField size="small" fullWidth placeholder="New player name" value={joinerName} onChange={(e) => setJoinerName(e.target.value)} />
                <Button
                  onClick={() => {
                    if (!joinerName.trim()) return;
                    const np = { id: uid(), name: joinerName.trim() };
                    const bIdx = curInn!.battingIdx;
                    updateMatch(match.id, (m) => {
                      const teams = m.teams.map((t, idx) => (idx === bIdx ? { ...t, players: [...t.players, np] } : t)) as [typeof m.teams[0], typeof m.teams[1]];
                      return { ...m, teams };
                    });
                    setJoinerName("");
                    onToast(`${np.name} added as late joiner!`);
                  }}
                  sx={{ bgcolor: "var(--sc-highest)", color: "var(--ivory)", fontWeight: 800 }}
                >
                  Add
                </Button>
              </Box>
            </Box>
          )}

          {/* Declare Innings / End Match */}
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
            <Button
              onClick={() => {
                setToolsOpen(false);
                updateMatch(match.id, (m) => {
                  const innings = m.innings.map((x, i) => (i === innIdx ? { ...x, declared: true, done: true } : x));
                  return settle({ ...m, innings });
                });
                onToast("Innings declared");
              }}
              sx={{ bgcolor: "var(--sc-high)", color: "var(--ivory)", fontWeight: 700 }}
            >
              Declare Innings
            </Button>
            <Button
              onClick={() => {
                setToolsOpen(false);
                onOpenScorecard(match.id);
              }}
              sx={{ bgcolor: "var(--sc-high)", color: "var(--green-bright)", fontWeight: 700 }}
            >
              View Scorecard
            </Button>
          </Box>
        </DialogContent>
      </Dialog>

      <CelebrationBurst event={burst} />
    </Box>
  );
}

/* ---------- Reusable Gully Crix Scoring Pad (Confirm Mode & One-Tap Mode!) ---------- */
function ScoringPad({
  isOneTap,
  pending,
  overthrow,
  freeHit,
  onTogglePadMode,
  onOverthrowChange,
  onPickRun,
  onPickExtra,
  onPickWicket,
  onConfirmPending,
  onCancelPending,
  onUndo,
  canUndo,
  onSwapStrike,
  onOpenTools,
}: {
  isOneTap: boolean;
  pending: BallInput | null;
  overthrow: number;
  freeHit: boolean;
  onTogglePadMode: () => void;
  onOverthrowChange: (n: number) => void;
  onPickRun: (r: number) => void;
  onPickExtra: (ex: "wd" | "nb" | "b" | "lb") => void;
  onPickWicket: () => void;
  onConfirmPending: () => void;
  onCancelPending: () => void;
  onUndo: () => void;
  canUndo: boolean;
  onSwapStrike: () => void;
  onOpenTools: () => void;
}) {
  return (
    <GullyCard hero sx={{ p: 1.8 }}>
      {/* Header with Confirm vs One-Tap Pad toggle (Gully Crix v4.1+!) */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.4 }}>
        <Box
          onClick={onTogglePadMode}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.8,
            px: 1.4,
            py: 0.5,
            borderRadius: "999px",
            bgcolor: "var(--sc-high)",
            border: "1px solid var(--gully-border)",
            cursor: "pointer",
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 800, color: isOneTap ? "var(--green-bright)" : "var(--ivory)" }}>
            {isOneTap ? "⚡ One-Tap Pad" : "✓ Confirm Pad"}
          </Typography>
          <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
            (switch)
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 0.6 }}>
          <IconButton size="small" onClick={onUndo} disabled={!canUndo} sx={{ color: "var(--ivory)", bgcolor: "var(--sc-high)" }} title="Undo ball">
            <UndoRoundedIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={onSwapStrike} sx={{ color: "var(--ivory)", bgcolor: "var(--sc-high)" }} title="Swap strike">
            <SwapHorizRoundedIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={onOpenTools} sx={{ color: "var(--ivory)", bgcolor: "var(--sc-high)" }} title="Match controls">
            <TuneRoundedIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {/* Run Buttons Grid: 0, 1, 2, 3, 4, 6 */}
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1.1, mb: 1.2 }}>
        {[0, 1, 2, 3, 4, 6].map((r) => {
          const isSel = !isOneTap && pending && !pending.extra && pending.runs === r;
          let bg = "var(--sc-high)";
          let color = "var(--ivory)";
          if (r === 4) {
            bg = "#1A7F37";
            color = "#FFFFFF";
          } else if (r === 6) {
            bg = "#7E22CE";
            color = "#FFFFFF";
          }
          if (isSel) {
            bg = "var(--ivory)";
            color = "var(--on-ivory)";
          }
          return (
            <Button
              key={r}
              onClick={() => onPickRun(r)}
              className="anim-pop"
              sx={{
                minHeight: 54,
                fontSize: "1.45rem",
                fontWeight: 900,
                borderRadius: "16px",
                bgcolor: bg,
                color,
                border: isSel ? "2px solid var(--primary)" : "1px solid var(--gully-border)",
                "&:active": { transform: "scale(0.94)" },
              }}
            >
              {r}
            </Button>
          );
        })}
      </Box>

      {/* Extras + OUT Row */}
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 1, mb: 1.2 }}>
        {(
          [
            ["wd", "Wide"],
            ["nb", "No Ball"],
            ["b", "Bye"],
            ["lb", "Leg Bye"],
          ] as ["wd" | "nb" | "b" | "lb", string][]
        ).map(([code, lbl]) => (
          <Button
            key={code}
            size="small"
            onClick={() => onPickExtra(code)}
            sx={{
              minHeight: 44,
              borderRadius: "13px",
              bgcolor: !isOneTap && pending?.extra === code ? "#E58E26" : "var(--sc-high)",
              color: !isOneTap && pending?.extra === code ? "#140C00" : "var(--ivory)",
              fontWeight: 800,
              fontSize: "0.82rem",
            }}
          >
            {lbl}
          </Button>
        ))}
      </Box>

      {/* Overthrows + Wicket Button */}
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1.35fr", gap: 1.1, alignItems: "center", mb: !isOneTap ? 1.4 : 0 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", bgcolor: "var(--sc-high)", borderRadius: "14px", px: 1.4, py: 0.8 }}>
          <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 700 }}>
            Overthrow
          </Typography>
          <Box sx={{ display: "flex", gap: 0.5 }}>
            {[0, 1, 2].map((ov) => (
              <Box
                key={ov}
                onClick={() => onOverthrowChange(ov)}
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: "8px",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  fontWeight: 800,
                  fontSize: "0.78rem",
                  bgcolor: overthrow === ov ? "var(--primary)" : "var(--sc)",
                  color: overthrow === ov ? "var(--on-primary)" : "var(--ivory)",
                }}
              >
                +{ov}
              </Box>
            ))}
          </Box>
        </Box>

        <Button
          onClick={onPickWicket}
          sx={{
            minHeight: 48,
            borderRadius: "14px",
            bgcolor: freeHit ? "#991B1B" : "#DC2626",
            color: "#FFFFFF",
            fontWeight: 900,
            fontSize: "1rem",
            letterSpacing: "0.04em",
            "&:active": { transform: "scale(0.96)" },
          }}
        >
          {freeHit ? "OUT (Run Out only on FH)" : "OUT · WICKET"}
        </Button>
      </Box>

      {/* Confirm Mode Next Ball Bar */}
      {!isOneTap && (
        <Box
          className="anim-pop"
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
            p: 1.2,
            borderRadius: "16px",
            bgcolor: "var(--sc-high)",
            border: pending ? "1.5px solid var(--primary)" : "1px solid var(--gully-border)",
          }}
        >
          <Box>
            <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", display: "block" }}>
              {pending ? "Selected delivery" : "Tap a run or extra"}
            </Typography>
            <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>
              {pending
                ? pending.extra
                  ? `${pending.extra.toUpperCase()} (+${pending.runs})`
                  : `${pending.runs + (pending.overthrow ?? 0)} Run${pending.runs === 1 ? "" : "s"}`
                : "Waiting for selection"}
            </Typography>
          </Box>
          <Box sx={{ display: "flex", gap: 0.8 }}>
            {pending && (
              <Button size="small" onClick={onCancelPending} sx={{ color: "var(--on-surface-variant)" }}>
                Clear
              </Button>
            )}
            <Button
              disabled={!pending}
              onClick={onConfirmPending}
              startIcon={<CheckCircleRoundedIcon />}
              sx={{
                bgcolor: pending ? "var(--primary)" : "var(--sc-highest)",
                color: pending ? "var(--on-primary)" : "var(--on-surface-variant)",
                fontWeight: 900,
                px: 2.4,
                minHeight: 44,
              }}
            >
              Next Ball
            </Button>
          </Box>
        </Box>
      )}
    </GullyCard>
  );
}

/* ---------- Single Player Live Scoring Mode (Gully Crix Beta!) ---------- */
function SinglePlayerScoringScreen({
  match,
  isOneTap,
  onTogglePadMode,
  onUpdate,
  onBack,
  onOpenScorecard,
  onToast,
}: {
  match: Match;
  isOneTap: boolean;
  onTogglePadMode: () => void;
  onUpdate: (fn: (m: Match) => Match) => void;
  onBack: () => void;
  onOpenScorecard: () => void;
  onToast: (msg: string) => void;
}) {
  const sp = match.singlePlayer!;
  const activeEntry = sp.entries[sp.activeIdx];
  const totalBallsAllowed = sp.oversPerPlayer * 6;
  const standing = singlePlayerStandings(match);
  const [pending, setPending] = useState<BallInput | null>(null);
  const [burst, setBurst] = useState<{ title: string; subtitle?: string; color: string } | null>(null);
  const [pickBowlerOpen, setPickBowlerOpen] = useState(false);

  if (match.status === "done" || !activeEntry) {
    return (
      <Box className="anim-pop" sx={{ pb: 10, px: 2 }}>
        <GullyHeader title="Single Player Complete" onBack={onBack} />
        <GullyCard hero sx={{ my: 2, textAlign: "center", py: 3 }}>
          <Typography sx={{ fontSize: "2.8rem" }}>🏆</Typography>
          <Typography sx={{ fontWeight: 900, fontSize: "1.45rem", color: "var(--green-bright)", mt: 1 }}>{match.resultText}</Typography>
          <GreenPillButton fullWidth sx={{ mt: 2.5 }} onClick={onOpenScorecard}>
            View Round Honours &amp; Standings
          </GreenPillButton>
        </GullyCard>
      </Box>
    );
  }

  const curRuns = activeEntry.balls.reduce((a, b) => a + b.runs, 0);
  const curBalls = activeEntry.balls.filter((b) => b.legal).length;
  const outNow = activeEntry.balls.some((b) => b.wicket && isWicketDismissal(b.wicket.type));

  const deliverSP = (inp: BallInput) => {
    if (inp.wicket) {
      setBurst({ title: "OUT!", subtitle: `${activeEntry.playerName} finished`, color: "#EF4444" });
      window.setTimeout(() => setBurst(null), 1100);
    } else if (inp.runs === 6) {
      setBurst({ title: "SIX!", subtitle: `by ${activeEntry.playerName}`, color: "#C084FC" });
      window.setTimeout(() => setBurst(null), 1100);
    } else if (inp.runs === 4) {
      setBurst({ title: "FOUR!", subtitle: `by ${activeEntry.playerName}`, color: "#097A0A" });
      window.setTimeout(() => setBurst(null), 1100);
    }

    onUpdate((m) => {
      const s = m.singlePlayer!;
      const entries = [...s.entries];
      const cur = { ...entries[s.activeIdx] };
      const isLegal = inp.extra !== "wd" && inp.extra !== "nb";
      const ball = {
        id: uid(),
        batterId: cur.playerId,
        nonStrikerId: cur.playerId,
        bowlerId: cur.bowlerId,
        runs: inp.extra ? 0 : inp.runs,
        extra: inp.extra,
        extraRuns: inp.extra === "wd" || inp.extra === "nb" ? 1 + inp.runs : inp.runs,
        legal: isLegal,
        wicket: inp.wicket,
        before: { striker: cur.playerId, nonStriker: cur.playerId, bowler: cur.bowlerId },
      };
      cur.balls = [...cur.balls, ball];
      const legalCount = cur.balls.filter((b) => b.legal).length;
      const isOut = cur.balls.some((b) => b.wicket && isWicketDismissal(b.wicket.type));
      const turnDone = isOut || legalCount >= totalBallsAllowed;
      cur.done = turnDone;
      entries[s.activeIdx] = cur;

      let nextIdx = s.activeIdx;
      let status = m.status;
      let resultText = m.resultText;
      if (turnDone) {
        const nextIncomplete = entries.findIndex((e, i) => i > s.activeIdx && !e.done);
        if (nextIncomplete >= 0) {
          nextIdx = nextIncomplete;
        } else if (entries.every((e) => e.done)) {
          status = "done";
          const ranked = singlePlayerStandings({ ...m, singlePlayer: { ...s, entries } });
          if (ranked[0]) {
            resultText = `${ranked[0].playerName} won Single Player Round with ${ranked[0].runs} (${ranked[0].balls})`;
          }
        }
      }
      return { ...m, singlePlayer: { ...s, entries, activeIdx: nextIdx }, status, resultText, updatedAt: Date.now() };
    });
  };

  return (
    <Box className="anim-slide-in" sx={{ pb: 10, px: 2 }}>
      <GullyHeader
        title="Single Player (Beta)"
        subtitle={`Batter ${sp.activeIdx + 1} of ${sp.entries.length} · ${sp.oversPerPlayer} over, 1 wkt`}
        onBack={onBack}
      />

      <GullyCard hero sx={{ my: 1.8 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
          <Box sx={{ px: 1.2, py: 0.3, borderRadius: "999px", bgcolor: "rgba(168,85,247,0.2)", color: "#D8B4FE", fontWeight: 800, fontSize: "0.76rem" }}>
            NOW BATTING
          </Box>
          <Button size="small" onClick={() => setPickBowlerOpen(true)} sx={{ color: "var(--on-surface-variant)", fontWeight: 700 }}>
            Bowler: {activeEntry.bowlerName}
          </Button>
        </Box>

        <Typography sx={{ fontWeight: 900, fontSize: "1.85rem", color: "var(--ivory)" }}>{activeEntry.playerName}</Typography>
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mt: 1 }}>
          <Typography sx={{ fontWeight: 900, fontSize: "3.2rem", lineHeight: 1, color: "var(--green-bright)" }}>
            {curRuns}
            {outNow ? "" : "*"}
          </Typography>
          <Typography sx={{ fontWeight: 700, fontSize: "1.25rem", color: "var(--on-surface-variant)" }}>
            ({curBalls}/{totalBallsAllowed} balls)
          </Typography>
        </Box>
      </GullyCard>

      <ScoringPad
        isOneTap={isOneTap}
        pending={pending}
        overthrow={0}
        freeHit={false}
        onTogglePadMode={onTogglePadMode}
        onOverthrowChange={() => {}}
        onPickRun={(r) => {
          const inp: BallInput = { runs: r, extra: null };
          if (isOneTap) deliverSP(inp);
          else setPending(inp);
        }}
        onPickExtra={(ex) => deliverSP({ runs: 0, extra: ex })}
        onPickWicket={() => deliverSP({ runs: 0, extra: null, wicket: { type: "bowled", outId: activeEntry.playerId } })}
        onConfirmPending={() => {
          if (pending) {
            deliverSP(pending);
            setPending(null);
          }
        }}
        onCancelPending={() => setPending(null)}
        onUndo={() => {
          onUpdate((m) => {
            const s = m.singlePlayer!;
            const entries = [...s.entries];
            const cur = { ...entries[s.activeIdx] };
            cur.balls = cur.balls.slice(0, -1);
            cur.done = false;
            entries[s.activeIdx] = cur;
            return { ...m, singlePlayer: { ...s, entries } };
          });
          onToast("Ball undone");
        }}
        canUndo={activeEntry.balls.length > 0}
        onSwapStrike={() => {}}
        onOpenTools={() => onOpenScorecard()}
      />

      {/* Live Standings */}
      <GullyCard sx={{ mt: 2 }}>
        <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--ivory)", mb: 1.2 }}>Live Standings</Typography>
        {standing.map((s) => (
          <Box key={s.playerId} sx={{ display: "flex", justifyContent: "space-between", py: 0.8, borderTop: "1px solid var(--gully-border)" }}>
            <Typography sx={{ fontWeight: 700, color: "var(--ivory)" }}>
              {s.rank}. {s.playerName}
            </Typography>
            <Typography sx={{ fontWeight: 800, color: "var(--green-bright)" }}>
              {s.runs} ({s.balls}) {s.outs ? "" : "*"}
            </Typography>
          </Box>
        ))}
      </GullyCard>

      <Dialog open={pickBowlerOpen} onClose={() => setPickBowlerOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ color: "var(--ivory)", fontWeight: 800 }}>Choose Bowler</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          {sp.bowlers.map((b) => (
            <Button
              key={b.id}
              onClick={() => {
                onUpdate((m) => {
                  const s = m.singlePlayer!;
                  const entries = [...s.entries];
                  entries[s.activeIdx] = { ...entries[s.activeIdx], bowlerId: b.id, bowlerName: b.name };
                  return { ...m, singlePlayer: { ...s, entries } };
                });
                setPickBowlerOpen(false);
              }}
              sx={{ justifyContent: "flex-start", bgcolor: "var(--sc)", color: "var(--ivory)" }}
            >
              {b.name}
            </Button>
          ))}
        </DialogContent>
      </Dialog>
      <CelebrationBurst event={burst} />
    </Box>
  );
}

function BowlOutDialog({
  open,
  teams,
  scores,
  onChange,
  onClose,
  onSave,
}: {
  open: boolean;
  teams: [TeamSnap, TeamSnap];
  scores: [number, number];
  onChange: (s: [number, number]) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle sx={{ color: "var(--ivory)", fontWeight: 800 }}>Bowl Out Score</DialogTitle>
      <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "12px !important" }}>
        {[0, 1].map((i) => (
          <TextField
            key={i}
            type="number"
            label={`${teams[i].name} Hits`}
            value={scores[i]}
            onChange={(e) => {
              const copy: [number, number] = [...scores];
              copy[i] = Math.max(0, Number(e.target.value) || 0);
              onChange(copy);
            }}
          />
        ))}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} sx={{ color: "var(--on-surface-variant)" }}>
          Cancel
        </Button>
        <GreenPillButton onClick={onSave}>Save Bowl Out</GreenPillButton>
      </DialogActions>
    </Dialog>
  );
}
