"use client";
import { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import { useStore } from "@/lib/store";
import { computeHeadToHead } from "@/lib/analytics";
import { fmtNum } from "@/lib/cricket";
import { BallCircle, GreenPillButton, GullyCard, GullyHeader, PlayerAvatar } from "./ui";

export default function HeadToHeadView({
  initialAId,
  initialBId,
  onBack,
  onOpenPlayer,
  onToast,
}: {
  initialAId?: string;
  initialBId?: string;
  onBack: () => void;
  onOpenPlayer: (id: string) => void;
  onToast: (msg: string) => void;
}) {
  const { state } = useStore();

  const playerList = useMemo(() => {
    const map = new Map<string, { id: string; name: string; color: string }>();
    for (const t of state.teams) {
      for (const p of t.players) map.set(p.id, { id: p.id, name: p.name, color: t.color });
    }
    for (const p of state.squadPlayers) {
      if (!map.has(p.id)) map.set(p.id, { id: p.id, name: p.name, color: "#097A0A" });
    }
    return [...map.values()];
  }, [state.teams, state.squadPlayers]);

  // Default to Rahul vs Vikram if present (exact match to screenshot 153356!)
  const defaultA = playerList.find((p) => p.name.toLowerCase().includes("rahul"))?.id ?? playerList[0]?.id ?? "";
  const defaultB = playerList.find((p) => p.name.toLowerCase().includes("vikram"))?.id ?? playerList[1]?.id ?? "";

  const [aId, setAId] = useState(initialAId || defaultA);
  const [bId, setBId] = useState(initialBId || defaultB);
  const [showAllA, setShowAllA] = useState(false);
  const [showAllB, setShowAllB] = useState(false);

  useEffect(() => {
    if (initialAId) setAId(initialAId);
    if (initialBId) setBId(initialBId);
  }, [initialAId, initialBId]);

  const h2h = useMemo(() => {
    if (!aId || !bId || aId === bId) return null;
    return computeHeadToHead(aId, bId, state.matches);
  }, [aId, bId, state.matches]);

  const renderBallStrip = (tokens: string[], showAll: boolean) => {
    const shown = showAll ? tokens : tokens.slice(-10);
    if (!shown.length) {
      return (
        <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", my: 1 }}>
          No direct balls bowled between them yet.
        </Typography>
      );
    }
    return (
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.9, my: 1.5 }}>
        {shown.map((tok, i) => {
          let variant: "dot" | "run" | "four" | "six" | "wicket" | "extra" = "run";
          if (tok === "0") variant = "dot";
          else if (tok === "4") variant = "four";
          else if (tok === "6") variant = "six";
          else if (tok === "W") variant = "wicket";
          else if (tok === "Wd" || tok === "Nb") variant = "extra";
          return <BallCircle key={i} label={tok} variant={variant} size={38} />;
        })}
      </Box>
    );
  };

  return (
    <Box className="anim-slide-in" sx={{ pb: 10, pt: 0, px: 2 }}>
      <GullyHeader
        title="Head to head"
        onBack={onBack}
        right={
          <Box
            component="button"
            onClick={() => {
              const t = aId;
              setAId(bId);
              setBId(t);
            }}
            sx={{
              bgcolor: "var(--sc-high)",
              color: "var(--ivory)",
              border: "1px solid var(--gully-border)",
              borderRadius: "999px",
              px: 1.4,
              py: 0.6,
              display: "inline-flex",
              alignItems: "center",
              gap: 0.5,
              cursor: "pointer",
              fontWeight: 700,
              fontSize: "0.8rem",
            }}
          >
            <SwapHorizRoundedIcon fontSize="small" />
            Swap
          </Box>
        }
      />

      {/* Player A vs Player B Hero Selector (Screenshot 153356!) */}
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 1.2, my: 2 }}>
        <Box onClick={() => aId && onOpenPlayer(aId)} sx={{ textAlign: "center", cursor: "pointer" }}>
          <Box sx={{ display: "flex", justifyContent: "center", mb: 1 }}>
            <PlayerAvatar name={h2h?.playerA.name ?? "Player A"} size={72} color={h2h?.playerA.color} />
          </Box>
          <TextField
            select
            size="small"
            value={aId}
            onChange={(e) => setAId(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            sx={{ width: "100%", "& .MuiOutlinedInput-root": { bgcolor: "var(--sc)", color: "var(--ivory)", fontWeight: 800 } }}
          >
            {playerList.map((p) => (
              <MenuItem key={p.id} value={p.id}>
                {p.name}
              </MenuItem>
            ))}
          </TextField>
        </Box>

        <Typography sx={{ fontWeight: 800, color: "var(--on-surface-variant)", px: 0.5 }}>vs</Typography>

        <Box onClick={() => bId && onOpenPlayer(bId)} sx={{ textAlign: "center", cursor: "pointer" }}>
          <Box sx={{ display: "flex", justifyContent: "center", mb: 1 }}>
            <PlayerAvatar name={h2h?.playerB.name ?? "Player B"} size={72} color={h2h?.playerB.color} />
          </Box>
          <TextField
            select
            size="small"
            value={bId}
            onChange={(e) => setBId(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            sx={{ width: "100%", "& .MuiOutlinedInput-root": { bgcolor: "var(--sc)", color: "var(--ivory)", fontWeight: 800 } }}
          >
            {playerList.map((p) => (
              <MenuItem key={p.id} value={p.id}>
                {p.name}
              </MenuItem>
            ))}
          </TextField>
        </Box>
      </Box>

      {!h2h ? (
        <GullyCard>
          <Typography sx={{ color: "var(--on-surface-variant)" }}>Select two different players to compare.</Typography>
        </GullyCard>
      ) : (
        <>
          {/* When they meet (Screenshots 153356 & 153444) */}
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mt: 1, mb: 1.4 }}>
            <Typography sx={{ fontWeight: 800, fontSize: "1.12rem", color: "var(--ivory)" }}>When they meet</Typography>
            <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
              across {h2h.meetings} full match{h2h.meetings === 1 ? "" : "es"}
            </Typography>
          </Box>

          {/* A batting against B */}
          <GullyCard hero index={0} sx={{ mb: 1.6 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, mb: 1.4 }}>
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  bgcolor: "rgba(92,224,117,0.15)",
                  color: "#B7F2C2",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 800,
                  fontSize: "0.78rem",
                }}
              >
                {h2h.playerA.initials}
              </Box>
              <Typography sx={{ color: "var(--on-surface-variant)" }}>
                <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>
                  {h2h.playerA.name}
                </Box>{" "}
                batting against {h2h.playerB.name}
              </Typography>
            </Box>

            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", mb: 1 }}>
              <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.5 }}>
                <Typography sx={{ fontWeight: 900, fontSize: "3.2rem", lineHeight: 1, color: "var(--ivory)", letterSpacing: "-0.03em" }}>
                  {h2h.aBattingVsB.runs}
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: "1.45rem", color: "var(--on-surface-variant)" }}>
                  ({h2h.aBattingVsB.balls})
                </Typography>
              </Box>
              <Box sx={{ textAlign: "right" }}>
                <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                  SR <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>{h2h.aBattingVsB.sr}</Box>
                </Typography>
                <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                  Sixes <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>{h2h.aBattingVsB.sixes}</Box>&nbsp; Fours{" "}
                  <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>{h2h.aBattingVsB.fours}</Box>
                </Typography>
                <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                  {h2h.aBattingVsB.outs === 0
                    ? "Never out"
                    : h2h.aBattingVsB.outs === 1
                      ? "Out once"
                      : `Out ${h2h.aBattingVsB.outs} times`}
                </Typography>
              </Box>
            </Box>

            {renderBallStrip(h2h.aBattingVsB.ballTokens, showAllA)}
            {h2h.aBattingVsB.ballTokens.length > 10 && (
              <Typography
                onClick={() => setShowAllA((v) => !v)}
                sx={{ color: "var(--green-bright)", fontWeight: 800, fontSize: "0.92rem", cursor: "pointer", mt: 0.5 }}
              >
                {showAllA ? "Show recent 10 balls" : `See all ${h2h.aBattingVsB.ballTokens.length} balls`}
              </Typography>
            )}
          </GullyCard>

          {/* B batting against A */}
          <GullyCard hero index={1} sx={{ mb: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, mb: 1.4 }}>
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  bgcolor: "rgba(92,224,117,0.15)",
                  color: "#B7F2C2",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 800,
                  fontSize: "0.78rem",
                }}
              >
                {h2h.playerB.initials}
              </Box>
              <Typography sx={{ color: "var(--on-surface-variant)" }}>
                <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>
                  {h2h.playerB.name}
                </Box>{" "}
                batting against {h2h.playerA.name}
              </Typography>
            </Box>

            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", mb: 1 }}>
              <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.5 }}>
                <Typography sx={{ fontWeight: 900, fontSize: "3.2rem", lineHeight: 1, color: "var(--ivory)", letterSpacing: "-0.03em" }}>
                  {h2h.bBattingVsA.runs}
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: "1.45rem", color: "var(--on-surface-variant)" }}>
                  ({h2h.bBattingVsA.balls})
                </Typography>
              </Box>
              <Box sx={{ textAlign: "right" }}>
                <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                  SR <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>{h2h.bBattingVsA.sr}</Box>
                </Typography>
                <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                  Sixes <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>{h2h.bBattingVsA.sixes}</Box>&nbsp; Fours{" "}
                  <Box component="span" sx={{ fontWeight: 800, color: "var(--ivory)" }}>{h2h.bBattingVsA.fours}</Box>
                </Typography>
                <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
                  {h2h.bBattingVsA.outs === 0
                    ? "Never out"
                    : h2h.bBattingVsA.outs === 1
                      ? "Out once"
                      : `Out ${h2h.bBattingVsA.outs} times`}
                </Typography>
              </Box>
            </Box>

            {renderBallStrip(h2h.bBattingVsA.ballTokens, showAllB)}
            {h2h.bBattingVsA.ballTokens.length > 10 && (
              <Typography
                onClick={() => setShowAllB((v) => !v)}
                sx={{ color: "var(--green-bright)", fontWeight: 800, fontSize: "0.92rem", cursor: "pointer", mt: 0.5 }}
              >
                {showAllB ? "Show recent 10 balls" : `See all ${h2h.bBattingVsA.ballTokens.length} balls`}
              </Typography>
            )}
          </GullyCard>

          {/* Mirrored Career Record & Batting Comparison (Screenshot 153501!) */}
          <GullyCard index={2} sx={{ mb: 2 }}>
            <Typography sx={{ fontWeight: 800, fontSize: "1.1rem", color: "var(--ivory)", mb: 1.6 }}>Career comparison</Typography>
            <ComparisonHeader a={h2h.playerA} b={h2h.playerB} />
            <ComparisonRow label="Matches" a={h2h.playerA.matches} b={h2h.playerB.matches} />
            <ComparisonRow label="Won" a={h2h.playerA.won} b={h2h.playerB.won} />
            <ComparisonRow label="Lost" a={h2h.playerA.lost} b={h2h.playerB.lost} lowerBetter />
            <ComparisonRow label="Win %" a={`${h2h.playerA.winPct}%`} b={`${h2h.playerB.winPct}%`} />
            <Box sx={{ my: 1.5, height: 1, bgcolor: "var(--gully-border)" }} />
            <ComparisonRow label="Runs" a={h2h.playerA.runs} b={h2h.playerB.runs} />
            <ComparisonRow label="High score" a={h2h.playerA.hs} b={h2h.playerB.hs} />
            <ComparisonRow label="Average" a={fmtNum(h2h.playerA.avg, 1)} b={fmtNum(h2h.playerB.avg, 1)} />
            <ComparisonRow label="Strike rate" a={fmtNum(h2h.playerA.sr, 0)} b={fmtNum(h2h.playerB.sr, 0)} />
            <ComparisonRow label="Fours" a={h2h.playerA.fours} b={h2h.playerB.fours} />
            <ComparisonRow label="Sixes" a={h2h.playerA.sixes} b={h2h.playerB.sixes} />
            <ComparisonRow label="Wickets" a={h2h.playerA.wkts} b={h2h.playerB.wkts} />
            <ComparisonRow label="PotM Awards" a={h2h.playerA.potm} b={h2h.playerB.potm} />
          </GullyCard>

          <GreenPillButton
            fullWidth
            onClick={() => onToast(`Head to head: ${h2h.playerA.name} vs ${h2h.playerB.name}`)}
            startIcon={<ShareRoundedIcon />}
          >
            Share Head to Head
          </GreenPillButton>
        </>
      )}
    </Box>
  );
}

function ComparisonHeader({ a, b }: { a: { name: string; color: string }; b: { name: string; color: string } }) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1.2fr 1fr", alignItems: "center", mb: 1.4 }}>
      <Typography sx={{ fontWeight: 800, color: a.color, textAlign: "left" }}>{a.name}</Typography>
      <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", textAlign: "center" }}>
        STAT
      </Typography>
      <Typography sx={{ fontWeight: 800, color: b.color, textAlign: "right" }}>{b.name}</Typography>
    </Box>
  );
}

function ComparisonRow({
  label,
  a,
  b,
  lowerBetter = false,
}: {
  label: string;
  a: number | string;
  b: number | string;
  lowerBetter?: boolean;
}) {
  const na = typeof a === "number" ? a : parseFloat(a) || 0;
  const nb = typeof b === "number" ? b : parseFloat(b) || 0;
  const aWins = na !== nb && (lowerBetter ? na < nb : na > nb);
  const bWins = na !== nb && (lowerBetter ? nb < na : nb > na);
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1.2fr 1fr", alignItems: "center", py: 0.9, borderTop: "1px solid var(--gully-border)" }}>
      <Typography sx={{ fontWeight: aWins ? 900 : 600, color: aWins ? "var(--green-bright)" : "var(--ivory)", fontSize: "1.02rem" }}>
        {a}
      </Typography>
      <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", textAlign: "center" }}>
        {label}
      </Typography>
      <Typography sx={{ fontWeight: bWins ? 900 : 600, color: bWins ? "var(--green-bright)" : "var(--ivory)", fontSize: "1.02rem", textAlign: "right" }}>
        {b}
      </Typography>
    </Box>
  );
}
