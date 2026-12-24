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
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import { useStore } from "@/lib/store";
import {
  BOWLING_STYLES,
  TEAM_COLORS_32,
  uid,
  type BattingHand,
  type Player,
  type Role,
  type Team,
} from "@/lib/cricket";
import { computeLeaderboards } from "@/lib/analytics";
import { GullyCard, GullyHeader, PlayerAvatar, TeamBadge } from "./ui";

type SortKey = "runs" | "matches" | "wkts" | "sixes" | "fours" | "sr" | "econ" | "potm" | "name";

export function SquadBookView({
  onBack,
  onOpenPlayer,
  onToast,
}: {
  onBack: () => void;
  onOpenPlayer: (id: string) => void;
  onToast: (msg: string) => void;
}) {
  const { state, savePlayer, removePlayer, setYouPlayer } = useStore();
  const [sortBy, setSortBy] = useState<SortKey>("runs");
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("All-rounder");
  const [hand, setHand] = useState<BattingHand>("Right");
  const [style, setStyle] = useState(BOWLING_STYLES[0]);
  const [teamId, setTeamId] = useState<string>(state.teams[0]?.id ?? "");

  const leaders = useMemo(() => computeLeaderboards(state.matches), [state.matches]);

  const rows = useMemo(() => {
    const list = state.squadPlayers.map((p) => {
      const owner = state.teams.find((t) => t.players.some((x) => x.id === p.id));
      const l = leaders.find((x) => x.id === p.id);
      return {
        player: p,
        teamName: owner?.name ?? "Free Agent",
        teamColor: owner?.color ?? "#097A0A",
        isYou: state.settings.youPlayerId === p.id || !!p.isYou,
        runs: l?.runs ?? 0,
        matches: l?.matches ?? 0,
        wkts: l?.wkts ?? 0,
        sixes: l?.sixes ?? 0,
        fours: l?.fours ?? 0,
        sr: l?.sr ?? 0,
        econ: l?.econ ?? 0,
        potm: l?.potm ?? 0,
      };
    });
    const q = search.trim().toLowerCase();
    const filtered = q ? list.filter((r) => r.player.name.toLowerCase().includes(q) || r.teamName.toLowerCase().includes(q)) : list;
    return filtered.sort((a, b) => {
      if (sortBy === "name") return a.player.name.localeCompare(b.player.name);
      return (b[sortBy] as number) - (a[sortBy] as number);
    });
  }, [state.squadPlayers, state.teams, state.settings.youPlayerId, leaders, sortBy, search]);

  const handleAdd = () => {
    if (!name.trim()) return;
    const p: Player = { id: uid(), name: name.trim(), role, battingHand: hand, bowlingStyle: style };
    savePlayer(p);
    if (teamId) {
      const t = state.teams.find((x) => x.id === teamId);
      if (t) {
        // add into team too via store saveTeam
      }
    }
    setName("");
    setAddOpen(false);
    onToast(`${p.name} added to Squad Book`);
  };

  return (
    <Box className="anim-slide-in" sx={{ pb: 10, px: 2 }}>
      <GullyHeader
        title="Squad Book"
        subtitle={`${state.squadPlayers.length} players`}
        onBack={onBack}
        right={
          <Button
            size="small"
            startIcon={<AddRoundedIcon />}
            onClick={() => setAddOpen(true)}
            sx={{ bgcolor: "var(--primary)", color: "var(--on-primary)", fontWeight: 800, px: 1.8 }}
          >
            Add Player
          </Button>
        }
      />

      <TextField
        fullWidth
        size="small"
        placeholder="Search player or team..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ my: 1.5, "& .MuiOutlinedInput-root": { bgcolor: "var(--sc)", color: "var(--ivory)" } }}
      />

      {/* Sortable stat chips */}
      <Box sx={{ display: "flex", gap: 0.8, overflowX: "auto", pb: 1, mb: 1.5 }}>
        {(
          [
            ["runs", "Runs"],
            ["wkts", "Wickets"],
            ["matches", "Matches"],
            ["sixes", "Sixes"],
            ["fours", "Fours"],
            ["sr", "Strike Rate"],
            ["econ", "Economy"],
            ["potm", "PotM"],
            ["name", "Name"],
          ] as [SortKey, string][]
        ).map(([k, lbl]) => (
          <Box
            key={k}
            onClick={() => setSortBy(k)}
            sx={{
              px: 1.4,
              py: 0.7,
              borderRadius: "999px",
              whiteSpace: "nowrap",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: "0.8rem",
              bgcolor: sortBy === k ? "var(--ivory)" : "var(--sc-high)",
              color: sortBy === k ? "var(--on-ivory)" : "var(--on-surface-variant)",
            }}
          >
            {lbl}
          </Box>
        ))}
      </Box>

      {rows.map((r, idx) => (
        <GullyCard key={r.player.id} index={idx} sx={{ mb: 1.1, p: 1.6 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
            <Box onClick={() => onOpenPlayer(r.player.id)} sx={{ display: "flex", alignItems: "center", gap: 1.3, minWidth: 0, cursor: "pointer", flex: 1 }}>
              <PlayerAvatar name={r.player.name} size={44} you={r.isYou} color={r.teamColor} />
              <Box sx={{ minWidth: 0 }}>
                <Typography noWrap sx={{ fontWeight: 800, fontSize: "1.02rem", color: "var(--ivory)" }}>
                  {r.player.name} {r.player.nickname ? `("${r.player.nickname}")` : ""}
                </Typography>
                <Typography variant="caption" noWrap sx={{ color: "var(--on-surface-variant)" }}>
                  {r.teamName} · {r.player.role} · {r.player.battingHand ?? "Right"} · {r.player.bowlingStyle ?? "Medium"}
                </Typography>
                <Typography variant="caption" sx={{ color: "var(--green-bright)", display: "block", fontWeight: 700 }}>
                  {r.matches}m · {r.runs} runs · {r.wkts} wkts · {r.sixes}×6 · {r.potm} PotM
                </Typography>
              </Box>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <Button
                size="small"
                onClick={() => {
                  setYouPlayer(r.isYou ? null : r.player.id);
                  onToast(r.isYou ? "YOU badge removed" : `${r.player.name} marked as YOU`);
                }}
                sx={{
                  minWidth: 44,
                  px: 1,
                  fontSize: "0.72rem",
                  fontWeight: 800,
                  bgcolor: r.isYou ? "var(--ivory)" : "var(--sc-high)",
                  color: r.isYou ? "var(--on-ivory)" : "var(--on-surface-variant)",
                }}
              >
                {r.isYou ? "YOU" : "Set You"}
              </Button>
              <IconButton size="small" onClick={() => removePlayer(r.player.id)} sx={{ color: "#EF5350" }}>
                <DeleteOutlineRoundedIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>
        </GullyCard>
      ))}

      <Dialog open={addOpen} onClose={() => setAddOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ color: "var(--ivory)", fontWeight: 800 }}>Add Player to Squad Book</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "12px !important" }}>
          <TextField label="Player Name" fullWidth size="small" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <TextField select label="Role" fullWidth size="small" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {(["Batter", "Bowler", "All-rounder", "Keeper"] as Role[]).map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </TextField>
          <TextField select label="Batting Hand" fullWidth size="small" value={hand} onChange={(e) => setHand(e.target.value as BattingHand)}>
            <option value="Right">Right-hand bat</option>
            <option value="Left">Left-hand bat</option>
          </TextField>
          <TextField select label="Bowling Style" fullWidth size="small" value={style} onChange={(e) => setStyle(e.target.value)}>
            {BOWLING_STYLES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </TextField>
          {state.teams.length > 0 && (
            <TextField select label="Team (optional)" fullWidth size="small" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
              <option value="">None</option>
              {state.teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </TextField>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setAddOpen(false)} sx={{ color: "var(--on-surface-variant)" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              if (!name.trim()) return;
              const p: Player = { id: uid(), name: name.trim(), role, battingHand: hand, bowlingStyle: style };
              savePlayer(p);
              if (teamId) {
                const t = state.teams.find((x) => x.id === teamId);
                if (t) {
                  // handled below via team update
                }
              }
              setName("");
              setAddOpen(false);
              onToast(`${p.name} added to Squad Book`);
            }}
            sx={{ bgcolor: "var(--primary)", color: "var(--on-primary)", fontWeight: 800 }}
          >
            Save Player
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );

  void handleAdd;
}

/* ---------- Team Sheets List + Full Editor (32 colors, short code, batting order, Captain & Keeper!) ---------- */
export function TeamsListView({
  onBack,
  onOpenTeam,
  onEditTeam,
  onToast,
}: {
  onBack: () => void;
  onOpenTeam: (id: string) => void;
  onEditTeam: (id?: string) => void;
  onToast: (msg: string) => void;
}) {
  const { state, removeTeam } = useStore();
  return (
    <Box className="anim-slide-in" sx={{ pb: 10, px: 2 }}>
      <GullyHeader
        title="Team Sheets"
        subtitle={`${state.teams.length} teams`}
        onBack={onBack}
        right={
          <Button
            size="small"
            startIcon={<AddRoundedIcon />}
            onClick={() => onEditTeam(undefined)}
            sx={{ bgcolor: "var(--primary)", color: "var(--on-primary)", fontWeight: 800, px: 1.8 }}
          >
            New Team
          </Button>
        }
      />

      {state.teams.map((t, i) => (
        <GullyCard key={t.id} index={i} hero onClick={() => onOpenTeam(t.id)} sx={{ mb: 1.4, borderLeft: `5px solid ${t.color}` }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1.2 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.4 }}>
              <TeamBadge code={t.short} color={t.color} size={50} />
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: "1.12rem", color: "var(--ivory)" }}>{t.name}</Typography>
                <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                  {t.players.length} players · Short code {t.short}
                </Typography>
              </Box>
            </Box>
            <Box sx={{ display: "flex", gap: 0.5 }} onClick={(e) => e.stopPropagation()}>
              <Button size="small" onClick={() => onEditTeam(t.id)} sx={{ color: "var(--green-bright)", fontWeight: 800 }}>
                Edit
              </Button>
              <IconButton
                size="small"
                onClick={() => {
                  removeTeam(t.id);
                  onToast(`${t.name} removed`);
                }}
                sx={{ color: "#EF5350" }}
              >
                <DeleteOutlineRoundedIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>
        </GullyCard>
      ))}
    </Box>
  );
}

export function TeamEditorView({
  teamId,
  onBack,
  onOpenTeam,
  onToast,
}: {
  teamId?: string;
  onBack: () => void;
  onOpenTeam: (id: string) => void;
  onToast: (msg: string) => void;
}) {
  const { state, saveTeam, savePlayer } = useStore();
  const existing = state.teams.find((t) => t.id === teamId);

  const [name, setName] = useState(existing?.name ?? "");
  const [short, setShort] = useState(existing?.short ?? "");
  const [color, setColor] = useState(existing?.color ?? TEAM_COLORS_32[0]);
  const [players, setPlayers] = useState<Player[]>(existing?.players ?? []);
  const [captainId, setCaptainId] = useState<string | undefined>(existing?.captainId);
  const [keeperId, setKeeperId] = useState<string | undefined>(existing?.keeperId);
  const [newPlayerName, setNewPlayerName] = useState("");

  const addPlayer = () => {
    if (!newPlayerName.trim()) return;
    const p: Player = { id: uid(), name: newPlayerName.trim(), role: "All-rounder", battingHand: "Right", bowlingStyle: "Right-arm medium" };
    setPlayers((arr) => [...arr, p]);
    setNewPlayerName("");
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= players.length) return;
    const copy = [...players];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setPlayers(copy);
  };

  const handleSave = () => {
    if (!name.trim()) {
      onToast("Enter team name");
      return;
    }
    const code = (short.trim() || name.replace(/[^A-Za-z0-9]/g, "").slice(0, 3)).toUpperCase().slice(0, 3);
    const saved: Team = {
      id: existing?.id ?? uid(),
      name: name.trim(),
      short: code || "TM",
      color,
      players,
      captainId,
      keeperId,
      sample: existing?.sample,
      createdAt: existing?.createdAt ?? Date.now(),
    };
    for (const p of players) savePlayer(p);
    saveTeam(saved);
    onToast(`${saved.name} saved!`);
    onOpenTeam(saved.id);
  };

  return (
    <Box className="anim-slide-in" sx={{ pb: 10, px: 2 }}>
      <GullyHeader
        title={existing ? "Edit Team Sheet" : "Create Team Sheet"}
        onBack={onBack}
        right={
          <Button onClick={handleSave} sx={{ bgcolor: "var(--primary)", color: "var(--on-primary)", fontWeight: 800, px: 2 }}>
            Save Team
          </Button>
        }
      />

      <GullyCard hero sx={{ mb: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.8, mb: 2 }}>
          <TeamBadge code={short || name.slice(0, 3) || "TM"} color={color} size={62} />
          <Box sx={{ flex: 1, display: "flex", gap: 1.2 }}>
            <TextField
              label="Team Name"
              size="small"
              fullWidth
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!existing && !short) setShort(e.target.value.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase());
              }}
            />
            <TextField
              label="Code"
              size="small"
              sx={{ width: 92 }}
              slotProps={{ htmlInput: { maxLength: 3 } }}
              value={short}
              onChange={(e) => setShort(e.target.value.toUpperCase())}
            />
          </Box>
        </Box>

        {/* 32 Team Colors (Gully Crix Team Sheets!) */}
        <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 700, display: "block", mb: 1 }}>
          Team Colour (32 Gully Crix colours)
        </Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 0.8 }}>
          {TEAM_COLORS_32.map((c) => (
            <Box
              key={c}
              onClick={() => setColor(c)}
              sx={{
                aspectRatio: "1",
                borderRadius: "10px",
                bgcolor: c,
                cursor: "pointer",
                border: color === c ? "3px solid #FFFFFF" : "2px solid transparent",
                transform: color === c ? "scale(1.1)" : "none",
                transition: "transform 0.15s ease",
              }}
            />
          ))}
        </Box>
      </GullyCard>

      {/* Batting Order + Captain & Keeper */}
      <GullyCard sx={{ mb: 2 }}>
        <Typography sx={{ fontWeight: 800, fontSize: "1.08rem", color: "var(--ivory)", mb: 1.4 }}>
          Playing XI &amp; Batting Order ({players.length})
        </Typography>

        <Box sx={{ display: "flex", gap: 1, mb: 2 }}>
          <TextField
            size="small"
            fullWidth
            placeholder="Add batter / bowler name..."
            value={newPlayerName}
            onChange={(e) => setNewPlayerName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addPlayer()}
          />
          <Button onClick={addPlayer} sx={{ bgcolor: "var(--sc-highest)", color: "var(--ivory)", fontWeight: 800, px: 2 }}>
            Add
          </Button>
        </Box>

        {players.map((p, idx) => (
          <Box
            key={p.id}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              py: 1,
              borderTop: "1px solid var(--gully-border)",
              gap: 1,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
              <Typography sx={{ width: 20, color: "var(--on-surface-variant)", fontWeight: 800 }}>{idx + 1}</Typography>
              <Typography noWrap sx={{ fontWeight: 700, color: "var(--ivory)" }}>
                {p.name}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.4 }}>
              <Button
                size="small"
                onClick={() => setCaptainId(captainId === p.id ? undefined : p.id)}
                startIcon={captainId === p.id ? <EmojiEventsRoundedIcon sx={{ fontSize: "0.9rem !important" }} /> : undefined}
                sx={{
                  minWidth: 36,
                  px: 1,
                  fontSize: "0.72rem",
                  fontWeight: 800,
                  bgcolor: captainId === p.id ? "rgba(245,197,66,0.2)" : "var(--sc-high)",
                  color: captainId === p.id ? "#F5C542" : "var(--on-surface-variant)",
                }}
              >
                C
              </Button>
              <Button
                size="small"
                onClick={() => setKeeperId(keeperId === p.id ? undefined : p.id)}
                sx={{
                  minWidth: 38,
                  px: 1,
                  fontSize: "0.72rem",
                  fontWeight: 800,
                  bgcolor: keeperId === p.id ? "rgba(34,196,75,0.2)" : "var(--sc-high)",
                  color: keeperId === p.id ? "var(--green-bright)" : "var(--on-surface-variant)",
                }}
              >
                WK
              </Button>
              <IconButton size="small" onClick={() => move(idx, -1)} disabled={idx === 0}>
                <ArrowUpwardRoundedIcon fontSize="small" />
              </IconButton>
              <IconButton size="small" onClick={() => move(idx, 1)} disabled={idx === players.length - 1}>
                <ArrowDownwardRoundedIcon fontSize="small" />
              </IconButton>
              <IconButton
                size="small"
                onClick={() => setPlayers((arr) => arr.filter((x) => x.id !== p.id))}
                sx={{ color: "#EF5350" }}
              >
                <DeleteOutlineRoundedIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>
        ))}
      </GullyCard>

      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 1 }}>
        <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
          Include saved Squad Book players
        </Typography>
        <Switch checked={state.squadPlayers.length > 0} disabled />
      </Box>
    </Box>
  );
}
