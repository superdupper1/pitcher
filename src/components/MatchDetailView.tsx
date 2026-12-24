"use client";
import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import ImageRoundedIcon from "@mui/icons-material/ImageRounded";
import PictureAsPdfRoundedIcon from "@mui/icons-material/PictureAsPdfRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import { useStore } from "@/lib/store";
import {
  battingCards,
  bowlingCards,
  computeMatchAwards,
  currentOverBalls,
  fallOfWickets,
  fmtDate,
  fmtNum,
  formatRelativeAgo,
  inningsScore,
  isMatchTied,
  livePartnership,
  nameOf,
  oversStr,
  partnerships,
  singlePlayerStandings,
  teamScoreIn,
} from "@/lib/cricket";
import { computeRoundHonours } from "@/lib/analytics";
import { downloadScorecardImage, openWhatsAppShare, printScorecardPdf, shareTextScorecard } from "@/lib/share";
import { BallCircle, ballDisplay, GreenPillButton, GullyCard, GullyHeader, TeamBadge } from "./ui";

export default function MatchDetailView({
  matchId,
  onBack,
  onResumeScoring,
  onRematch,
  onOpenPlayer,
  onToast,
}: {
  matchId: string;
  onBack: () => void;
  onResumeScoring: (id: string) => void;
  onRematch: (m: import("@/lib/cricket").Match) => void;
  onOpenPlayer: (id: string) => void;
  onToast: (msg: string) => void;
}) {
  const { state, updateMatch } = useStore();
  const match = state.matches.find((m) => m.id === matchId);
  const [innTab, setInnTab] = useState(0);
  const [pomDialog, setPomDialog] = useState(false);

  const inningsData = useMemo(() => {
    if (!match) return null;
    const awards = computeMatchAwards(match);
    const honours = computeRoundHonours(match);
    const spStandings = match.mode === "single" ? singlePlayerStandings(match) : [];
    return { awards, honours, spStandings };
  }, [match]);

  if (!match || !inningsData) {
    return (
      <Box sx={{ p: 2 }}>
        <GullyHeader title="Match" onBack={onBack} />
        <Typography sx={{ color: "var(--on-surface-variant)", mt: 3 }}>Match not found.</Typography>
      </Box>
    );
  }

  /* ==================== LIVE MATCH VIEW (Exact Match to Screenshot 152840!) ==================== */
  if (match.status === "live" && match.mode !== "single") {
    const sc0 = teamScoreIn(match, 0);
    const sc1 = teamScoreIn(match, 1);
    const curInn = match.innings[match.innings.length - 1];
    const curSc = inningsScore(curInn);
    const chaseTarget = match.innings.length >= 2 ? inningsScore(match.innings[0]).runs + 1 : null;
    const needRuns = chaseTarget !== null ? Math.max(0, chaseTarget - curSc.runs) : null;
    const remBalls = match.overs > 0 ? Math.max(0, match.overs * 6 - curSc.balls) : null;
    const rrr = needRuns !== null && remBalls ? (needRuns / remBalls) * 6 : null;
    const part = curInn ? livePartnership(curInn) : null;
    const thisOver = curInn ? currentOverBalls(curInn) : [];
    const batLines = battingCards(match, match.innings.length - 1).lines.filter((l) => l.id === curInn?.striker || l.id === curInn?.nonStriker);
    const bowlLines = bowlingCards(match, match.innings.length - 1);

    return (
      <Box className="anim-slide-in" sx={{ pb: 10, px: 2 }}>
        <GullyHeader title="Live Match" onBack={onBack} />

        <GullyCard hero sx={{ my: 1.8 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.6 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
              <Box className="live-dot" sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: "#DC2626" }} />
              <Typography sx={{ fontWeight: 900, color: "#EF5350", letterSpacing: "0.04em" }}>LIVE</Typography>
            </Box>
            <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
              Updated {formatRelativeAgo(match.updatedAt)}
            </Typography>
          </Box>

          {([0, 1] as const).map((ti) => {
            const ts = ti === 0 ? sc0 : sc1;
            const t = match.teams[ti];
            const active = curInn?.battingIdx === ti;
            return (
              <Box key={t.id} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.3 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.3 }}>
                  <TeamBadge code={t.short} color={t.color} size={44} />
                  <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: active ? "var(--ivory)" : "#A5B6AA" }}>{t.name}</Typography>
                </Box>
                <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.5 }}>
                  <Typography sx={{ fontWeight: 900, fontSize: "2.1rem", color: active ? "var(--ivory)" : "#A5B6AA" }}>
                    {ts.runs}/{ts.wkts}
                  </Typography>
                  <Typography sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>({oversStr(ts.balls)})</Typography>
                </Box>
              </Box>
            );
          })}

          {needRuns !== null && remBalls !== null && (
            <Typography sx={{ fontWeight: 800, color: "var(--green-bright)", fontSize: "1.02rem", mt: 0.8 }}>
              Need {needRuns} from {remBalls} balls{rrr !== null ? ` · RRR ${fmtNum(rrr, 2)}` : ""}
            </Typography>
          )}
        </GullyCard>

        {/* At the crease (Exact match to Screenshot 152840!) */}
        <GullyCard sx={{ mb: 1.6 }}>
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mb: 1.5 }}>
            <Typography sx={{ fontWeight: 800, fontSize: "1.12rem", color: "var(--ivory)" }}>At the crease</Typography>
            {part && (
              <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                Partnership {part.runs} ({part.balls})
              </Typography>
            )}
          </Box>
          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2.4, mb: 1, pr: 0.5 }}>
            {["R", "B", "4s", "6s", "SR"].map((h) => (
              <Typography key={h} variant="caption" sx={{ width: 28, textAlign: "right", color: "var(--on-surface-variant)", fontWeight: 700 }}>
                {h}
              </Typography>
            ))}
          </Box>
          {batLines.map((b) => (
            <Box key={b.id} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", py: 1.1, borderTop: "1px solid var(--gully-border)" }}>
              <Box>
                <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>{b.name}</Typography>
                {curInn?.striker === b.id && (
                  <Typography variant="caption" sx={{ color: "var(--green-bright)", fontWeight: 800 }}>
                    on strike
                  </Typography>
                )}
              </Box>
              <Box sx={{ display: "flex", gap: 2.4 }}>
                <Typography sx={{ width: 28, textAlign: "right", fontWeight: 800, color: "var(--ivory)" }}>{b.runs}</Typography>
                <Typography sx={{ width: 28, textAlign: "right", color: "var(--ivory)" }}>{b.balls}</Typography>
                <Typography sx={{ width: 28, textAlign: "right", color: "var(--ivory)" }}>{b.fours}</Typography>
                <Typography sx={{ width: 28, textAlign: "right", color: "var(--ivory)" }}>{b.sixes}</Typography>
                <Typography sx={{ width: 28, textAlign: "right", color: "var(--ivory)" }}>{Math.round(b.sr)}</Typography>
              </Box>
            </Box>
          ))}
        </GullyCard>

        {/* This over */}
        <GullyCard sx={{ mb: 1.6 }}>
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mb: 1.3 }}>
            <Typography sx={{ fontWeight: 800, fontSize: "1.12rem", color: "var(--ivory)" }}>This over</Typography>
            {curInn?.bowler && <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>{nameOf(match, curInn.bowler)}</Typography>}
          </Box>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            {thisOver.map((b) => {
              const d = ballDisplay(b);
              return <BallCircle key={b.id} label={d.label} variant={d.variant} size={40} />;
            })}
          </Box>
        </GullyCard>

        {/* Spells */}
        {bowlLines.length > 0 && (
          <GullyCard sx={{ mb: 2 }}>
            <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mb: 1.2 }}>
              <Typography sx={{ fontWeight: 800, fontSize: "1.12rem", color: "var(--ivory)" }}>Spells</Typography>
              <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                up to {match.rules?.maxOversPerBowler ?? 2} overs each
              </Typography>
            </Box>
            {bowlLines.map((bw) => (
              <Box key={bw.id} sx={{ display: "flex", justifyContent: "space-between", py: 0.8, borderTop: "1px solid var(--gully-border)" }}>
                <Typography sx={{ fontWeight: 700, color: "var(--ivory)" }}>{bw.name}</Typography>
                <Typography sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>
                  {oversStr(bw.balls)}-{bw.maidens}-{bw.runs}-{bw.wkts}
                </Typography>
              </Box>
            ))}
          </GullyCard>
        )}

        <GreenPillButton fullWidth onClick={() => onResumeScoring(match.id)} startIcon={<PlayArrowRoundedIcon />} sx={{ minHeight: 52 }}>
          Resume Scoring
        </GreenPillButton>
      </Box>
    );
  }

  /* ==================== COMPLETED MATCH / SINGLE PLAYER SCORECARD ==================== */
  const curInnObj = match.innings[innTab];
  const curSc = curInnObj ? inningsScore(curInnObj) : null;
  const bats = curInnObj ? battingCards(match, innTab).lines : [];
  const bowls = curInnObj ? bowlingCards(match, innTab) : [];
  const fow = curInnObj ? fallOfWickets(match, innTab) : [];
  const parts = curInnObj ? partnerships(match, innTab) : [];
  const oversList = curInnObj ? overBreakdownSafe(match, innTab) : [];

  return (
    <Box className="anim-slide-in" sx={{ pb: 10, px: 2 }}>
      <GullyHeader
        title={match.mode === "single" ? "Single Player Scorecard" : "Match Scorecard"}
        subtitle={`${fmtDate(match.date)} · ${match.ground ?? "Gully"} · ${match.ballType ?? "Tennis"}`}
        onBack={onBack}
        right={
          <Button
            size="small"
            onClick={async () => {
              const r = await shareTextScorecard(match);
              onToast(r === "copied" ? "Scorecard copied!" : "Shared!");
            }}
            startIcon={<ShareRoundedIcon />}
            sx={{ bgcolor: "var(--sc-high)", color: "var(--green-bright)", fontWeight: 800, borderRadius: "999px", px: 1.5 }}
          >
            Share
          </Button>
        }
      />

      {/* HERO RESULT BANNER */}
      <GullyCard hero sx={{ my: 1.8, textAlign: "center", py: 2.6 }}>
        <Typography sx={{ fontSize: "2.2rem" }}>🏆</Typography>
        <Typography sx={{ fontWeight: 900, fontSize: "1.45rem", color: "var(--green-bright)", mt: 0.6 }}>{match.resultText || "Completed"}</Typography>
        {match.mode !== "single" ? (
          <Typography variant="body1" sx={{ color: "var(--ivory)", fontWeight: 700, mt: 1 }}>
            {match.teams[0].name} {teamScoreIn(match, 0).runs}/{teamScoreIn(match, 0).wkts} ({oversStr(teamScoreIn(match, 0).balls)}) &nbsp;vs&nbsp;{" "}
            {match.teams[1].name} {teamScoreIn(match, 1).runs}/{teamScoreIn(match, 1).wkts} ({oversStr(teamScoreIn(match, 1).balls)})
          </Typography>
        ) : (
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 0.8 }}>
            Single Player Beta · {match.singlePlayer?.oversPerPlayer} over per batter
          </Typography>
        )}
        {match.toss && (
          <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", display: "block", mt: 0.8 }}>
            🪙 {match.teams[match.toss.winnerIdx].name} won the toss and chose to {match.toss.decision}
          </Typography>
        )}

        <Box sx={{ display: "flex", gap: 1, justifyContent: "center", flexWrap: "wrap", mt: 2 }} onClick={(e) => e.stopPropagation()}>
          <Button
            size="small"
            startIcon={<ImageRoundedIcon />}
            onClick={() => downloadScorecardImage(match)}
            sx={{ bgcolor: "var(--sc-high)", color: "var(--ivory)", fontWeight: 700 }}
          >
            PNG Card
          </Button>
          <Button
            size="small"
            onClick={() => openWhatsAppShare(match)}
            sx={{ bgcolor: "#15803D", color: "#FFF", fontWeight: 700 }}
          >
            WhatsApp
          </Button>
          <Button
            size="small"
            startIcon={<PictureAsPdfRoundedIcon />}
            onClick={() => printScorecardPdf(match)}
            sx={{ bgcolor: "var(--sc-high)", color: "var(--ivory)", fontWeight: 700 }}
          >
            PDF
          </Button>
          <Button
            size="small"
            startIcon={<ReplayRoundedIcon />}
            onClick={() => onRematch(match)}
            sx={{ bgcolor: "var(--primary)", color: "var(--on-primary)", fontWeight: 800 }}
          >
            Rematch
          </Button>
        </Box>
      </GullyCard>

      {/* SINGLE PLAYER STANDINGS */}
      {match.mode === "single" && inningsData.spStandings.length > 0 && (
        <GullyCard sx={{ mb: 2 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)", mb: 1.4 }}>Standings</Typography>
          {inningsData.spStandings.map((s, idx) => (
            <Box
              key={s.playerId}
              onClick={() => onOpenPlayer(s.playerId)}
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
                <Typography sx={{ fontWeight: 900, width: 22, color: idx === 0 ? "#F5C542" : "var(--on-surface-variant)" }}>{s.rank}</Typography>
                <Box>
                  <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>{s.playerName}</Typography>
                  <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                    {s.fours}×4 · {s.sixes}×6 · SR {Math.round(s.sr)}
                  </Typography>
                </Box>
              </Box>
              <Typography sx={{ fontWeight: 900, fontSize: "1.25rem", color: "var(--green-bright)" }}>
                {s.runs} ({s.balls})
              </Typography>
            </Box>
          ))}
        </GullyCard>
      )}

      {/* ROUND HONOURS 2x2 GRID (Exact Pixel Match to Screenshot 153310!) */}
      {inningsData.honours.length > 0 && (
        <GullyCard sx={{ mb: 2 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "1.2rem", color: "var(--ivory)", mb: 1.6 }}>Round honours</Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 1.3 }}>
            {inningsData.honours.map((h) => (
              <Box
                key={h.id}
                className="anim-pop"
                sx={{
                  p: 1.6,
                  borderRadius: "18px",
                  bgcolor: "var(--sc-high)",
                  border: "1px solid var(--gully-border)",
                }}
              >
                <Typography sx={{ fontWeight: 800, fontSize: "0.84rem", color: h.color, mb: 1 }}>
                  {h.icon} {h.label}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.7 }}>
                  <Typography sx={{ fontWeight: 900, fontSize: "1.85rem", lineHeight: 1, color: "var(--ivory)" }}>{h.value}</Typography>
                  {h.unit && <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>{h.unit}</Typography>}
                </Box>
                <Typography sx={{ fontWeight: 800, fontSize: "0.98rem", color: "var(--ivory)", mt: 1 }}>{h.playerName}</Typography>
                <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>{h.detail}</Typography>
              </Box>
            ))}
          </Box>
        </GullyCard>
      )}

      {/* 5 MATCH AWARDS (for Full/Quick matches) */}
      {match.mode !== "single" && inningsData.awards.playerOfTheMatch && (
        <GullyCard sx={{ mb: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.4 }}>
            <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)" }}>Match Awards</Typography>
            <Button size="small" onClick={() => setPomDialog(true)} sx={{ color: "var(--green-bright)", fontWeight: 700 }}>
              Change PotM
            </Button>
          </Box>
          <Box
            onClick={() => onOpenPlayer(inningsData.awards.playerOfTheMatch!.id)}
            sx={{
              p: 1.8,
              borderRadius: "18px",
              bgcolor: "rgba(245,197,66,0.12)",
              border: "1.5px solid rgba(245,197,66,0.4)",
              cursor: "pointer",
              mb: 1.4,
            }}
          >
            <Typography variant="caption" sx={{ color: "#F5C542", fontWeight: 900, letterSpacing: "0.05em" }}>
              🏆 PLAYER OF THE MATCH
            </Typography>
            <Typography sx={{ fontWeight: 900, fontSize: "1.3rem", color: "var(--ivory)", mt: 0.3 }}>
              {inningsData.awards.playerOfTheMatch.name}
            </Typography>
            <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
              {inningsData.awards.playerOfTheMatch.reason} · {inningsData.awards.playerOfTheMatch.teamName}
            </Typography>
          </Box>
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.1 }}>
            {[
              { label: "💥 Super Hitter", item: inningsData.awards.superHitter },
              { label: "🎯 Wicket Taker", item: inningsData.awards.wicketTaker },
              { label: "🛑 Container", item: inningsData.awards.container },
              { label: "🧤 Best Fielder", item: inningsData.awards.bestFielder },
            ]
              .filter((x) => x.item)
              .map((x) => (
                <Box key={x.label} sx={{ p: 1.3, borderRadius: "14px", bgcolor: "var(--sc-high)" }}>
                  <Typography variant="caption" sx={{ color: "var(--green-bright)", fontWeight: 800 }}>
                    {x.label}
                  </Typography>
                  <Typography sx={{ fontWeight: 800, color: "var(--ivory)", mt: 0.3 }}>{x.item!.name}</Typography>
                  <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>{x.item!.reason}</Typography>
                </Box>
              ))}
          </Box>
        </GullyCard>
      )}

      {/* FULL BATTING / BOWLING / PARTNERSHIPS / OVER-BY-OVER SCORECARD */}
      {match.mode !== "single" && match.innings.length > 0 && (
        <>
          {/* Innings selector pills */}
          <Box sx={{ display: "flex", gap: 1, mb: 1.6 }}>
            {match.innings.map((inn, idx) => {
              const sc = inningsScore(inn);
              return (
                <Button
                  key={idx}
                  size="small"
                  onClick={() => setInnTab(idx)}
                  sx={{
                    flex: 1,
                    bgcolor: innTab === idx ? "var(--ivory)" : "var(--sc)",
                    color: innTab === idx ? "var(--on-ivory)" : "var(--on-surface-variant)",
                    fontWeight: 800,
                    border: "1px solid var(--gully-border)",
                  }}
                >
                  {match.teams[inn.battingIdx].short} {sc.runs}/{sc.wkts} ({oversStr(sc.balls)})
                </Button>
              );
            })}
          </Box>

          {curInnObj && curSc && (
            <>
              {/* Batting Card */}
              <GullyCard sx={{ mb: 1.6 }}>
                <Typography sx={{ fontWeight: 800, fontSize: "1.12rem", color: "var(--ivory)", mb: 1.4 }}>
                  {match.teams[curInnObj.battingIdx].name} Batting — {curSc.runs}/{curSc.wkts} ({oversStr(curSc.balls)} ov)
                </Typography>
                <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2, mb: 1 }}>
                  {["R", "B", "4s", "6s", "SR"].map((h) => (
                    <Typography key={h} variant="caption" sx={{ width: 28, textAlign: "right", color: "var(--on-surface-variant)", fontWeight: 700 }}>
                      {h}
                    </Typography>
                  ))}
                </Box>
                {bats.map((b) => (
                  <Box
                    key={b.id}
                    onClick={() => onOpenPlayer(b.id)}
                    sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", py: 1, borderTop: "1px solid var(--gully-border)", cursor: "pointer" }}
                  >
                    <Box sx={{ minWidth: 0, pr: 1 }}>
                      <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>{b.name}</Typography>
                      <Typography variant="caption" sx={{ color: b.out ? "var(--on-surface-variant)" : "var(--green-bright)" }}>
                        {!b.out ? (b.retiredHurt ? "retired hurt (not out)" : "not out") : b.out.type}
                      </Typography>
                    </Box>
                    <Box sx={{ display: "flex", gap: 2, flexShrink: 0 }}>
                      <Typography sx={{ width: 28, textAlign: "right", fontWeight: 800, color: "var(--ivory)" }}>{b.runs}</Typography>
                      <Typography sx={{ width: 28, textAlign: "right", color: "var(--on-surface-variant)" }}>{b.balls}</Typography>
                      <Typography sx={{ width: 28, textAlign: "right", color: "var(--on-surface-variant)" }}>{b.fours}</Typography>
                      <Typography sx={{ width: 28, textAlign: "right", color: "var(--on-surface-variant)" }}>{b.sixes}</Typography>
                      <Typography sx={{ width: 28, textAlign: "right", color: "var(--on-surface-variant)" }}>{Math.round(b.sr)}</Typography>
                    </Box>
                  </Box>
                ))}
                <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 1.5, pt: 1.2, borderTop: "1px solid var(--gully-border)" }}>
                  Extras: <b>{curSc.extras}</b> (wd {curSc.extrasDetail.wd}, nb {curSc.extrasDetail.nb}, b {curSc.extrasDetail.b}, lb {curSc.extrasDetail.lb})
                </Typography>
              </GullyCard>

              {/* Bowling Card */}
              {bowls.length > 0 && (
                <GullyCard sx={{ mb: 1.6 }}>
                  <Typography sx={{ fontWeight: 800, fontSize: "1.12rem", color: "var(--ivory)", mb: 1.4 }}>Bowling</Typography>
                  <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2, mb: 1 }}>
                    {["O", "M", "R", "W", "ECO"].map((h) => (
                      <Typography key={h} variant="caption" sx={{ width: 30, textAlign: "right", color: "var(--on-surface-variant)", fontWeight: 700 }}>
                        {h}
                      </Typography>
                    ))}
                  </Box>
                  {bowls.map((bw) => (
                    <Box
                      key={bw.id}
                      onClick={() => onOpenPlayer(bw.id)}
                      sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", py: 1, borderTop: "1px solid var(--gully-border)", cursor: "pointer" }}
                    >
                      <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>{bw.name}</Typography>
                      <Box sx={{ display: "flex", gap: 2 }}>
                        <Typography sx={{ width: 30, textAlign: "right", color: "var(--on-surface-variant)" }}>{oversStr(bw.balls)}</Typography>
                        <Typography sx={{ width: 30, textAlign: "right", color: "var(--on-surface-variant)" }}>{bw.maidens}</Typography>
                        <Typography sx={{ width: 30, textAlign: "right", color: "var(--on-surface-variant)" }}>{bw.runs}</Typography>
                        <Typography sx={{ width: 30, textAlign: "right", fontWeight: 800, color: "#F5C542" }}>{bw.wkts}</Typography>
                        <Typography sx={{ width: 30, textAlign: "right", color: "var(--on-surface-variant)" }}>{fmtNum(bw.econ, 1)}</Typography>
                      </Box>
                    </Box>
                  ))}
                </GullyCard>
              )}

              {/* Partnerships & Fall of Wickets */}
              {parts.length > 0 && (
                <GullyCard sx={{ mb: 1.6 }}>
                  <Typography sx={{ fontWeight: 800, fontSize: "1.1rem", color: "var(--ivory)", mb: 1.2 }}>Partnerships &amp; Fall of Wickets</Typography>
                  {fow.length > 0 && (
                    <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mb: 1.5 }}>
                      <b>FOW:</b> {fow.map((f) => `${f.score}/${f.wkt} (${f.name}, ${f.over})`).join(" · ")}
                    </Typography>
                  )}
                  {parts.map((p) => (
                    <Box key={p.wkt} sx={{ display: "flex", justifyContent: "space-between", py: 0.8, borderTop: "1px solid var(--gully-border)" }}>
                      <Typography variant="body2" sx={{ color: "var(--ivory)", fontWeight: 600 }}>
                        {p.batter1} &amp; {p.batter2} {p.unbroken ? "*" : ""}
                      </Typography>
                      <Typography variant="body2" sx={{ color: "var(--green-bright)", fontWeight: 800 }}>
                        {p.runs} ({p.balls})
                      </Typography>
                    </Box>
                  ))}
                </GullyCard>
              )}

              {/* Over-by-Over Breakdown */}
              {oversList.length > 0 && (
                <GullyCard>
                  <Typography sx={{ fontWeight: 800, fontSize: "1.1rem", color: "var(--ivory)", mb: 1.4 }}>Over by Over</Typography>
                  {oversList.map((ov) => (
                    <Box key={ov.over} sx={{ py: 1.1, borderTop: "1px solid var(--gully-border)" }}>
                      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.8 }}>
                        <Typography variant="body2" sx={{ fontWeight: 800, color: "var(--ivory)" }}>
                          Over {ov.over} · {ov.bowlerName}
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 800, color: "var(--green-bright)" }}>
                          {ov.runs} runs{ov.wkts ? `, ${ov.wkts}W` : ""}
                        </Typography>
                      </Box>
                      <Box sx={{ display: "flex", gap: 0.7, flexWrap: "wrap" }}>
                        {ov.balls.map((b) => {
                          const d = ballDisplay(b);
                          return <BallCircle key={b.id} label={d.label} variant={d.variant} size={30} />;
                        })}
                      </Box>
                    </Box>
                  ))}
                </GullyCard>
              )}
            </>
          )}

          {isMatchTied(match) && (
            <GullyCard sx={{ mt: 2, textAlign: "center" }}>
              <Typography sx={{ fontWeight: 800, color: "var(--ivory)", mb: 1.2 }}>Match tied!</Typography>
              <GreenPillButton fullWidth onClick={() => onResumeScoring(matchId)}>
                Start Super Over / Bowl Out
              </GreenPillButton>
            </GullyCard>
          )}
        </>
      )}

      {/* Choose PotM Dialog */}
      <Dialog open={pomDialog} onClose={() => setPomDialog(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ color: "var(--ivory)", fontWeight: 800 }}>Choose Player of the Match</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          {[...match.teams[0].players, ...match.teams[1].players].map((p) => (
            <Button
              key={p.id}
              onClick={() => {
                updateMatch(match.id, (m) => ({ ...m, pomId: p.id }));
                setPomDialog(false);
                onToast(`${p.name} set as Player of the Match`);
              }}
              sx={{ justifyContent: "flex-start", bgcolor: "var(--sc)", color: "var(--ivory)", fontWeight: 700 }}
            >
              🏆 {p.name}
            </Button>
          ))}
        </DialogContent>
      </Dialog>
    </Box>
  );
}

function overBreakdownSafe(m: import("@/lib/cricket").Match, idx: number) {
  // Lazy import via cricket.ts already exported overBreakdown
  const inn = m.innings[idx];
  if (!inn) return [];
  const res: { over: number; runs: number; wkts: number; bowlerName: string; balls: import("@/lib/cricket").Ball[] }[] = [];
  let legal = 0;
  for (const b of inn.balls) {
    const oIdx = Math.floor(legal / 6);
    if (!res[oIdx]) res[oIdx] = { over: oIdx + 1, runs: 0, wkts: 0, bowlerName: nameOf(m, b.bowlerId), balls: [] };
    res[oIdx].runs += b.runs + b.extraRuns + (b.overthrow ?? 0);
    if (b.wicket && b.wicket.type !== "retired hurt") res[oIdx].wkts++;
    res[oIdx].balls.push(b);
    if (b.legal) legal++;
  }
  return res;
}
