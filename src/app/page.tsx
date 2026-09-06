"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type TextMessage = {
  id: number;
  recipient: string;
  message: string;
  status: string;
  created_at: string;
  updated_at: string;
};

type SettingItem = {
  id: number;
  key: string;
  value: string;
  created_at: string;
  updated_at: string;
};

type ApiResponse = {
  settings?: SettingItem[];
  textMessages?: TextMessage[];
};

type MessageSettings = {
  recipient: string;
  template: string;
  provider: string;
};

type FieldStatus = {
  loading: boolean;
  error: string | null;
  success: string | null;
};

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short"
});

const defaultSettings: MessageSettings = {
  recipient: "",
  template: "",
  provider: "MOCEAN",
};

const defaultStatus: FieldStatus = {
  loading: false,
  error: null,
  success: null,
};

function mapSettings(settings: SettingItem[] | undefined): MessageSettings {
  if (!settings) {
    return defaultSettings;
  }

  const lookup = new Map(settings.map((item) => [item.key, item.value]));

  return {
    recipient: lookup.get("text_recipient") ?? "",
    template: lookup.get("text_template") ?? "",
    provider: lookup.get("text_provider") ?? "MOCEAN",
  };
}

function normalizeRecipient(raw: string) {
  const trimmed = raw.replace(/\s+/g, "").replace(/^\+/, "");
  if (!trimmed) {
    return "";
  }
  return trimmed.startsWith("63") ? `+${trimmed}` : `+63${trimmed}`;
}

function formatLocalDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return dateFormatter.format(date);
}

export default function Home() {
  const messageDialog = useRef<HTMLDialogElement>(null);
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [settings, setSettings] = useState<MessageSettings>(defaultSettings);
  const [textMessages, setTextMessages] = useState<TextMessage[]>([]);
  const [status, setStatus] = useState<{
    recipient: FieldStatus;
    template: FieldStatus;
    provider: FieldStatus;
  }>({
    recipient: defaultStatus,
    template: defaultStatus,
    provider: defaultStatus,
  });

  const baseUrl = useMemo(() => process.env.NEXT_PUBLIC_API_URL || "", []);

  const fetchSettings = useCallback(async () => {
    if (!baseUrl) {
      return;
    }

    const url = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;

    try {
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) {
        return;
      }

      const data = (await response.json()) as ApiResponse;
      setSettings(mapSettings(data.settings));
      setTextMessages(
        Array.isArray(data.textMessages) ? data.textMessages : [],
      );
    } catch {
      return;
    }
  }, [baseUrl]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const readErrorMessage = async (response: Response) => {
    try {
      const data = (await response.json()) as { error?: string };
      if (data?.error) {
        return data.error;
      }
    } catch {
      return null;
    }
    return null;
  };

  const sendMessage = async () => {
    if (isSending) return;
    setSendError(null);
    if (!message.trim()) {
      setSendError("Enter a message.");
      return;
    }

    setIsSending(true);
    try {
      const response = await fetch(
        baseUrl ? `${baseUrl.replace(/\/+$/, "")}/send` : "/cane/send",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recipient,
            message,
          }),
        },
      );
      if (!response.ok) {
        const apiError = await readErrorMessage(response);
        throw new Error(apiError || "Failed to send message.");
      }

      messageDialog.current?.close();
      setRecipient("");
      setMessage("");
      await fetchSettings();
    } catch (error) {
      setSendError(
        error instanceof Error ? error.message : "Failed to send message.",
      );
    } finally {
      setIsSending(false);
    }
  };

  const updateRecipient = async () => {
    if (!baseUrl) {
      return;
    }

    setStatus((prev) => ({
      ...prev,
      recipient: { loading: true, error: null, success: null },
    }));

    try {
      const response = await fetch(`${baseUrl}/recipient`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: normalizeRecipient(settings.recipient),
        }),
      });

      if (!response.ok) {
        const apiError = await readErrorMessage(response);
        throw new Error(apiError || "Failed to update recipient.");
      }

      setStatus((prev) => ({
        ...prev,
        recipient: { loading: false, error: null, success: "Updated" },
      }));
    } catch (error) {
      setStatus((prev) => ({
        ...prev,
        recipient: {
          loading: false,
          error: error instanceof Error ? error.message : "Failed to update",
          success: null,
        },
      }));
    }
  };

  const updateTemplate = async () => {
    if (!baseUrl) {
      return;
    }

    setStatus((prev) => ({
      ...prev,
      template: { loading: true, error: null, success: null },
    }));

    try {
      const response = await fetch(`${baseUrl}/template`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template: settings.template }),
      });

      if (!response.ok) {
        const apiError = await readErrorMessage(response);
        throw new Error(apiError || "Failed to update template.");
      }

      setStatus((prev) => ({
        ...prev,
        template: { loading: false, error: null, success: "Updated" },
      }));
    } catch (error) {
      setStatus((prev) => ({
        ...prev,
        template: {
          loading: false,
          error: error instanceof Error ? error.message : "Failed to update",
          success: null,
        },
      }));
    }
  };

  const updateProvider = async () => {
    if (!baseUrl) {
      return;
    }

    setStatus((prev) => ({
      ...prev,
      provider: { loading: true, error: null, success: null },
    }));

    try {
      const response = await fetch(`${baseUrl}/provider`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: settings.provider }),
      });

      if (!response.ok) {
        const apiError = await readErrorMessage(response);
        throw new Error(apiError || "Failed to update provider.");
      }

      setStatus((prev) => ({
        ...prev,
        provider: { loading: false, error: null, success: "Updated" },
      }));
    } catch (error) {
      setStatus((prev) => ({
        ...prev,
        provider: {
          loading: false,
          error: error instanceof Error ? error.message : "Failed to update",
          success: null,
        },
      }));
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="app-container flex flex-col gap-10 px-6 py-10 lg:px-10">
        <header className="flex flex-col gap-3">
          <p className="text-sm uppercase tracking-[0.3em] text-slate-400">
            Messaging Console
          </p>
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Cane Emergency Messages
            </h1>
            <button
              className="shrink-0 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400"
              type="button"
              onClick={() => {
                setSendError(null);
                messageDialog.current?.showModal();
              }}
            >
              Send Message
            </button>
          </div>
        </header>

        <dialog
          ref={messageDialog}
          aria-labelledby="send-message-title"
          onCancel={(event) => {
            if (isSending) event.preventDefault();
          }}
          className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl backdrop:bg-slate-950/80 sm:p-8"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 id="send-message-title" className="text-xl font-semibold">
              Send Message
            </h2>
            <button
              type="button"
              aria-label="Close send message modal"
              disabled={isSending}
              className="rounded-lg px-3 py-1 text-2xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              onClick={() => messageDialog.current?.close()}
            >
              ×
            </button>
          </div>
          <form
            className="mt-6 grid gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
          >
            <div className="grid gap-2">
              <label htmlFor="message-recipient" className="text-sm text-slate-200">
                Recipient
              </label>
              <div className="flex h-11 overflow-hidden rounded-xl border border-slate-700/70 bg-slate-950/60 focus-within:border-cyan-400">
                <span id="recipient-prefix" className="flex items-center border-r border-slate-800/80 bg-slate-900/70 px-3 text-sm text-slate-300">
                  +63
                </span>
                <input
                  id="message-recipient"
                  disabled={isSending}
                  aria-describedby="recipient-prefix"
                  autoFocus
                  required
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  pattern="9[0-9]{9}"
                  title="Enter a 10-digit mobile number starting with 9, without +63."
                  placeholder="9xxxxxxxxx"
                  className="h-full min-w-0 flex-1 bg-transparent px-4 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  value={recipient}
                  onChange={(event) => setRecipient(event.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <label htmlFor="outgoing-message" className="text-sm text-slate-200">
                Message
              </label>
              <textarea
                id="outgoing-message"
                disabled={isSending}
                required
                rows={5}
                placeholder="Type your message..."
                className="min-h-[140px] resize-y rounded-xl border border-slate-700/70 bg-slate-950/60 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
              />
            </div>
            {sendError && <p role="alert" className="text-sm text-rose-300">{sendError}</p>}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold hover:border-cyan-300"
                disabled={isSending}
                onClick={() => messageDialog.current?.close()}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSending}
                className="rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSending ? "Sending..." : "Send Message"}
              </button>
            </div>
          </form>
        </dialog>

        <section className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div className="rounded-3xl border border-slate-800/70 bg-slate-900/60 p-6 shadow-[0_0_40px_-20px_rgba(15,23,42,0.9)] backdrop-blur sm:p-8">
            <h2 className="text-lg font-semibold">Message Settings</h2>
            <form
              className="mt-6 grid gap-4"
              onSubmit={(event) => event.preventDefault()}
            >
              <label className="grid gap-2 text-sm text-slate-200">
                Recipient
                <div className="flex h-11 overflow-hidden rounded-xl border border-slate-700/70 bg-slate-950/60 focus-within:border-cyan-400">
                  <span className="flex items-center border-r border-slate-800/80 bg-slate-900/70 px-3 text-sm text-slate-300">
                    +63
                  </span>
                  <input
                    className="h-full w-full bg-transparent px-4 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                    placeholder="9xxxxxxxxx"
                    type="text"
                    value={settings.recipient
                      .replace(/^63/, "")
                      .replace(/^\+/, "")}
                    onChange={(event) =>
                      setSettings((prev) => ({
                        ...prev,
                        recipient: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <button
                    className="h-9 rounded-lg border border-slate-700/70 px-3 text-xs font-semibold text-slate-100 hover:border-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                    type="button"
                    onClick={updateRecipient}
                    disabled={status.recipient.loading}
                  >
                    {status.recipient.loading
                      ? "Updating..."
                      : "Update Recipient"}
                  </button>
                  {status.recipient.error && (
                    <span className="text-rose-300">
                      {status.recipient.error}
                    </span>
                  )}
                  {status.recipient.success && (
                    <span className="text-emerald-300">
                      {status.recipient.success}
                    </span>
                  )}
                </div>
              </label>
              <label className="grid gap-2 text-sm text-slate-200">
                Template
                <textarea
                  className="min-h-[140px] rounded-xl border border-slate-700/70 bg-slate-950/60 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  placeholder="Type your message template..."
                  value={settings.template}
                  onChange={(event) =>
                    setSettings((prev) => ({
                      ...prev,
                      template: event.target.value,
                    }))
                  }
                />
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <button
                    className="h-9 rounded-lg border border-slate-700/70 px-3 text-xs font-semibold text-slate-100 hover:border-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                    type="button"
                    onClick={updateTemplate}
                    disabled={status.template.loading}
                  >
                    {status.template.loading
                      ? "Updating..."
                      : "Update Template"}
                  </button>
                  {status.template.error && (
                    <span className="text-rose-300">
                      {status.template.error}
                    </span>
                  )}
                  {status.template.success && (
                    <span className="text-emerald-300">
                      {status.template.success}
                    </span>
                  )}
                </div>
              </label>
              <label className="grid gap-2 text-sm text-slate-200">
                Provider
                <select
                  className="h-11 rounded-xl border border-slate-700/70 bg-slate-950/60 px-4 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                  value={settings.provider || "MOCEAN"}
                  onChange={(event) =>
                    setSettings((prev) => ({
                      ...prev,
                      provider: event.target.value,
                    }))
                  }
                >
                  <option value="MOCEAN">MOCEAN</option>
                  <option value="GSM_MODEM">GSM Modem</option>
                </select>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <button
                    className="h-9 rounded-lg border border-slate-700/70 px-3 text-xs font-semibold text-slate-100 hover:border-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                    type="button"
                    onClick={updateProvider}
                    disabled={status.provider.loading}
                  >
                    {status.provider.loading
                      ? "Updating..."
                      : "Update Provider"}
                  </button>
                  {status.provider.error && (
                    <span className="text-rose-300">
                      {status.provider.error}
                    </span>
                  )}
                  {status.provider.success && (
                    <span className="text-emerald-300">
                      {status.provider.success}
                    </span>
                  )}
                </div>
              </label>
            </form>
          </div>

          <div className="rounded-3xl border border-slate-800/70 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 p-6 shadow-[0_0_40px_-20px_rgba(34,211,238,0.35)] sm:p-8">
            <h2 className="text-lg font-semibold">Delivery Snapshot</h2>
            <p className="mt-2 text-sm text-slate-400">
              Track the latest messages and their current status.
            </p>
            <div className="mt-6 grid gap-4 text-sm">
              <div className="rounded-2xl border border-slate-800/60 bg-slate-900/60 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                  Total Sent Messages
                </p>
                <p className="mt-2 text-2xl font-semibold">
                  {textMessages.length}
                </p>
                <p className="mt-1 text-slate-400">Messages logged</p>
              </div>
              <div className="rounded-2xl border border-slate-800/60 bg-slate-900/60 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                  Provider
                </p>
                <p className="mt-2 text-2xl font-semibold">MOCEAN</p>
                <p className="mt-1 text-slate-400">Preferred routing online</p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-800/70 bg-slate-900/60 p-6 sm:p-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Messages</h2>
              <p className="text-sm text-slate-400">
                Recent message activity in the system.
              </p>
            </div>
            <button
              className="h-10 rounded-xl border border-slate-700/70 px-4 text-sm text-slate-100 hover:border-cyan-300"
              type="button"
              onClick={fetchSettings}
            >
              Refresh
            </button>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-[0.2em] text-slate-500">
                <tr>
                  <th className="pb-3 pr-6">ID</th>
                  <th className="pb-3 pr-6">Recipient</th>
                  <th className="pb-3 pr-6">Message</th>
                  <th className="pb-3 pr-6">Status</th>
                  <th className="pb-3 pr-6">Created</th>
                  <th className="pb-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {textMessages.map((item) => (
                  <tr key={item.id} className="text-slate-200">
                    <td className="py-4 pr-6 font-medium text-slate-100">
                      {item.id}
                    </td>
                    <td className="py-4 pr-6 text-slate-300">
                      {item.recipient}
                    </td>
                    <td className="py-4 pr-6 text-slate-300">
                      <span className="line-clamp-2 block max-w-md">
                        {item.message}
                      </span>
                    </td>
                    <td className="py-4 pr-6">
                      <span className="rounded-full border border-slate-700/70 bg-slate-950/60 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-cyan-200">
                        {item.status}
                      </span>
                    </td>
                    <td className="py-4 pr-6 text-slate-400">
                      {formatLocalDate(item.created_at)}
                    </td>
                    <td className="py-4 text-slate-400">
                      {formatLocalDate(item.updated_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
