"use client";
import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import CompareArrowsRoundedIcon from "@mui/icons-material/CompareArrowsRounded";
import { useStore } from "@/lib/store";
import { ARENA_TYPES, BALL_TYPES, fmtNum, type ArenaType, type BallType, type MatchMode } from "@/lib/cricket";
import { computePlayerProfile, type AchievementBadge, type PlayerProfileFilter } from "@/lib/analytics";
import { AchievementBadgeTile, GullyCard, GullyHeader, PlayerAvatar, TeamBadge } from "./ui";

export default function PlayerProfileView({
  playerId,
  onBack,
  onOpenTeam,
  onOpenHeadToHead,
  onToast,
}: {
  playerId: string;
  onBack: () => void;
  onOpenTeam: (teamId: string) => void;
  onOpenHeadToHead: (playerAId: string) => void;
  onToast: (msg: string) => void;
}) {
  const { state, setYouPlayer } = useStore();
  const [filter, setFilter] = useState<PlayerProfileFilter>({
    tab: "matches",
    format: "all",
    arena: "all",
    ball: "all",
  });
  const [selectedBadge, setSelectedBadge] = useState<AchievementBadge | null>(null);

  const isYou = state.settings.youPlayerId === playerId || !!state.squadPlayers.find((p) => p.id === playerId)?.isYou;

  // Resolve squad metadata (role, battingHand, bowlingStyle)
  const squadP = state.squadPlayers.find((p) => p.id === playerId);

  const prof = useMemo(() => {
    const p = computePlayerProfile(playerId, state.matches, filter, isYou);
    if (squadP) {
      p.role = squadP.role;
      p.battingHand = squadP.battingHand ?? "Right";
      p.bowlingStyle = squadP.bowlingStyle ?? "Right-arm medium";
    }
    return p;
  }, [playerId, state.matches, filter, isYou, squadP]);

  const maxBarRuns = Math.max(20, ...prof.last10Innings.map((x) => x.runs));

  return (
    <Box className="anim-slide-in" sx={{ pb: 10, px: 2 }}>
      <GullyHeader
        title="Player profile"
        onBack={onBack}
        right={
          <>
            <Button
              size="small"
              onClick={() => onToast(`Profile ready to share: ${prof.name} (${prof.runs} runs, ${prof.wkts} wkts)`)}
              sx={{ minWidth: 38, px: 1, color: "var(--ivory)" }}
            >
              <ShareRoundedIcon fontSize="small" />
            </Button>
            <Button
              size="small"
              onClick={() => {
                setYouPlayer(isYou ? null : playerId);
                onToast(isYou ? "Removed YOU tag" : `${prof.name} is now set as YOU!`);
              }}
              sx={{
                bgcolor: isYou ? "var(--ivory)" : "var(--primary)",
                color: isYou ? "var(--on-ivory)" : "var(--on-primary)",
                fontWeight: 800,
                fontSize: "0.76rem",
                minHeight: 32,
                px: 1.4,
              }}
            >
              {isYou ? "You ✓" : "Set as You"}
            </Button>
          </>
        }
      />

      {/* Matches | Single Player Segmented Toggle (Exact Match to Screenshot 153858!) */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          p: 0.5,
          borderRadius: "999px",
          bgcolor: "var(--sc)",
          border: "1px solid var(--gully-border)",
          my: 1.8,
        }}
      >
        {(
          [
            { id: "matches", label: "Matches" },
            { id: "single", label: "Single Player" },
          ] as { id: "matches" | "single"; label: string }[]
        ).map((t) => (
          <Box
            key={t.id}
            onClick={() => setFilter((f) => ({ ...f, tab: t.id }))}
            sx={{
              py: 1,
              textAlign: "center",
              borderRadius: "999px",
              cursor: "pointer",
              fontWeight: 800,
              fontSize: "0.9rem",
              bgcolor: filter.tab === t.id ? "#0B3010" : "transparent",
              color: filter.tab === t.id ? "var(--green-bright)" : "var(--on-surface-variant)",
              transition: "all 0.2s ease",
            }}
          >
            {t.label}
          </Box>
        ))}
      </Box>

      {/* Format / Arena / Ball Filter Chips (Exact Match to Screenshot 153858!) */}
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1, mb: 2 }}>
        <TextField
          select
          size="small"
          label="Format"
          value={filter.format}
          onChange={(e) => setFilter((f) => ({ ...f, format: e.target.value as "all" | MatchMode }))}
          disabled={filter.tab === "single"}
          sx={{ "& .MuiOutlinedInput-root": { bgcolor: "var(--sc)", borderRadius: "999px", color: "var(--ivory)", fontSize: "0.82rem" } }}
        >
          <MenuItem value="all">Format: All</MenuItem>
          <MenuItem value="full">Format: Full</MenuItem>
          <MenuItem value="quick">Format: Quick</MenuItem>
        </TextField>

        <TextField
          select
          size="small"
          label="Arena"
          value={filter.arena}
          onChange={(e) => setFilter((f) => ({ ...f, arena: e.target.value as "all" | ArenaType }))}
          sx={{ "& .MuiOutlinedInput-root": { bgcolor: "var(--sc)", borderRadius: "999px", color: "var(--ivory)", fontSize: "0.82rem" } }}
        >
          <MenuItem value="all">Arena: All</MenuItem>
          {ARENA_TYPES.map((a) => (
            <MenuItem key={a} value={a}>
              {a}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="Ball"
          value={filter.ball}
          onChange={(e) => setFilter((f) => ({ ...f, ball: e.target.value as "all" | BallType }))}
          sx={{ "& .MuiOutlinedInput-root": { bgcolor: "var(--sc)", borderRadius: "999px", color: "var(--ivory)", fontSize: "0.82rem" } }}
        >
          <MenuItem value="all">Ball: All</MenuItem>
          {BALL_TYPES.map((b) => (
            <MenuItem key={b} value={b}>
              {b}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      {/* VIBRANT GREEN HERO PROFILE CARD (Exact Match to Screenshot 153858!) */}
      <GullyCard hero index={0} sx={{ mb: 2, p: 2.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.8, mb: 1.4 }}>
          <PlayerAvatar name={prof.name} size={66} you={prof.isYou} color={prof.teamColor} />
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 900, fontSize: "1.85rem", color: "var(--ivory)", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
              {prof.name}
            </Typography>
            <Box
              onClick={() => prof.teamId && onOpenTeam(prof.teamId)}
              sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.8, cursor: prof.teamId ? "pointer" : "default" }}
            >
              <TeamBadge code={prof.teamShort} color={prof.teamColor} size={28} fontSize={10} />
              <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", fontWeight: 600 }}>
                Plays for {prof.teamName}
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* 6 KPI Grid (Matches / Runs / Wickets / Dismissals in the field / Awards / Player of the Match) */}
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 2, mt: 2.2 }}>
          {[
            { val: prof.matches, label: "Matches" },
            { val: prof.runs, label: "Runs" },
            { val: prof.wkts, label: "Wickets" },
            { val: prof.dismissalsField, label: "Dismissals in the field" },
            { val: prof.awards, label: "Awards" },
            { val: prof.potm, label: "Player of the Match" },
          ].map((k) => (
            <Box key={k.label}>
              <Typography sx={{ fontWeight: 900, fontSize: "2.05rem", lineHeight: 1.05, color: "var(--ivory)" }}>{k.val}</Typography>
              <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", lineHeight: 1.25, mt: 0.3 }}>
                {k.label}
              </Typography>
            </Box>
          ))}
        </Box>

        <Box sx={{ mt: 2, pt: 1.4, borderTop: "1px solid var(--gully-border)", display: "flex", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
          <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
            {prof.role} · {prof.battingHand}-hand bat
          </Typography>
          <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
            {prof.bowlingStyle}
          </Typography>
        </Box>
      </GullyCard>

      {/* RECORD CARD (Exact Match to Screenshot 153909!) */}
      <GullyCard index={1} sx={{ mb: 2 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)" }}>Record</Typography>
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
            {prof.record.played} played
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mb: 1.5 }}>
          <Typography sx={{ fontWeight: 900, fontSize: "3.1rem", lineHeight: 1, color: "var(--ivory)", letterSpacing: "-0.03em" }}>
            {prof.record.winPct}%
          </Typography>
          <Typography variant="body1" sx={{ color: "var(--on-surface-variant)" }}>
            won · from {prof.record.decided} decided
          </Typography>
        </Box>

        {/* Green / Red Split Bar */}
        <Box sx={{ display: "flex", height: 10, borderRadius: 999, overflow: "hidden", bgcolor: "rgba(255,255,255,0.08)", mb: 1.8 }}>
          <Box className="bar-growx" sx={{ width: `${prof.record.winPct}%`, bgcolor: "#097A0A" }} />
          <Box className="bar-growx" sx={{ flex: 1, bgcolor: prof.record.decided ? "#DC2626" : "transparent" }} />
        </Box>

        {/* 4 Tiles: Won / Lost / Tied / No result */}
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 1, mb: 2 }}>
          {[
            { val: prof.record.won, label: "Won", color: "#4ADE80" },
            { val: prof.record.lost, label: "Lost", color: "#EF5350" },
            { val: prof.record.tied, label: "Tied", color: "var(--ivory)" },
            { val: prof.record.noResult, label: "No result", color: "var(--ivory)" },
          ].map((x) => (
            <Box key={x.label} sx={{ bgcolor: "var(--sc-high)", borderRadius: "14px", p: 1.3 }}>
              <Typography sx={{ fontWeight: 900, fontSize: "1.55rem", lineHeight: 1.1, color: x.color }}>{x.val}</Typography>
              <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                {x.label}
              </Typography>
            </Box>
          ))}
        </Box>

        {/* LAST 10, NEWEST FIRST (Red/Green circles!) */}
        {prof.record.last10.length > 0 && (
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 800, color: "var(--on-surface-variant)", letterSpacing: "0.04em", display: "block", mb: 1 }}>
              LAST {prof.record.last10.length}, NEWEST FIRST
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.9 }}>
              {prof.record.last10.map((r, i) => (
                <Box
                  key={i}
                  className="anim-pop"
                  sx={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    bgcolor: r === "W" ? "#097A0A" : r === "L" ? "#DC2626" : "#475569",
                    color: "#FFFFFF",
                    fontWeight: 800,
                    fontSize: "0.9rem",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  {r}
                </Box>
              ))}
            </Box>
          </Box>
        )}
      </GullyCard>

      {/* ACHIEVEMENTS CARD (Exact Match to Screenshot 153927!) */}
      <GullyCard index={2} sx={{ mb: 2 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mb: 1.5 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)" }}>Achievements</Typography>
          <Typography sx={{ fontWeight: 700, fontSize: "0.92rem", color: "var(--on-surface-variant)" }}>
            {prof.achievements.length} earned
          </Typography>
        </Box>

        {prof.achievements.length === 0 ? (
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
            Play matches to unlock Run Machine, Big Knock, Sixer King, Haul &amp; Captain badges!
          </Typography>
        ) : (
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1.2 }}>
            {prof.achievements.map((b) => (
              <AchievementBadgeTile key={b.id} badge={b} onClick={() => setSelectedBadge(b)} />
            ))}
          </Box>
        )}
      </GullyCard>

      {/* RUNS, LAST 10 INNINGS BAR CHART (Exact Match to Screenshot 153939!) */}
      {prof.last10Innings.length > 0 && (
        <GullyCard index={3} sx={{ mb: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mb: 2 }}>
            <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: "var(--ivory)" }}>Runs, last {prof.last10Innings.length} innings</Typography>
            <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", fontWeight: 700 }}>
              Avg {fmtNum(prof.avgLast10, 1)}
            </Typography>
          </Box>

          <Box sx={{ display: "flex", alignItems: "flex-end", gap: 1, height: 136, pt: 2 }}>
            {prof.last10Innings.map((inn, idx) => {
              const h = Math.max(10, Math.round((inn.runs / maxBarRuns) * 104));
              const isFifty = inn.runs >= 50;
              return (
                <Box key={inn.matchId} sx={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 0.5, minWidth: 0 }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: "var(--ivory)", fontSize: "0.7rem" }}>
                    {inn.runs}
                    {inn.notOut ? "*" : ""}
                  </Typography>
                  <Box
                    className="bar-grow"
                    style={{ animationDelay: `${idx * 45}ms` }}
                    sx={{
                      width: "100%",
                      maxWidth: 26,
                      height: h,
                      borderRadius: "7px 7px 3px 3px",
                      bgcolor: isFifty ? "#F5C542" : idx === 0 ? "#097A0A" : "#168A38",
                    }}
                  />
                  <Typography variant="caption" noWrap sx={{ color: "var(--on-surface-variant)", fontSize: "0.65rem" }}>
                    {inn.opponent}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </GullyCard>
      )}

      {/* CAREER BATTING & BOWLING BREAKDOWN */}
      <GullyCard index={4} sx={{ mb: 2 }}>
        <Typography sx={{ fontWeight: 800, fontSize: "1.1rem", color: "var(--ivory)", mb: 1.4 }}>Career breakdown</Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
          <Box sx={{ p: 1.5, borderRadius: "16px", bgcolor: "var(--sc-high)" }}>
            <Typography variant="caption" sx={{ color: "var(--green-bright)", fontWeight: 800 }}>
              BATTING
            </Typography>
            <Typography variant="body2" sx={{ color: "var(--ivory)", mt: 0.7 }}>
              Avg <b>{fmtNum(prof.avg, 1)}</b> · SR <b>{fmtNum(prof.sr, 0)}</b>
            </Typography>
            <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 0.4 }}>
              HS <b>{prof.hs}</b> · {prof.fours}×4 · {prof.sixes}×6
            </Typography>
          </Box>
          <Box sx={{ p: 1.5, borderRadius: "16px", bgcolor: "var(--sc-high)" }}>
            <Typography variant="caption" sx={{ color: "#F59E0B", fontWeight: 800 }}>
              BOWLING
            </Typography>
            <Typography variant="body2" sx={{ color: "var(--ivory)", mt: 0.7 }}>
              Econ <b>{fmtNum(prof.econ, 1)}</b> · Best <b>{prof.bestW}/{prof.bestR}</b>
            </Typography>
            <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 0.4 }}>
              {prof.wkts} wkts · {prof.bowlBalls} balls
            </Typography>
          </Box>
        </Box>

        <Box sx={{ mt: 1.8, display: "flex", gap: 1.2 }}>
          <Button
            fullWidth
            onClick={() => onOpenHeadToHead(playerId)}
            startIcon={<CompareArrowsRoundedIcon />}
            sx={{ bgcolor: "var(--primary)", color: "var(--on-primary)", fontWeight: 800 }}
          >
            Head to Head
          </Button>
        </Box>
      </GullyCard>

      {/* Badge Detail Dialog */}
      <Dialog open={!!selectedBadge} onClose={() => setSelectedBadge(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ color: "var(--ivory)", fontWeight: 800 }}>{selectedBadge?.name}</DialogTitle>
        <DialogContent>
          {selectedBadge && (
            <Box sx={{ textAlign: "center", pb: 1 }}>
              <Box sx={{ display: "flex", justifyContent: "center", mb: 2 }}>
                <AchievementBadgeTile badge={selectedBadge} />
              </Box>
              <Typography variant="body1" sx={{ color: "var(--ivory)", fontWeight: 700 }}>
                {selectedBadge.description}
              </Typography>
              <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mt: 1 }}>
                {selectedBadge.earnedDetail}
              </Typography>
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}
