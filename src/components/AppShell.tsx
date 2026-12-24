"use client";
import { useCallback, useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Snackbar from "@mui/material/Snackbar";
import Typography from "@mui/material/Typography";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import SportsCricketRoundedIcon from "@mui/icons-material/SportsCricketRounded";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import AndroidRoundedIcon from "@mui/icons-material/AndroidRounded";
import { useStore } from "@/lib/store";
import { uid, type Match, type MatchMode } from "@/lib/cricket";
import HomeTab from "./HomeTab";
import MatchesTab from "./MatchesTab";
import StatsTab from "./StatsTab";
import SettingsTab from "./SettingsTab";
import NewMatchFlow from "./NewMatchFlow";
import ScoringView from "./ScoringView";
import MatchDetailView from "./MatchDetailView";
import PlayerProfileView from "./PlayerProfileView";
import TeamProfileView from "./TeamProfileView";
import HeadToHeadView from "./HeadToHeadView";
import { SquadBookView, TeamEditorView, TeamsListView } from "./TeamsAndSquadView";

type BottomTab = "home" | "matches" | "stats" | "settings";

type Screen =
  | { kind: "tab" }
  | { kind: "newMatch"; mode?: MatchMode; rematchFrom?: Match | null }
  | { kind: "scoring"; matchId: string }
  | { kind: "matchDetail"; matchId: string }
  | { kind: "playerProfile"; playerId: string }
  | { kind: "teamProfile"; teamId: string }
  | { kind: "headToHead"; playerAId?: string; playerBId?: string }
  | { kind: "squadBook" }
  | { kind: "teamsList" }
  | { kind: "teamEditor"; teamId?: string };

export default function AppShell() {
  const { state, saveMatch } = useStore();
  const [tab, setTab] = useState<BottomTab>("home");
  const [stack, setStack] = useState<Screen[]>([{ kind: "tab" }]);
  const [toast, setToast] = useState<string | null>(null);

  const current = stack[stack.length - 1];
  const push = useCallback((s: Screen) => setStack((arr) => [...arr, s]), []);
  const pop = useCallback(() => setStack((arr) => (arr.length > 1 ? arr.slice(0, -1) : arr)), []);
  const showToast = useCallback((msg: string) => setToast(msg), []);

  // Android Hardware Back Button integration!
  useEffect(() => {
    window.__handleAndroidBack = () => {
      if (stack.length > 1) {
        setStack((arr) => arr.slice(0, -1));
        return true;
      }
      if (tab !== "home") {
        setTab("home");
        return true;
      }
      return false;
    };
    return () => {
      delete window.__handleAndroidBack;
    };
  }, [stack.length, tab]);

  const handleRematch = (m: Match) => {
    if (m.mode === "single" && m.singlePlayer) {
      const copy: Match = {
        ...m,
        id: uid(),
        date: new Date().toISOString(),
        status: "live",
        resultText: undefined,
        sample: false,
        singlePlayer: {
          ...m.singlePlayer,
          activeIdx: 0,
          entries: m.singlePlayer.entries.map((e) => ({ ...e, balls: [], done: false })),
        },
      };
      saveMatch(copy);
      push({ kind: "scoring", matchId: copy.id });
      showToast("Single Player rematch started!");
      return;
    }
    push({ kind: "newMatch", mode: m.mode ?? "full", rematchFrom: m });
  };

  const renderScreen = () => {
    switch (current.kind) {
      case "newMatch":
        return (
          <NewMatchFlow
            initialMode={current.mode ?? "quick"}
            rematchFrom={current.rematchFrom}
            onBack={pop}
            onMatchReady={(id) => {
              setStack([{ kind: "tab" }, { kind: "scoring", matchId: id }]);
              showToast("Match started! 🏏");
            }}
            onToast={showToast}
          />
        );
      case "scoring":
        return (
          <ScoringView
            matchId={current.matchId}
            onBack={pop}
            onOpenScorecard={(id) => push({ kind: "matchDetail", matchId: id })}
            onToast={showToast}
          />
        );
      case "matchDetail":
        return (
          <MatchDetailView
            matchId={current.matchId}
            onBack={pop}
            onResumeScoring={(id) => push({ kind: "scoring", matchId: id })}
            onRematch={handleRematch}
            onOpenPlayer={(id) => push({ kind: "playerProfile", playerId: id })}
            onToast={showToast}
          />
        );
      case "playerProfile":
        return (
          <PlayerProfileView
            playerId={current.playerId}
            onBack={pop}
            onOpenTeam={(teamId) => push({ kind: "teamProfile", teamId })}
            onOpenHeadToHead={(playerAId) => push({ kind: "headToHead", playerAId })}
            onToast={showToast}
          />
        );
      case "teamProfile":
        return (
          <TeamProfileView
            teamId={current.teamId}
            onBack={pop}
            onOpenPlayer={(playerId) => push({ kind: "playerProfile", playerId })}
            onOpenMatch={(matchId) => push({ kind: "matchDetail", matchId })}
            onEditTeam={(teamId) => push({ kind: "teamEditor", teamId })}
            onToast={showToast}
          />
        );
      case "headToHead":
        return (
          <HeadToHeadView
            initialAId={current.playerAId}
            initialBId={current.playerBId}
            onBack={pop}
            onOpenPlayer={(playerId) => push({ kind: "playerProfile", playerId })}
            onToast={showToast}
          />
        );
      case "squadBook":
        return <SquadBookView onBack={pop} onOpenPlayer={(playerId) => push({ kind: "playerProfile", playerId })} onToast={showToast} />;
      case "teamsList":
        return (
          <TeamsListView
            onBack={pop}
            onOpenTeam={(teamId) => push({ kind: "teamProfile", teamId })}
            onEditTeam={(teamId) => push({ kind: "teamEditor", teamId })}
            onToast={showToast}
          />
        );
      case "teamEditor":
        return (
          <TeamEditorView
            teamId={current.teamId}
            onBack={pop}
            onOpenTeam={(teamId) => setStack((arr) => [...arr.slice(0, -1), { kind: "teamProfile", teamId }])}
            onToast={showToast}
          />
        );
      default:
        if (tab === "home") {
          return (
            <HomeTab
              onOpenMatch={(id) => push({ kind: "matchDetail", matchId: id })}
              onResumeScoring={(id) => push({ kind: "scoring", matchId: id })}
              onOpenPlayer={(id) => push({ kind: "playerProfile", playerId: id })}
              onOpenTeam={(id) => push({ kind: "teamProfile", teamId: id })}
              onOpenNewMatch={(mode) => push({ kind: "newMatch", mode: mode ?? "quick" })}
              onOpenSquad={() => push({ kind: "squadBook" })}
              onOpenTeams={() => push({ kind: "teamsList" })}
              onOpenStats={() => setTab("stats")}
              onRematch={handleRematch}
              onToast={showToast}
            />
          );
        }
        if (tab === "matches") {
          return (
            <MatchesTab
              onOpenMatch={(id) => push({ kind: "matchDetail", matchId: id })}
              onResumeScoring={(id) => push({ kind: "scoring", matchId: id })}
              onNewMatch={() => push({ kind: "newMatch", mode: "quick" })}
              onToast={showToast}
            />
          );
        }
        if (tab === "stats") {
          return (
            <StatsTab
              onOpenPlayer={(id) => push({ kind: "playerProfile", playerId: id })}
              onOpenTeam={(id) => push({ kind: "teamProfile", teamId: id })}
              onOpenHeadToHead={(a, b) => push({ kind: "headToHead", playerAId: a, playerBId: b })}
              onOpenSquad={() => push({ kind: "squadBook" })}
            />
          );
        }
        return <SettingsTab onToast={showToast} />;
    }
  };

  const liveCount = state.matches.filter((m) => m.status === "live").length;
  const showBottomNav = current.kind === "tab";
  const isApk = typeof window !== "undefined" && Boolean(window.AndroidBridge?.isApk?.());

  const navItems: { id: BottomTab; label: string; icon: React.ReactNode }[] = [
    { id: "home", label: "Home", icon: <HomeRoundedIcon fontSize="small" /> },
    { id: "matches", label: "Matches", icon: <SportsCricketRoundedIcon fontSize="small" /> },
    { id: "stats", label: "Stats", icon: <BarChartRoundedIcon fontSize="small" /> },
    { id: "settings", label: "Settings", icon: <SettingsRoundedIcon fontSize="small" /> },
  ];

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        width: "100%",
        maxWidth: 520,
        mx: "auto",
        bgcolor: "var(--surface)",
        color: "var(--on-surface)",
        position: "relative",
        overflowX: "hidden",
      }}
    >
      {renderScreen()}

      {/* Direct Signed APK quick-download pill (Web browser only, hidden inside installed APK) */}
      {showBottomNav && !isApk && (
        <Box
          component="a"
          href="/gully-crix.apk"
          download="gully-crix.apk"
          className="tap-scale"
          sx={{
            position: "fixed",
            bottom: 76,
            right: "max(14px, calc(50% - 244px))",
            zIndex: 29,
            display: "inline-flex",
            alignItems: "center",
            gap: 0.6,
            px: 1.6,
            py: 0.8,
            borderRadius: "999px",
            textDecoration: "none",
            bgcolor: "var(--ivory)",
            color: "var(--on-ivory)",
            fontWeight: 900,
            fontSize: "0.76rem",
            boxShadow: "0 8px 24px rgba(0,0,0,0.55)",
            border: "1px solid rgba(255,255,255,0.25)",
          }}
        >
          <AndroidRoundedIcon sx={{ fontSize: 16 }} />
          Download APK
        </Box>
      )}

      {/* GULLY CRIX 4-TAB BOTTOM NAVIGATION (Home | Matches | Stats | Settings) */}
      {showBottomNav && (
        <Box
          component="nav"
          sx={{
            position: "fixed",
            bottom: 0,
            left: "50%",
            transform: "translateX(-50%)",
            width: "100%",
            maxWidth: 520,
            zIndex: 30,
            bgcolor: "rgba(11, 20, 13, 0.96)",
            backdropFilter: "blur(14px)",
            borderTop: "1px solid var(--gully-border)",
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            pt: 1,
            pb: "max(10px, env(safe-area-inset-bottom))",
            px: 1,
          }}
        >
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <Box
                key={item.id}
                onClick={() => setTab(item.id)}
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 0.3,
                  py: 0.5,
                  cursor: "pointer",
                  position: "relative",
                }}
              >
                <Box
                  sx={{
                    px: 2.2,
                    py: 0.35,
                    borderRadius: "999px",
                    bgcolor: active ? "#15381E" : "transparent",
                    color: active ? "var(--green-bright)" : "var(--on-surface-variant)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "all 0.22s cubic-bezier(0.2,0.8,0.2,1)",
                    position: "relative",
                  }}
                >
                  {item.icon}
                  {item.id === "matches" && liveCount > 0 && (
                    <Box
                      className="live-dot"
                      sx={{
                        position: "absolute",
                        top: 1,
                        right: 8,
                        width: 7,
                        height: 7,
                        borderRadius: "50%",
                        bgcolor: "#EF4444",
                      }}
                    />
                  )}
                </Box>
                <Typography
                  sx={{
                    fontSize: "0.72rem",
                    fontWeight: active ? 800 : 600,
                    color: active ? "var(--ivory)" : "var(--on-surface-variant)",
                  }}
                >
                  {item.label}
                </Typography>
              </Box>
            );
          })}
        </Box>
      )}

      <Snackbar
        open={!!toast}
        autoHideDuration={2400}
        onClose={() => setToast(null)}
        message={toast}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        slotProps={{
          content: {
            sx: {
              bgcolor: "#152B1C",
              color: "#E8EFE9",
              fontWeight: 700,
              borderRadius: "14px",
              border: "1px solid rgba(92,224,117,0.3)",
              mt: 1,
            },
          },
        }}
      />
    </Box>
  );
}
