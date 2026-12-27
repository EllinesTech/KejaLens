'use client';

import { useState } from 'react';
import { EllineaChatLauncher } from './EllineaChatLauncher';
import { EllineaProactiveBubble } from './EllineaProactiveBubble';
import { EllineaChatWindow } from './EllineaChatWindow';
import { getEnv } from '../../lib/env';

function resolveApiBase(): string {
  try {
    return getEnv().NEXT_PUBLIC_API_URL;
  } catch {
    return 'http://localhost:4000/api/v1';
  }
}

export default function FloatingComm() {
  const [isOpen, setIsOpen] = useState(false);
  const apiBase = resolveApiBase();

  function open() {
    setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
  }

  function toggle() {
    setIsOpen((prev) => !prev);
  }

  return (
    <>
      {/* Proactive welcome bubble — shown once per session after a 4s delay */}
      {!isOpen && <EllineaProactiveBubble onOpen={open} />}

      {/* Floating action button */}
      <EllineaChatLauncher isOpen={isOpen} onToggle={toggle} apiBase={apiBase} />

      {/* Chat window — stays mounted when minimised so context is preserved */}
      <EllineaChatWindow
        isOpen={isOpen}
        onMinimise={close}
        onClose={close}
        apiBase={apiBase}
      />
    </>
  );
}
