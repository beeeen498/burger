"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { FaRegClipboard } from "react-icons/fa";
import styles from "./CodeReveal.module.scss";

// ── Ransom note fonts — loaded via @import in SCSS ────
const RANSOM_FONTS = [
  "'Courier Prime', monospace",
  "'Permanent Marker', cursive",
  "'Playfair Display', serif",
  "'Bangers', cursive",
  "'Caveat', cursive",
];

// ── Ransom note background colors ─────────────────────
const RANSOM_COLORS = [
  "var(--yellow)",
  "var(--pink)",
  "var(--blue)",
  "var(--white)",
  "var(--green)",
];

interface CodeRevealProps {
  show: boolean;
}

// ── Random ransom-note look for each letter (picked once, when the code arrives) ──
function randomLetterStyles(code: string) {
  return code.split("").map(() => ({
    fontFamily: RANSOM_FONTS[Math.floor(Math.random() * RANSOM_FONTS.length)],
    fontSize: `${Math.random() * 12 + 20}px`,
    transform: `rotate(${Math.random() * 16 - 8}deg)`,
    backgroundColor: RANSOM_COLORS[Math.floor(Math.random() * RANSOM_COLORS.length)],
  }));
}

export default function CodeReveal({ show }: CodeRevealProps) {
  const [copied, setCopied] = useState(false);
  const [secretCode, setSecretCode] = useState<string | null>(null);
  const [letterStyles, setLetterStyles] = useState<ReturnType<typeof randomLetterStyles>>([]);

  // -- Fetch secret password from Supabase --
  useEffect(() => {
    async function fetchCode() {
      const { data } = await supabase
        .from("restaurant_settings")
        .select("secret_menu_password")
        .single();

      const code = data?.secret_menu_password ?? null;
      setSecretCode(code);
      setLetterStyles(code ? randomLetterStyles(code) : []);
    }
    fetchCode();
  }, []);

  // ── Copy to clipboard ──────────────────────────────
  const handleCopy = () => {
    if (!secretCode) return;
    navigator.clipboard.writeText(secretCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!show || !secretCode) return null;

  return (
    <div className={styles.card}>
      {/* ── Ransom note code ── */}
      <div className={styles.codeRow}>
        <div className={styles.ransomCode}>
          {secretCode.split("").map((letter, i) => (
            <span key={i} style={letterStyles[i]}>
              {letter}
            </span>
          ))}
        </div>

        {/* ── Copy button ── */}
        <button className={styles.copyBtn} onClick={handleCopy}>
          {copied ? "Copied! 🤫" : <FaRegClipboard />}
        </button>
      </div>

      {/* ── Hint message ── */}
      <p className={styles.hint}>
        I&apos;ll see you at the 🔒 — keep an eye on the menu 😉
      </p>
    </div>
  );
}
