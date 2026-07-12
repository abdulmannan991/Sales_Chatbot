"use client";

import { useEffect, useState } from "react";
import PasswordGate from "@/components/PasswordGate";
import ChatWindow from "@/components/ChatWindow";

const STORAGE_KEY = "era_app_password";

export default function Home() {
  const [password, setPassword] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) setPassword(stored);
    setChecked(true);
  }, []);

  if (!checked) return null;

  if (!password) {
    return <PasswordGate onUnlocked={(pw) => setPassword(pw)} />;
  }

  return <ChatWindow password={password} />;
}
