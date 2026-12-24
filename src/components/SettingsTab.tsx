"use client";
import { useRef, useState } from "react";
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
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";
import VpnKeyRoundedIcon from "@mui/icons-material/VpnKeyRounded";
import SportsCricketRoundedIcon from "@mui/icons-material/SportsCricketRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import VibrationRoundedIcon from "@mui/icons-material/VibrationRounded";
import PaletteRoundedIcon from "@mui/icons-material/PaletteRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import { APP_VERSION, useStore } from "@/lib/store";
import { uid, type CoinSide, type ScoringPadMode } from "@/lib/cricket";
import { CORNER_LABELS, SEEDS, type CardAnim, type ThemePreset } from "@/lib/theme";
import { exportJsonBackup } from "@/lib/share";
import { AppLogo, GreenPillButton, GullyCard, SectionHeader } from "./ui";

export default function SettingsTab({ onToast }: { onToast: (msg: string) => void }) {
  const {
    state,
    setSettings,
    setYouPlayer,
    loadSample,
    exitSample,
    clearAll,
    importState,
    setTossCheatEnabled,
    addTossCheatRule,
    updateTossCheatRule,
    removeTossCheatRule,
    resetTossCheatCounters,
  } = useStore();

  const s = state.settings;
  const fileRef = useRef<HTMLInputElement | null>(null);
  const isApk = typeof window !== "undefined" && Boolean(window.AndroidBridge?.isApk?.());

  // Secret Cheat UI state
  const [secretOpen, setSecretOpen] = useState(s.secretUnlocked || s.tossCheat.enabled || s.tossCheat.rules.length > 0);
  const [logoTaps, setLogoTaps] = useState(0);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  // New Secret Toss Cheat rule form
  const [ruleMode, setRuleMode] = useState<"saved" | "custom">(state.teams.length > 0 ? "saved" : "custom");
  const [ruleTeamId, setRuleTeamId] = useState(state.teams[0]?.id ?? "");
  const [ruleCustomName, setRuleCustomName] = useState("");
  const [ruleSide, setRuleSide] = useState<CoinSide>("heads");
  const [ruleRepeat, setRuleRepeat] = useState(3);
  const [ruleAutoDecision, setRuleAutoDecision] = useState<"ask" | "bat" | "bowl">("ask");

  const handleSecretTap = () => {
    const next = logoTaps + 1;
    setLogoTaps(next);
    if (next >= 5) {
      setSecretOpen(true);
      setSettings({ secretUnlocked: true });
      setLogoTaps(0);
      onToast("🕵️ Secret Toss Cheat unlocked!");
    } else if (next >= 2) {
      onToast(`Tap ${5 - next} more times for secret unlock`);
    }
  };

  const handleAddRule = () => {
    let teamId: string | undefined;
    let teamName = "";
    if (ruleMode === "saved") {
      const t = state.teams.find((x) => x.id === ruleTeamId);
      if (!t) {
        onToast("Select a saved team or enter a custom team name");
        return;
      }
      teamId = t.id;
      teamName = t.name;
    } else {
      teamName = ruleCustomName.trim();
      if (!teamName) {
        onToast("Enter team name (e.g. Team A or Sector 9 Strikers)");
        return;
      }
    }
    addTossCheatRule({
      teamId,
      teamName,
      side: ruleSide,
      repeat: Math.max(1, Math.min(999, ruleRepeat)),
      autoDecision: ruleAutoDecision,
      enabled: true,
    });
    setSettings({ secretUnlocked: true });
    setRuleCustomName("");
    onToast(`Secret rule added: ${teamName} gets ${ruleSide.toUpperCase()} × ${ruleRepeat}`);
  };

  const activeCheatCount = s.tossCheat.rules.filter((r) => r.enabled && r.used < r.repeat).length;
  const totalRemainingUses = s.tossCheat.rules.reduce((acc, r) => acc + (r.enabled ? Math.max(0, r.repeat - r.used) : 0), 0);

  return (
    <Box className="anim-tab" sx={{ pb: 11, pt: 1.8, px: 2 }}>
      {/* Header */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
        <Typography sx={{ fontWeight: 900, fontSize: "1.7rem", color: "var(--ivory)", letterSpacing: "-0.03em" }}>Settings</Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <AppLogo size={34} radius={9} />
        </Box>
      </Box>

      {/* ==================== 1. SECRET CHEAT IN SETTINGS (CRITICAL REQUEST!) ==================== */}
      <GullyCard
        hero
        index={0}
        sx={{
          mb: 2.2,
          border: s.tossCheat.enabled ? "1.5px solid #097A0A" : "1px solid rgba(168,85,247,0.32)",
          background: s.tossCheat.enabled
            ? "linear-gradient(145deg, rgba(20,58,30,0.92), rgba(13,29,18,0.98))"
            : "linear-gradient(145deg, rgba(32,20,48,0.75), rgba(13,29,18,0.96))",
        }}
      >
        <Box
          onClick={() => {
            setSecretOpen((v) => !v);
            if (!s.secretUnlocked) setSettings({ secretUnlocked: true });
          }}
          sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.3 }}>
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: "14px",
                bgcolor: s.tossCheat.enabled ? "rgba(34,196,75,0.2)" : "rgba(168,85,247,0.2)",
                color: s.tossCheat.enabled ? "var(--green-bright)" : "#D8B4FE",
                display: "grid",
                placeItems: "center",
              }}
            >
              {secretOpen ? <VisibilityRoundedIcon /> : <VisibilityOffRoundedIcon />}
            </Box>
            <Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Typography sx={{ fontWeight: 900, fontSize: "1.08rem", color: "var(--ivory)" }}>
                  Secret Cheat · Toss Control
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                Pre-set which team gets Heads/Tails &amp; how many times (ON / OFF)
              </Typography>
            </Box>
          </Box>
          <Box
            sx={{
              px: 1.3,
              py: 0.35,
              borderRadius: "999px",
              fontSize: "0.74rem",
              fontWeight: 900,
              bgcolor: s.tossCheat.enabled ? "var(--primary)" : "var(--sc-highest)",
              color: s.tossCheat.enabled ? "var(--on-primary)" : "var(--on-surface-variant)",
            }}
          >
            {s.tossCheat.enabled ? `ON · ${totalRemainingUses} left` : "OFF"}
          </Box>
        </Box>

        {secretOpen && (
          <Box className="anim-rise" sx={{ mt: 2.2, pt: 2, borderTop: "1px solid var(--gully-border)" }}>
            {/* MASTER ON / OFF SWITCH */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                p: 1.6,
                borderRadius: "16px",
                bgcolor: "var(--sc)",
                border: s.tossCheat.enabled ? "1.5px solid var(--primary)" : "1px solid var(--gully-border)",
                mb: 2,
              }}
            >
              <Box sx={{ pr: 1 }}>
                <Typography sx={{ fontWeight: 900, fontSize: "1rem", color: "var(--ivory)" }}>
                  Enable Secret Toss Cheat
                </Typography>
                <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                  {s.tossCheat.enabled
                    ? "ON — Next coin tosses will silently obey your team & side rules below."
                    : "OFF — Coin toss is 100% fair random. Turn ON to activate your preset rules."}
                </Typography>
              </Box>
              <Switch
                checked={s.tossCheat.enabled}
                onChange={(e) => {
                  setTossCheatEnabled(e.target.checked);
                  onToast(e.target.checked ? "🕵️ Secret Toss Cheat is now ON" : "Secret Toss Cheat turned OFF");
                }}
              />
            </Box>

            {/* ADD NEW SECRET TOSS RULE BUILDER */}
            <Box sx={{ p: 1.7, borderRadius: "18px", bgcolor: "var(--sc)", border: "1px solid var(--gully-border)", mb: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.8, mb: 1.5 }}>
                <VpnKeyRoundedIcon sx={{ color: "#D8B4FE", fontSize: 18 }} />
                <Typography sx={{ fontWeight: 800, fontSize: "0.96rem", color: "var(--ivory)" }}>
                  Pre-Set Team Toss Rule
                </Typography>
              </Box>

              {/* Source: Saved Team OR Custom Name (for Quick Match too!) */}
              <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1, mb: 1.5 }}>
                <Button
                  size="small"
                  onClick={() => setRuleMode("saved")}
                  disabled={state.teams.length === 0}
                  sx={{
                    bgcolor: ruleMode === "saved" ? "var(--ivory)" : "var(--sc-high)",
                    color: ruleMode === "saved" ? "var(--on-ivory)" : "var(--on-surface-variant)",
                    fontWeight: 800,
                  }}
                >
                  Saved Team
                </Button>
                <Button
                  size="small"
                  onClick={() => setRuleMode("custom")}
                  sx={{
                    bgcolor: ruleMode === "custom" ? "var(--ivory)" : "var(--sc-high)",
                    color: ruleMode === "custom" ? "var(--on-ivory)" : "var(--on-surface-variant)",
                    fontWeight: 800,
                  }}
                >
                  Any / Quick Team
                </Button>
              </Box>

              {ruleMode === "saved" && state.teams.length > 0 ? (
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Choose Team"
                  value={ruleTeamId}
                  onChange={(e) => setRuleTeamId(e.target.value)}
                  sx={{ mb: 1.8 }}
                >
                  {state.teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.short})
                    </option>
                  ))}
                </TextField>
              ) : (
                <TextField
                  fullWidth
                  size="small"
                  label="Team Name"
                  placeholder="e.g. Team A, Team B, Sector 9 Strikers..."
                  value={ruleCustomName}
                  onChange={(e) => setRuleCustomName(e.target.value)}
                  sx={{ mb: 1.8 }}
                />
              )}

              {/* WHICH SIDE OF TOSS: HEADS vs TAILS */}
              <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 800, display: "block", mb: 0.8 }}>
                WHICH SIDE OF TOSS DOES THIS TEAM GET?
              </Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.1, mb: 1.8 }}>
                <Button
                  onClick={() => setRuleSide("heads")}
                  sx={{
                    minHeight: 46,
                    borderRadius: "14px",
                    fontWeight: 900,
                    fontSize: "0.94rem",
                    bgcolor: ruleSide === "heads" ? "#F5C542" : "var(--sc-high)",
                    color: ruleSide === "heads" ? "#1A1000" : "var(--on-surface-variant)",
                    border: ruleSide === "heads" ? "2px solid #FEF08A" : "1px solid var(--gully-border)",
                  }}
                >
                  🪙 HEADS (H)
                </Button>
                <Button
                  onClick={() => setRuleSide("tails")}
                  sx={{
                    minHeight: 46,
                    borderRadius: "14px",
                    fontWeight: 900,
                    fontSize: "0.94rem",
                    bgcolor: ruleSide === "tails" ? "#CBD5E1" : "var(--sc-high)",
                    color: ruleSide === "tails" ? "#0F172A" : "var(--on-surface-variant)",
                    border: ruleSide === "tails" ? "2px solid #FFFFFF" : "1px solid var(--gully-border)",
                  }}
                >
                  🪙 TAILS (T)
                </Button>
              </Box>

              {/* HOW MANY TIMES */}
              <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 800, display: "block", mb: 0.8 }}>
                HOW MANY TIMES TO APPLY TO THIS TEAM?
              </Typography>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.2 }}>
                <Button
                  onClick={() => setRuleRepeat((n) => Math.max(1, n - 1))}
                  sx={{ minWidth: 44, minHeight: 44, bgcolor: "var(--sc-high)", color: "var(--ivory)", fontWeight: 900, fontSize: "1.2rem" }}
                >
                  -
                </Button>
                <TextField
                  type="number"
                  size="small"
                  value={ruleRepeat}
                  onChange={(e) => setRuleRepeat(Math.max(1, Math.min(999, Number(e.target.value) || 1)))}
                  slotProps={{ htmlInput: { min: 1, max: 999, style: { textAlign: "center", fontWeight: 900, fontSize: "1.1rem" } } }}
                  sx={{ width: 92 }}
                />
                <Button
                  onClick={() => setRuleRepeat((n) => Math.min(999, n + 1))}
                  sx={{ minWidth: 44, minHeight: 44, bgcolor: "var(--sc-high)", color: "var(--ivory)", fontWeight: 900, fontSize: "1.2rem" }}
                >
                  +
                </Button>
                <Box sx={{ display: "flex", gap: 0.6, flexWrap: "wrap", flex: 1 }}>
                  {[1, 2, 3, 5, 10].map((n) => (
                    <Box
                      key={n}
                      onClick={() => setRuleRepeat(n)}
                      sx={{
                        px: 1.1,
                        py: 0.6,
                        borderRadius: "10px",
                        cursor: "pointer",
                        fontWeight: 800,
                        fontSize: "0.8rem",
                        bgcolor: ruleRepeat === n ? "var(--primary)" : "var(--sc-high)",
                        color: ruleRepeat === n ? "var(--on-primary)" : "var(--on-surface-variant)",
                      }}
                    >
                      {n}×
                    </Box>
                  ))}
                </Box>
              </Box>

              {/* Optional Auto Bat/Bowl */}
              <Box sx={{ display: "flex", gap: 0.8, mb: 1.8, flexWrap: "wrap" }}>
                {(
                  [
                    ["ask", "Ask Bat / Bowl"],
                    ["bat", "Always Bat First"],
                    ["bowl", "Always Bowl First"],
                  ] as ["ask" | "bat" | "bowl", string][]
                ).map(([k, lbl]) => (
                  <Box
                    key={k}
                    onClick={() => setRuleAutoDecision(k)}
                    sx={{
                      px: 1.3,
                      py: 0.55,
                      borderRadius: "999px",
                      cursor: "pointer",
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      bgcolor: ruleAutoDecision === k ? "#2E1E47" : "var(--sc-high)",
                      color: ruleAutoDecision === k ? "#E9D5FF" : "var(--on-surface-variant)",
                    }}
                  >
                    {lbl}
                  </Box>
                ))}
              </Box>

              <GreenPillButton fullWidth onClick={handleAddRule} startIcon={<AddRoundedIcon />}>
                Add Secret Toss Rule ({ruleSide.toUpperCase()} × {ruleRepeat})
              </GreenPillButton>
            </Box>

            {/* CONFIGURED RULES LIST */}
            {s.tossCheat.rules.length > 0 ? (
              <Box sx={{ mb: 1.8 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.2 }}>
                  <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 800, letterSpacing: "0.04em" }}>
                    PRE-SET RULES ({s.tossCheat.rules.length})
                  </Typography>
                  <Button
                    size="small"
                    onClick={() => {
                      resetTossCheatCounters();
                      onToast("All toss cheat counters reset to full!");
                    }}
                    startIcon={<RestartAltRoundedIcon sx={{ fontSize: "0.95rem !important" }} />}
                    sx={{ color: "var(--green-bright)", fontSize: "0.75rem", fontWeight: 700 }}
                  >
                    Reset Counts
                  </Button>
                </Box>

                {s.tossCheat.rules.map((r) => {
                  const remaining = Math.max(0, r.repeat - r.used);
                  const pct = r.repeat > 0 ? Math.round((remaining / r.repeat) * 100) : 0;
                  const isHeads = r.side === "heads";
                  return (
                    <Box
                      key={r.id}
                      sx={{
                        p: 1.4,
                        borderRadius: "16px",
                        bgcolor: "var(--sc)",
                        border: `1px solid ${r.enabled && remaining > 0 ? "rgba(9,122,10,0.45)" : "var(--gully-border)"}`,
                        mb: 1.1,
                        opacity: r.enabled ? 1 : 0.6,
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 0.8, flexWrap: "wrap" }}>
                            <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>{r.teamName}</Typography>
                            <Box
                              sx={{
                                px: 1,
                                py: 0.15,
                                borderRadius: "999px",
                                fontSize: "0.7rem",
                                fontWeight: 900,
                                bgcolor: isHeads ? "rgba(245,197,66,0.2)" : "rgba(203,213,225,0.2)",
                                color: isHeads ? "#F5C542" : "#E2E8F0",
                              }}
                            >
                              GETS {r.side.toUpperCase()}
                            </Box>
                          </Box>
                          <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", display: "block", mt: 0.3 }}>
                            Opponent gets {isHeads ? "TAILS" : "HEADS"} · Used {r.used}/{r.repeat} ·{" "}
                            <Box component="span" sx={{ color: remaining > 0 ? "var(--green-bright)" : "#EF5350", fontWeight: 800 }}>
                              {remaining} time{remaining === 1 ? "" : "s"} left
                            </Box>
                            {r.autoDecision && r.autoDecision !== "ask" ? ` · Auto ${r.autoDecision}` : ""}
                          </Typography>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.4 }}>
                          <Switch
                            size="small"
                            checked={r.enabled}
                            onChange={(e) => updateTossCheatRule(r.id, { enabled: e.target.checked })}
                          />
                          <IconButton
                            size="small"
                            onClick={() => updateTossCheatRule(r.id, { used: 0 })}
                            title="Reset counter"
                            sx={{ color: "var(--on-surface-variant)" }}
                          >
                            <RestartAltRoundedIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" onClick={() => removeTossCheatRule(r.id)} sx={{ color: "#EF5350" }}>
                            <DeleteOutlineRoundedIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      </Box>

                      {/* Remaining progress bar + quick +/- repeat adjust */}
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, mt: 1.1 }}>
                        <Box sx={{ flex: 1, height: 5, borderRadius: 999, bgcolor: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                          <Box sx={{ height: "100%", width: `${pct}%`, bgcolor: remaining > 0 ? "var(--primary)" : "#EF5350", borderRadius: 999 }} />
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                          <Button
                            size="small"
                            onClick={() => updateTossCheatRule(r.id, { repeat: Math.max(1, r.repeat - 1) })}
                            sx={{ minWidth: 28, height: 26, p: 0, bgcolor: "var(--sc-high)", color: "var(--ivory)" }}
                          >
                            -
                          </Button>
                          <Typography variant="caption" sx={{ fontWeight: 800, color: "var(--ivory)", minWidth: 26, textAlign: "center" }}>
                            {r.repeat}×
                          </Typography>
                          <Button
                            size="small"
                            onClick={() => updateTossCheatRule(r.id, { repeat: Math.min(999, r.repeat + 1) })}
                            sx={{ minWidth: 28, height: 26, p: 0, bgcolor: "var(--sc-high)", color: "var(--ivory)" }}
                          >
                            +
                          </Button>
                        </Box>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            ) : (
              state.teams.length >= 2 && (
                <Button
                  fullWidth
                  size="small"
                  onClick={() => {
                    addTossCheatRule({ teamId: state.teams[0].id, teamName: state.teams[0].name, side: "heads", repeat: 5, autoDecision: "ask", enabled: true });
                    addTossCheatRule({ teamId: state.teams[1].id, teamName: state.teams[1].name, side: "tails", repeat: 3, autoDecision: "ask", enabled: true });
                    setTossCheatEnabled(true);
                    onToast("Quick demo rules added & enabled!");
                  }}
                  sx={{ mb: 1.6, bgcolor: "var(--sc-high)", color: "#D8B4FE", fontWeight: 700 }}
                >
                  ⚡ Quick Setup for {state.teams[0].short} &amp; {state.teams[1].short}
                </Button>
              )
            )}

            {/* Live Secret Status Summary */}
            <Box sx={{ p: 1.4, borderRadius: "14px", bgcolor: "rgba(0,0,0,0.3)", border: "1px solid var(--gully-border)" }}>
              <Typography variant="caption" sx={{ color: s.tossCheat.enabled ? "var(--green-bright)" : "var(--on-surface-variant)", fontWeight: 800 }}>
                STATUS:{" "}
                {s.tossCheat.enabled
                  ? activeCheatCount > 0
                    ? `ACTIVE — ${activeCheatCount} team rule${activeCheatCount === 1 ? "" : "s"} armed (${totalRemainingUses} total tosses remaining).`
                    : "ON, but all preset rules are used up or empty. Add a rule above!"
                  : "OFF — Toss is completely fair and random."}
              </Typography>
            </Box>
          </Box>
        )}
      </GullyCard>

      {/* ==================== 2. DIRECT ANDROID APK DOWNLOAD CARD ==================== */}
      <SectionHeader title="Android App & Direct APK" />
      <GullyCard hero index={1} sx={{ mb: 2.2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.6, mb: 1.8 }}>
          <Box onClick={handleSecretTap} sx={{ cursor: "pointer" }} title="Gully Crix App Icon">
            <AppLogo size={58} radius={16} glow />
          </Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography sx={{ fontWeight: 900, fontSize: "1.15rem", color: "var(--ivory)" }}>Gully Crix Android APK</Typography>
            <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", display: "block" }}>
              v{APP_VERSION} · Offline WebView APK · Signed (v1+v2+v3)
            </Typography>
            <Typography variant="caption" sx={{ color: "var(--green-bright)", fontWeight: 700 }}>
              Package: com.cricketscorer.app
            </Typography>
          </Box>
        </Box>

        {isApk ? (
          <Box
            sx={{
              p: 1.5,
              borderRadius: "14px",
              bgcolor: "rgba(34,196,75,0.14)",
              border: "1px solid rgba(92,224,117,0.32)",
              textAlign: "center",
            }}
          >
            <Typography variant="body2" sx={{ color: "var(--green-bright)", fontWeight: 800 }}>
              ✓ Running natively inside installed Gully Crix Android APK (100% Offline)
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.2 }}>
            <Button
              component="a"
              href="/gully-crix.apk"
              download="gully-crix.apk"
              startIcon={<DownloadRoundedIcon />}
              sx={{
                bgcolor: "var(--primary)",
                color: "var(--on-primary)",
                fontWeight: 900,
                borderRadius: "999px",
                minHeight: 46,
              }}
            >
              Download APK
            </Button>
            <Button
              component="a"
              href="/cricket-scorer.apk"
              download="cricket-scorer.apk"
              startIcon={<DownloadRoundedIcon />}
              sx={{
                bgcolor: "var(--sc-high)",
                color: "var(--ivory)",
                fontWeight: 800,
                borderRadius: "999px",
                minHeight: 46,
                border: "1px solid var(--gully-border)",
              }}
            >
              Mirror APK
            </Button>
          </Box>
        )}
      </GullyCard>

      {/* ==================== 3. SCORING PREFERENCES ==================== */}
      <SectionHeader title="Scoring Preferences" />
      <GullyCard index={2} sx={{ mb: 2 }}>
        {/* Confirm vs One-Tap Pad */}
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.8 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
            <SportsCricketRoundedIcon sx={{ color: "var(--green-bright)" }} />
            <Box>
              <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>Scoring Pad Mode</Typography>
              <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                One-Tap (instant) vs Confirm (Next Ball button)
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: "flex", bgcolor: "var(--sc-high)", borderRadius: "999px", p: 0.4 }}>
            {(
              [
                ["onetap", "One-Tap"],
                ["confirm", "Confirm"],
              ] as [ScoringPadMode, string][]
            ).map(([k, lbl]) => (
              <Box
                key={k}
                onClick={() => setSettings({ scoringPadMode: k })}
                sx={{
                  px: 1.3,
                  py: 0.5,
                  borderRadius: "999px",
                  cursor: "pointer",
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  bgcolor: s.scoringPadMode === k ? "var(--primary)" : "transparent",
                  color: s.scoringPadMode === k ? "var(--on-primary)" : "var(--on-surface-variant)",
                }}
              >
                {lbl}
              </Box>
            ))}
          </Box>
        </Box>

        {/* Default overs */}
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.8 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
            <TuneRoundedIcon sx={{ color: "#60A5FA" }} />
            <Box>
              <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>Default Match Overs</Typography>
              <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
                Pre-selected when starting a new match
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: "flex", gap: 0.6 }}>
            {[5, 6, 10, 20].map((ov) => (
              <Box
                key={ov}
                onClick={() => setSettings({ defaultOvers: ov })}
                sx={{
                  px: 1.2,
                  py: 0.5,
                  borderRadius: "10px",
                  cursor: "pointer",
                  fontWeight: 800,
                  fontSize: "0.82rem",
                  bgcolor: s.defaultOvers === ov ? "var(--primary)" : "var(--sc-high)",
                  color: s.defaultOvers === ov ? "var(--on-primary)" : "var(--ivory)",
                }}
              >
                {ov}
              </Box>
            ))}
          </Box>
        </Box>

        <SettingToggleRow
          icon={<VibrationRoundedIcon sx={{ color: "#F59E0B" }} />}
          title="Haptic Vibration"
          subtitle="Feel crisp ticks on boundaries & wickets"
          checked={s.vibrate}
          onChange={(v) => setSettings({ vibrate: v })}
        />
        <SettingToggleRow
          icon={<VolumeUpRoundedIcon sx={{ color: "#C084FC" }} />}
          title="Boundary & Wicket Sounds"
          subtitle="Arcade chime on 4, 6 and Wicket"
          checked={s.soundEnabled}
          onChange={(v) => setSettings({ soundEnabled: v })}
        />
        <SettingToggleRow
          icon={<SportsCricketRoundedIcon sx={{ color: "#4ADE80" }} />}
          title="Auto Strike Rotation"
          subtitle="Swap strike on odd runs & end of over"
          checked={s.autoStrikeRotate}
          onChange={(v) => setSettings({ autoStrikeRotate: v })}
        />

        {/* Set "YOU" player */}
        {state.squadPlayers.length > 0 && (
          <Box sx={{ mt: 1.6, pt: 1.6, borderTop: "1px solid var(--gully-border)" }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Your Profile (Shown on Home 'Your stats' card)"
              value={s.youPlayerId ?? ""}
              onChange={(e) => setYouPlayer(e.target.value || null)}
            >
              <option value="">None</option>
              {state.squadPlayers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </TextField>
          </Box>
        )}
      </GullyCard>

      {/* ==================== 4. THEME & DESIGN ANIMATION STUDIO ==================== */}
      <SectionHeader title="Appearance & Animations" />
      <GullyCard index={3} sx={{ mb: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.4 }}>
          <PaletteRoundedIcon sx={{ color: "var(--green-bright)" }} />
          <Typography sx={{ fontWeight: 800, color: "var(--ivory)" }}>Theme Preset</Typography>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1, mb: 2 }}>
          {(
            [
              ["gully", "Gully Forest", "#070C08", "#097A0A"],
              ["oled", "Pitch OLED", "#000000", "#4ADE80"],
              ["emerald", "Emerald", "#040C09", "#10B981"],
              ["crimson", "Crimson", "#0C0606", "#EF4444"],
              ["light", "Daylight", "#F1F5F2", "#15803D"],
            ] as [ThemePreset, string, string, string][]
          ).map(([id, label, bg, dot]) => (
            <Box
              key={id}
              onClick={() => setSettings({ themePreset: id, themeMode: id === "light" ? "light" : "dark" })}
              sx={{
                p: 1.2,
                borderRadius: "14px",
                cursor: "pointer",
                bgcolor: bg,
                border: s.themePreset === id ? "2px solid var(--primary)" : "1px solid var(--gully-border)",
                display: "flex",
                alignItems: "center",
                gap: 0.8,
              }}
            >
              <Box sx={{ width: 14, height: 14, borderRadius: "50%", bgcolor: dot, flexShrink: 0 }} />
              <Typography sx={{ fontWeight: 700, fontSize: "0.78rem", color: id === "light" ? "#0A140C" : "#E8EFE9" }}>{label}</Typography>
            </Box>
          ))}
        </Box>

        <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 700, display: "block", mb: 1 }}>
          Accent Green / Seed Color
        </Typography>
        <Box sx={{ display: "flex", gap: 1, mb: 2, flexWrap: "wrap" }}>
          {SEEDS.map((c) => (
            <Box
              key={c}
              onClick={() => setSettings({ seed: c })}
              sx={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                bgcolor: c,
                cursor: "pointer",
                border: s.seed === c ? "3px solid #FFFFFF" : "2px solid rgba(255,255,255,0.15)",
              }}
            />
          ))}
        </Box>

        <Typography variant="caption" sx={{ color: "var(--on-surface-variant)", fontWeight: 700, display: "block", mb: 1 }}>
          Card Entrance Animation
        </Typography>
        <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap", mb: 1.6 }}>
          {(
            [
              ["rise", "Smooth Rise"],
              ["pop", "Spring Pop"],
              ["slide", "Slide In"],
              ["float", "Float Hover"],
              ["none", "Instant"],
            ] as [CardAnim, string][]
          ).map(([k, lbl]) => (
            <Box
              key={k}
              onClick={() => setSettings({ cardAnim: k })}
              sx={{
                px: 1.3,
                py: 0.6,
                borderRadius: "999px",
                cursor: "pointer",
                fontSize: "0.8rem",
                fontWeight: 700,
                bgcolor: s.cardAnim === k ? "var(--ivory)" : "var(--sc-high)",
                color: s.cardAnim === k ? "var(--on-ivory)" : "var(--on-surface-variant)",
              }}
            >
              {lbl}
            </Box>
          ))}
        </Box>

        <SettingToggleRow
          icon={<PaletteRoundedIcon sx={{ color: "#4ADE80" }} />}
          title="Pure Black Canvas (OLED)"
          subtitle="True #000000 background in dark mode"
          checked={s.justBlack}
          onChange={(v) => setSettings({ justBlack: v })}
        />
      </GullyCard>

      {/* ==================== 5. DATA & SAMPLE DATASET ==================== */}
      <SectionHeader title="Data & Backup" />
      <GullyCard index={4}>
        <Typography variant="body2" sx={{ color: "var(--on-surface-variant)", mb: 1.6 }}>
          Gully Crix works 100% offline. Your matches, teams, Squad Book, and Secret Toss Cheat rules stay saved on this device.
        </Typography>

        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.1, mb: 1.2 }}>
          {!state.sampleActive ? (
            <Button
              onClick={() => {
                loadSample();
                onToast("Gully Crix sample dataset loaded!");
              }}
              sx={{ bgcolor: "var(--primary)", color: "var(--on-primary)", fontWeight: 800 }}
            >
              Load Demo Data
            </Button>
          ) : (
            <Button
              onClick={() => {
                exitSample();
                onToast("Sample matches cleared");
              }}
              sx={{ bgcolor: "var(--sc-high)", color: "var(--ivory)", fontWeight: 700 }}
            >
              Clear Demo Data
            </Button>
          )}

          <Button
            onClick={() => {
              exportJsonBackup(state);
              onToast("JSON backup exported!");
            }}
            sx={{ bgcolor: "var(--sc-high)", color: "var(--ivory)", fontWeight: 700 }}
          >
            Export Backup
          </Button>

          <Button
            onClick={() => fileRef.current?.click()}
            sx={{ bgcolor: "var(--sc-high)", color: "var(--ivory)", fontWeight: 700 }}
          >
            Import Backup
          </Button>

          <Button
            onClick={() => setClearConfirmOpen(true)}
            sx={{ bgcolor: "rgba(220,38,38,0.16)", color: "#F87171", fontWeight: 800 }}
          >
            Reset All Data
          </Button>
        </Box>

        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const text = await f.text();
              importState(JSON.parse(text));
              onToast("Backup imported successfully!");
            } catch {
              onToast("Invalid backup file");
            }
            e.target.value = "";
          }}
        />

        <Typography
          variant="caption"
          onClick={handleSecretTap}
          sx={{ display: "block", textAlign: "center", color: "var(--on-surface-variant)", mt: 2, cursor: "pointer" }}
        >
          Gully Crix v{APP_VERSION} · Made for Gully Cricket Lovers 🏏
        </Typography>
      </GullyCard>

      {/* Confirm Clear Dialog */}
      <Dialog open={clearConfirmOpen} onClose={() => setClearConfirmOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ color: "var(--ivory)", fontWeight: 800 }}>Reset all matches &amp; teams?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: "var(--on-surface-variant)" }}>
            This clears saved teams and matches while keeping your Settings &amp; Secret Toss Cheat rules intact.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setClearConfirmOpen(false)} sx={{ color: "var(--on-surface-variant)" }}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              clearAll();
              setClearConfirmOpen(false);
              onToast("All match & team data cleared");
            }}
            sx={{ bgcolor: "#DC2626", color: "#FFF", fontWeight: 800 }}
          >
            Reset
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function SettingToggleRow({
  icon,
  title,
  subtitle,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", py: 1.1, borderTop: "1px solid var(--gully-border)" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.3 }}>
        {icon}
        <Box>
          <Typography sx={{ fontWeight: 700, color: "var(--ivory)", fontSize: "0.94rem" }}>{title}</Typography>
          <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
            {subtitle}
          </Typography>
        </Box>
      </Box>
      <Switch checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </Box>
  );
}

void uid;
void CORNER_LABELS;
