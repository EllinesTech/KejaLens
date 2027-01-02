import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// The shared CSRF client derives the API base from lib/env; pin it to the
// historical test base so URL assertions stay meaningful.
vi.mock('../lib/env', () => ({
  getEnv: () => ({ NEXT_PUBLIC_API_URL: 'http://test/api' }),
}));

import { EllineaChatWindow } from '../components/communication/EllineaChatWindow';

// Mutable per-test handoff response so tests can flip success/failure/assignment.
let handoffResponse: { ok: boolean; body?: Record<string, unknown> } | undefined;

function jsonResponse(body: Record<string, unknown>) {
  return { ok: true, json: async () => body } as unknown as Response;
}

const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  if (url.endsWith('/csrf-token')) {
    return jsonResponse({ csrfToken: 'testcsrf' });
  }
  if (url.endsWith('/ellinea/chat')) {
    const payload = JSON.parse(String(init?.body ?? '{}')) as {
      conversationId?: string;
    };
    if (payload.conversationId === 'convo-stale') {
      // Server ownership gate rejecting a stale client-side thread id.
      return { ok: false, status: 404, json: async () => ({}) } as unknown as Response;
    }
    return jsonResponse({
      conversationId: payload.conversationId ?? 'convo-1',
      reply: 'Hi from Ellinea! What are you looking for?',
    });
  }
  if (url.endsWith('/ellinea/handoff')) {
    if (!handoffResponse) throw new Error('unexpected handoff call');
    if (!handoffResponse.ok) {
      return { ok: false, json: async () => ({}) } as unknown as Response;
    }
    return jsonResponse(handoffResponse.body ?? {});
  }
  throw new Error(`unexpected fetch: ${url}`);
});

function renderWindow() {
  render(
    <EllineaChatWindow
      isOpen
      onMinimise={() => {}}
      onClose={() => {}}
      apiBase="http://test/api"
    />,
  );
}

async function startConversation() {
  renderWindow();
  fireEvent.change(screen.getByLabelText('Message input'), {
    target: { value: 'Find me a home' },
  });
  fireEvent.click(screen.getByLabelText('Send message'));
  await screen.findByText(/Hi from Ellinea!/);
}

function handoffButton() {
  // The control keeps a stable accessible name; its visible label changes with state.
  return screen.getByRole('button', { name: /request human support agent/i });
}

describe('EllineaChatWindow human handoff', () => {
  beforeEach(() => {
    // jsdom does not implement scrollIntoView; the chat window uses it on updates.
    Element.prototype.scrollIntoView = () => {};
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockClear();
    handoffResponse = undefined;
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('stores the conversation id and renders the assistant reply', async () => {
    await startConversation();
    expect(fetchMock).toHaveBeenCalledWith(
      'http://test/api/ellinea/chat',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(screen.getByText(/Find me a home/)).toBeInTheDocument();
  });

  it('confirms connection only after the backend confirms assignment', async () => {
    await startConversation();
    handoffResponse = {
      ok: true,
      body: { success: true, assigned: true, agentsAvailable: true },
    };

    fireEvent.click(handoffButton());

    expect(
      await screen.findByText(/connected to a member of our support team/i),
    ).toBeInTheDocument();
    const button = handoffButton();
    expect(button).toBeDisabled();
    expect(button.textContent).toContain('Connected');
  });

  it('uses honest wording when no employee could be assigned', async () => {
    await startConversation();
    handoffResponse = {
      ok: true,
      body: { success: true, assigned: false, agentsAvailable: false },
    };

    fireEvent.click(handoffButton());

    expect(await screen.findByText(/team isn't available right now/i)).toBeInTheDocument();
    const button = handoffButton();
    expect(button).toBeDisabled();
    expect(button.textContent).toContain('Request sent');
  });

  it('allows retry after a failed handoff request', async () => {
    await startConversation();
    handoffResponse = { ok: false };

    fireEvent.click(handoffButton());
    expect(await screen.findByText(/couldn't process your request right now/i)).toBeInTheDocument();

    const retryButton = handoffButton();
    expect(retryButton).not.toBeDisabled();
    expect(retryButton.textContent).toContain('Talk to a person');

    handoffResponse = {
      ok: true,
      body: { success: true, assigned: true, agentsAvailable: true },
    };
    fireEvent.click(retryButton);

    expect(
      await screen.findByText(/connected to a member of our support team/i),
    ).toBeInTheDocument();
    expect(fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/ellinea/handoff'))).toHaveLength(
      2,
    );
  });

  it('ignores duplicate clicks while a handoff request is pending', async () => {
    await startConversation();
    let resolveHandoff!: (value: Response) => void;
    handoffResponse = undefined;
    fetchMock.mockImplementationOnce(
      async () => new Promise<Response>((resolve) => (resolveHandoff = resolve)),
    );

    fireEvent.click(handoffButton());
    await waitFor(() => {
      expect(handoffButton().textContent).toContain('Connecting…');
    });
    const pending = handoffButton();
    expect(pending).toBeDisabled();

    // A second click while pending must not fire another request.
    fireEvent.click(pending);
    expect(
      fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/ellinea/handoff')),
    ).toHaveLength(1);

    await act(async () => {
      resolveHandoff(jsonResponse({ success: true, assigned: true, agentsAvailable: true }));
    });
    expect(await screen.findByText(/connected to a member of our support team/i)).toBeInTheDocument();
  });

  it('asks the visitor to start the conversation before requesting a person', async () => {
    renderWindow();

    fireEvent.click(handoffButton());

    expect(
      await screen.findByText(/please send a message first so i know how to help/i),
    ).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.filter(([u]) => !String(u).endsWith('/csrf-token')),
    ).toHaveLength(0);
  });

  it('persists the conversation id and transcript so a reload can resume the thread', async () => {
    await startConversation();

    expect(window.sessionStorage.getItem('ellinea.conversationId')).toBe('convo-1');
    expect(String(window.sessionStorage.getItem('ellinea.messages'))).toContain('Find me a home');
  });

  it('resumes the persisted thread on a remount instead of starting a fresh conversation', async () => {
    const createdAt = new Date().toISOString();
    window.sessionStorage.setItem('ellinea.conversationId', 'convo-9');
    window.sessionStorage.setItem(
      'ellinea.messages',
      JSON.stringify([
        { id: 'prior-user', role: 'user', body: 'Earlier question', createdAt },
        { id: 'prior-ai', role: 'assistant', body: 'Earlier reply', createdAt },
      ]),
    );

    renderWindow();

    expect(screen.getByText(/Earlier question/)).toBeInTheDocument();
    expect(screen.getByText(/Earlier reply/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Message input'), {
      target: { value: 'Continuing our chat' },
    });
    fireEvent.click(screen.getByLabelText('Send message'));
    await screen.findByText(/Hi from Ellinea!/);

    const chatCalls = fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/ellinea/chat'));
    const lastChatCall = chatCalls[chatCalls.length - 1];
    expect(lastChatCall).toBeDefined();
    expect(String(lastChatCall?.[1]?.body)).toContain('convo-9');
    expect(String(lastChatCall?.[1]?.body)).toContain('Continuing our chat');
  });

  it('falls back to a fresh conversation when the stored thread id is rejected with 404', async () => {
    const createdAt = new Date().toISOString();
    window.sessionStorage.setItem('ellinea.conversationId', 'convo-stale');
    window.sessionStorage.setItem(
      'ellinea.messages',
      JSON.stringify([{ id: 'prior-user', role: 'user', body: 'Stale thread', createdAt }]),
    );

    renderWindow();
    fireEvent.change(screen.getByLabelText('Message input'), {
      target: { value: 'Starting again' },
    });
    fireEvent.click(screen.getByLabelText('Send message'));

    expect(await screen.findByText(/Hi from Ellinea!/)).toBeInTheDocument();
    expect(window.sessionStorage.getItem('ellinea.conversationId')).toBe('convo-1');

    const chatCalls = fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/ellinea/chat'));
    expect(chatCalls).toHaveLength(2);
    const firstBody = String(chatCalls[0][1]?.body);
    const retryBody = String(chatCalls[1][1]?.body);
    expect(firstBody).toContain('convo-stale');
    expect(retryBody).not.toContain('conversationId');
  });
});
