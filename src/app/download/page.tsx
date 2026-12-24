"use client";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import AndroidRoundedIcon from "@mui/icons-material/AndroidRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";

export default function DownloadApkPage() {
  return (
    <Box
      sx={{
        minHeight: "100dvh",
        bgcolor: "#070C08",
        color: "#E8EFE9",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 2.5,
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: 440,
          bgcolor: "#0E1D12",
          borderRadius: "24px",
          border: "1px solid rgba(255,255,255,0.08)",
          p: 3,
          boxShadow: "0 20px 60px rgba(0,0,0,0.65)",
          textAlign: "center",
        }}
      >
        <Box
          component="img"
          src="/icons/icon-192.png"
          alt="Gully Crix"
          sx={{
            width: 84,
            height: 84,
            borderRadius: "22px",
            border: "2px solid rgba(92,224,117,0.35)",
            boxShadow: "0 12px 30px rgba(34,196,75,0.25)",
            mb: 2,
          }}
        />
        <Typography variant="h5" sx={{ fontWeight: 900, color: "#E8EFE9", mb: 0.5 }}>
          Gully Crix Android APK
        </Typography>
        <Typography variant="body2" sx={{ color: "#93A598", mb: 2.5 }}>
          Signed offline Android package ready to install directly on your phone.
        </Typography>

        <Box
          sx={{
            textAlign: "left",
            bgcolor: "#132418",
            borderRadius: "16px",
            p: 2,
            mb: 2.5,
            border: "1px solid rgba(255,255,255,0.06)",
            display: "grid",
            gap: 1,
          }}
        >
          {[
            ["File Name", "gully-crix.apk"],
            ["Package", "com.cricketscorer.app"],
            ["Version", "4.2.0 (Code 42)"],
            ["Size", "645 KB"],
            ["Android Support", "Android 5.0 – 15 (API 21–34)"],
            ["Signature", "Verified v1 + v2 + v3 (RSA 2048)"],
            ["Mode", "100% Offline · Full Gully Crix + Secret Toss Cheat"],
          ].map(([k, v]) => (
            <Box key={k} sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
              <Typography variant="caption" sx={{ color: "#93A598", fontWeight: 700 }}>
                {k}
              </Typography>
              <Typography variant="caption" sx={{ color: "#E8EFE9", fontWeight: 800, textAlign: "right" }}>
                {v}
              </Typography>
            </Box>
          ))}
        </Box>

        <Button
          component="a"
          href="/gully-crix.apk"
          download="gully-crix.apk"
          fullWidth
          startIcon={<DownloadRoundedIcon />}
          sx={{
            bgcolor: "#097A0A",
            color: "#041206",
            fontWeight: 900,
            fontSize: "1rem",
            py: 1.5,
            borderRadius: "999px",
            mb: 1.4,
            boxShadow: "0 10px 28px rgba(34,196,75,0.35)",
            "&:hover": { bgcolor: "#2FD658" },
          }}
        >
          Download gully-crix.apk (645 KB)
        </Button>

        <Button
          component="a"
          href="/cricket-scorer.apk"
          download="cricket-scorer.apk"
          fullWidth
          startIcon={<AndroidRoundedIcon />}
          sx={{
            bgcolor: "#E8EFE9",
            color: "#0A140C",
            fontWeight: 800,
            py: 1.25,
            borderRadius: "999px",
            mb: 1.6,
          }}
        >
          Download Mirror (cricket-scorer.apk)
        </Button>

        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0.6, color: "#097A0A", mb: 2 }}>
          <CheckCircleRoundedIcon sx={{ fontSize: 16 }} />
          <Typography variant="caption" sx={{ fontWeight: 700 }}>
            Verified installable on all Android devices · No Play Store required
          </Typography>
        </Box>

        <Button
          component="a"
          href="/"
          startIcon={<ArrowBackRoundedIcon />}
          sx={{ color: "#93A598", fontWeight: 700 }}
        >
          Open Gully Crix Web App
        </Button>
      </Box>
    </Box>
  );
}
