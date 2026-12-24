"use client";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Button, { type ButtonProps } from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import Image from "next/image";
import { initialsOf, type Ball } from "@/lib/cricket";
import { TIER_COLORS, type AchievementBadge } from "@/lib/analytics";

/* ---------- App Logo (User's exact uploaded cricket stumps emblem!) ---------- */
export function AppLogo({ size = 40, radius = 11, glow = false }: { size?: number; radius?: number; glow?: boolean }) {
  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: `${radius}px`,
        overflow: "hidden",
        flexShrink: 0,
        position: "relative",
        border: "1.5px solid rgba(255,255,255,0.16)",
        boxShadow: glow ? "0 0 18px rgba(9,122,10,0.45)" : "0 4px 14px rgba(0,0,0,0.4)",
        bgcolor: "#241E20",
      }}
    >
      <Image src="/icons/icon-192.png" alt="Gully Crix" width={size} height={size} style={{ objectFit: "cover", display: "block" }} />
    </Box>
  );
}

/* ---------- Gully Crix Card ---------- */
export function GullyCard({
  children,
  sx,
  onClick,
  hero = false,
  index = 0,
  className = "",
  watermark = false,
  style,
}: {
  children: ReactNode;
  sx?: object;
  onClick?: () => void;
  hero?: boolean;
  index?: number;
  className?: string;
  watermark?: boolean;
  style?: CSSProperties;
}) {
  return (
    <Paper
      elevation={0}
      onClick={onClick}
      className={`anim-stagger ${className}`}
      style={{ "--i": index, ...style } as CSSProperties}
      sx={{
        position: "relative",
        overflow: "hidden",
        borderRadius: "22px",
        p: 2.2,
        bgcolor: hero ? "var(--gully-card)" : "var(--sc)",
        border: "1px solid var(--gully-border)",
        cursor: onClick ? "pointer" : "default",
        transition: "transform 0.22s cubic-bezier(0.2,0.8,0.2,1), border-color 0.2s ease, background-color 0.2s ease",
        "&:hover": onClick ? { borderColor: "rgba(92,224,117,0.28)" } : undefined,
        "&:active": onClick ? { transform: "scale(0.985)" } : undefined,
        ...sx,
      }}
    >
      {watermark && <BatWatermark />}
      <Box sx={{ position: "relative", zIndex: 1 }}>{children}</Box>
    </Paper>
  );
}

/* ---------- Subtle Diagonal Cricket Bat Watermark (Screenshot 152350) ---------- */
export function BatWatermark({ opacity = 0.055 }: { opacity?: number }) {
  return (
    <Box
      aria-hidden
      sx={{
        position: "absolute",
        right: -8,
        bottom: -14,
        width: 118,
        height: 118,
        opacity,
        pointerEvents: "none",
        transform: "rotate(32deg)",
        color: "#E8EFE9",
      }}
    >
      <svg viewBox="0 0 120 120" fill="currentColor" width="118" height="118">
        <rect x="53" y="4" width="14" height="30" rx="6" />
        <rect x="40" y="28" width="40" height="86" rx="14" />
      </svg>
    </Box>
  );
}

/* ---------- Team Short Code Badge (LRR / S9S) ---------- */
export function TeamBadge({
  code,
  color,
  size = 46,
  fontSize,
}: {
  code: string;
  color: string;
  size?: number;
  fontSize?: number;
}) {
  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: `${Math.max(8, Math.round(size * 0.28))}px`,
        bgcolor: color || "#1976D2",
        color: "#FFFFFF",
        display: "grid",
        placeItems: "center",
        fontWeight: 800,
        fontSize: fontSize ?? Math.round(size * 0.34),
        letterSpacing: "-0.02em",
        flexShrink: 0,
        boxShadow: "0 3px 10px rgba(0,0,0,0.28)",
      }}
    >
      {code.toUpperCase().slice(0, 3)}
    </Box>
  );
}

/* ---------- Player Avatar (AA) with optional YOU badge ---------- */
export function PlayerAvatar({
  name,
  size = 50,
  you = false,
  color,
}: {
  name: string;
  size?: number;
  you?: boolean;
  color?: string;
}) {
  return (
    <Box sx={{ position: "relative", display: "inline-flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
      <Box
        sx={{
          width: size,
          height: size,
          borderRadius: "50%",
          bgcolor: color ? `${color}28` : "rgba(92,224,117,0.14)",
          border: "1.5px solid rgba(92,224,117,0.18)",
          display: "grid",
          placeItems: "center",
          fontWeight: 800,
          fontSize: Math.round(size * 0.36),
          letterSpacing: "-0.02em",
        }}
      >
        {initialsOf(name)}
      </Box>
      {you && (
        <Box
          sx={{
            mt: -0.7,
            px: 0.9,
            py: 0.12,
            borderRadius: "999px",
            bgcolor: "var(--ivory)",
            color: "var(--on-ivory)",
            fontWeight: 800,
            fontSize: "0.62rem",
            letterSpacing: "0.04em",
            zIndex: 2,
          }}
        >
          YOU
        </Box>
      )}
    </Box>
  );
}

/* ---------- Gully Crix Pill Buttons (Ivory Share + Vibrant Green Rematch) ---------- */
export function IvoryPillButton({ children, sx, ...rest }: ButtonProps) {
  return (
    <Button
      {...rest}
      sx={{
        bgcolor: "var(--ivory)",
        color: "var(--on-ivory)",
        fontWeight: 800,
        fontSize: "0.94rem",
        minHeight: 46,
        borderRadius: "999px",
        px: 2.5,
        textTransform: "none",
        "&:hover": { bgcolor: "#D8E3DA" },
        "&:active": { transform: "scale(0.97)" },
        ...sx,
      }}
    >
      {children}
    </Button>
  );
}

export function GreenPillButton({ children, sx, ...rest }: ButtonProps) {
  return (
    <Button
      {...rest}
      sx={{
        bgcolor: "var(--primary)",
        color: "var(--on-primary)",
        fontWeight: 800,
        fontSize: "0.94rem",
        minHeight: 46,
        borderRadius: "999px",
        px: 2.5,
        textTransform: "none",
        "&:hover": { bgcolor: "var(--green-bright)" },
        "&:active": { transform: "scale(0.97)" },
        ...sx,
      }}
    >
      {children}
    </Button>
  );
}

/* ---------- Screen Top Bar (Screenshots 153356, 153516, 153858) ---------- */
export function GullyHeader({
  title,
  onBack,
  right,
  subtitle,
}: {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
  subtitle?: string;
}) {
  return (
    <Box
      className="anim-rise"
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1,
        pt: 1.5,
        pb: 1.5,
        position: "sticky",
        top: 0,
        zIndex: 10,
        bgcolor: "var(--surface)",
        borderBottom: "1px solid var(--gully-border)",
        mx: -2,
        px: 2,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
        {onBack && (
          <IconButton
            onClick={onBack}
            size="small"
            aria-label="Back"
            sx={{ color: "var(--ivory)", bgcolor: "var(--sc)", border: "1px solid var(--gully-border)" }}
          >
            <ArrowBackRoundedIcon fontSize="small" />
          </IconButton>
        )}
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" noWrap sx={{ fontWeight: 800, lineHeight: 1.2, color: "var(--ivory)" }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="caption" noWrap sx={{ color: "var(--on-surface-variant)", display: "block" }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>
      {right && <Box sx={{ display: "flex", alignItems: "center", gap: 0.8, flexShrink: 0 }}>{right}</Box>}
    </Box>
  );
}

/* ---------- Section Header with optional action ---------- */
export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", mt: 2.5, mb: 1.1, px: 0.3 }}>
      <Box>
        <Typography sx={{ fontWeight: 800, fontSize: "1.12rem", color: "var(--ivory)", letterSpacing: "-0.02em" }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="caption" sx={{ color: "var(--on-surface-variant)" }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actionLabel && onAction && (
        <Button
          size="small"
          onClick={onAction}
          endIcon={<ChevronRightRoundedIcon />}
          sx={{ color: "var(--green-bright)", fontWeight: 700, minWidth: 0, px: 1 }}
        >
          {actionLabel}
        </Button>
      )}
    </Box>
  );
}

/* ---------- Ball Circle (Screenshots 152840 & 153356) ---------- */
export function BallCircle({
  label,
  variant = "normal",
  size = 36,
}: {
  label: string;
  variant?: "dot" | "run" | "four" | "six" | "wicket" | "extra" | "normal";
  size?: number;
}) {
  let bg = "#1A2A1E";
  let color = "#E8EFE9";
  let border = "1.5px solid rgba(255,255,255,0.08)";
  if (variant === "dot") {
    bg = "transparent";
    border = "1.5px solid rgba(255,255,255,0.22)";
    color = "#B7C6BC";
  } else if (variant === "four") {
    bg = "#097A0A";
    color = "#041006";
    border = "none";
  } else if (variant === "six") {
    bg = "#9333EA";
    color = "#FFFFFF";
    border = "none";
  } else if (variant === "wicket") {
    bg = "#DC2626";
    color = "#FFFFFF";
    border = "none";
  } else if (variant === "extra") {
    bg = "#E58E26";
    color = "#140C00";
    border = "none";
  } else if (variant === "run") {
    bg = "#243A2B";
    color = "#E8EFE9";
  }
  return (
    <Box
      className="anim-pop"
      sx={{
        width: size,
        height: size,
        borderRadius: "50%",
        bgcolor: bg,
        color,
        border,
        display: "grid",
        placeItems: "center",
        fontWeight: 800,
        fontSize: size >= 36 ? "0.9rem" : "0.78rem",
        flexShrink: 0,
      }}
    >
      {label}
    </Box>
  );
}

export function ballDisplay(b: Ball): { label: string; variant: "dot" | "run" | "four" | "six" | "wicket" | "extra" } {
  if (b.wicket && b.wicket.type !== "retired hurt") return { label: "W", variant: "wicket" };
  if (b.extra === "wd") return { label: b.runs ? `${b.runs}Wd` : "Wd", variant: "extra" };
  if (b.extra === "nb") return { label: b.runs ? `${b.runs}Nb` : "Nb", variant: "extra" };
  if (b.extra === "b") return { label: `${b.extraRuns}B`, variant: "extra" };
  if (b.extra === "lb") return { label: `${b.extraRuns}Lb`, variant: "extra" };
  const tot = b.runs + (b.overthrow ?? 0);
  if (tot === 0) return { label: "0", variant: "dot" };
  if (b.runs === 4) return { label: "4", variant: "four" };
  if (b.runs === 6) return { label: "6", variant: "six" };
  return { label: String(tot), variant: "run" };
}

/* ---------- Illustrated Hexagon / Shield Achievement Badge (Screenshot 153927) ---------- */
export function AchievementBadgeTile({
  badge,
  onClick,
}: {
  badge: AchievementBadge;
  onClick?: () => void;
}) {
  const tc = TIER_COLORS[badge.tier];
  const shapePath =
    badge.kind === "hex"
      ? "M40 4 L72 22 L72 58 L40 76 L8 58 L8 22 Z"
      : "M40 4 L74 16 L70 52 Q58 70 40 76 Q22 70 10 52 L6 16 Z";

  return (
    <Box
      onClick={onClick}
      sx={{
        p: 1.4,
        borderRadius: "18px",
        bgcolor: "var(--sc-high)",
        border: "1px solid var(--gully-border)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        cursor: onClick ? "pointer" : "default",
        transition: "transform 0.2s ease",
        "&:hover": onClick ? { transform: "translateY(-2px)" } : undefined,
      }}
    >
      <Box className={badge.tier === "Gold" || badge.tier === "Diamond" ? "badge-glow" : ""} sx={{ position: "relative", width: 74, height: 78 }}>
        <svg viewBox="0 0 80 80" width="74" height="78">
          <defs>
            <linearGradient id={`bg-${badge.id}-${badge.tier}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={tc.stroke} stopOpacity="0.9" />
              <stop offset="100%" stopColor={tc.fill} stopOpacity="0.95" />
            </linearGradient>
          </defs>
          <path d={shapePath} fill={`url(#bg-${badge.id}-${badge.tier})`} stroke={tc.stroke} strokeWidth="2.6" />
          <path d={shapePath} fill={tc.fill} fillOpacity="0.62" transform="translate(8 9) scale(0.8)" />
          <text x="40" y="45" textAnchor="middle" fontSize="24">
            {badge.icon}
          </text>
        </svg>
        <Box
          sx={{
            position: "absolute",
            bottom: -2,
            left: "50%",
            transform: "translateX(-50%)",
            px: 0.9,
            py: 0.1,
            borderRadius: "999px",
            bgcolor: tc.fill,
            border: `1px solid ${tc.stroke}`,
            color: tc.text,
            fontSize: "0.62rem",
            fontWeight: 800,
            letterSpacing: "0.03em",
          }}
        >
          {badge.tier}
        </Box>
      </Box>
      <Typography sx={{ mt: 1, fontWeight: 800, fontSize: "0.88rem", color: "var(--ivory)" }}>{badge.name}</Typography>
      <Typography sx={{ fontSize: "0.72rem", color: "var(--on-surface-variant)", mt: 0.2, lineHeight: 1.3 }}>
        {badge.earnedDetail}
      </Typography>
    </Box>
  );
}

/* ---------- Swipeable Match Row (Screenshot 152503: Swipe left for Share + Delete!) ---------- */
export function SwipeableMatchRow({
  children,
  onTap,
  onShare,
  onDelete,
}: {
  children: ReactNode;
  onTap: () => void;
  onShare: () => void;
  onDelete: () => void;
}) {
  const [offset, setOffset] = useState(0);
  const startX = useRef<number | null>(null);
  const dragged = useRef(false);

  const handlePointerDown = (e: React.PointerEvent) => {
    startX.current = e.clientX;
    dragged.current = false;
  };
  const handlePointerMove = (e: React.PointerEvent) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    if (Math.abs(dx) > 8) dragged.current = true;
    if (dx < 0) setOffset(Math.max(-136, dx + (offset < -20 ? -136 : 0)));
    else if (offset < 0) setOffset(Math.min(0, -136 + dx));
  };
  const handlePointerUp = () => {
    if (startX.current === null) return;
    setOffset((cur) => (cur < -48 ? -136 : 0));
    startX.current = null;
  };

  return (
    <Box sx={{ position: "relative", overflow: "hidden", borderRadius: "20px", mb: 1.4, touchAction: "pan-y" }}>
      {/* Behind actions: green Share + red Delete */}
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "stretch",
          gap: 0.5,
          borderRadius: "20px",
          overflow: "hidden",
        }}
      >
        <Box
          onClick={(e) => {
            e.stopPropagation();
            setOffset(0);
            onShare();
          }}
          sx={{
            width: 68,
            bgcolor: "#097A0A",
            color: "#051307",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 0.3,
            cursor: "pointer",
            fontWeight: 800,
            fontSize: "0.72rem",
          }}
        >
          <ShareRoundedIcon fontSize="small" />
          Share
        </Box>
        <Box
          onClick={(e) => {
            e.stopPropagation();
            setOffset(0);
            onDelete();
          }}
          sx={{
            width: 68,
            bgcolor: "#DC2626",
            color: "#FFFFFF",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 0.3,
            cursor: "pointer",
            fontWeight: 800,
            fontSize: "0.72rem",
          }}
        >
          <DeleteOutlineRoundedIcon fontSize="small" />
          Delete
        </Box>
      </Box>

      {/* Foreground swipeable surface */}
      <Box
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={() => {
          if (dragged.current) return;
          if (offset < -10) {
            setOffset(0);
            return;
          }
          onTap();
        }}
        sx={{
          transform: `translateX(${offset}px)`,
          transition: startX.current === null ? "transform 0.24s cubic-bezier(0.2,0.8,0.2,1)" : "none",
          bgcolor: "var(--sc)",
          border: "1px solid var(--gully-border)",
          borderRadius: "20px",
          p: 1.8,
          cursor: "pointer",
          position: "relative",
          zIndex: 2,
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

/* ---------- Boundary / Wicket Celebration Burst Overlay ---------- */
export function CelebrationBurst({ event }: { event: { title: string; subtitle?: string; color: string } | null }) {
  if (!event) return null;
  return (
    <Box
      sx={{
        position: "fixed",
        inset: 0,
        zIndex: 2000,
        display: "grid",
        placeItems: "center",
        pointerEvents: "none",
        bgcolor: "rgba(7,12,8,0.45)",
      }}
    >
      <Box
        className="burst-anim"
        sx={{
          px: 4,
          py: 2.4,
          borderRadius: "28px",
          bgcolor: "#0D1D12",
          border: `2.5px solid ${event.color}`,
          boxShadow: `0 0 48px ${event.color}66`,
          textAlign: "center",
        }}
      >
        <Typography sx={{ fontSize: "2.6rem", fontWeight: 900, color: event.color, lineHeight: 1, letterSpacing: "-0.03em" }}>
          {event.title}
        </Typography>
        {event.subtitle && (
          <Typography sx={{ mt: 0.6, fontWeight: 700, fontSize: "1rem", color: "#E8EFE9" }}>{event.subtitle}</Typography>
        )}
      </Box>
    </Box>
  );
}

/* ---------- Filter Pill Chip ---------- */
export function FilterChip({
  label,
  active,
  onClick,
  count,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  count?: number;
}) {
  return (
    <Chip
      label={count !== undefined ? `${label} ${count}` : label}
      onClick={onClick}
      className="anim-pop"
      sx={{
        height: 38,
        px: 0.6,
        fontWeight: 700,
        fontSize: "0.86rem",
        bgcolor: active ? "var(--ivory)" : "var(--sc-high)",
        color: active ? "var(--on-ivory)" : "var(--on-surface-variant)",
        border: active ? "1px solid var(--ivory)" : "1px solid var(--gully-border)",
        transition: "all 0.2s ease",
        "&:hover": { bgcolor: active ? "#FFFFFF" : "var(--sc-highest)" },
      }}
    />
  );
}
