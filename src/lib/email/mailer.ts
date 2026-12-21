export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface Mailer {
  send(message: EmailMessage): Promise<void>;
}

/** Sends through Resend's HTTP API. Throws on any non-2xx answer so callers can report that no email went out. */
export function createResendMailer(options: { apiKey: string; from: string; fetchImpl?: typeof fetch }): Mailer {
  const fetchImpl = options.fetchImpl ?? fetch;
  return {
    async send(message) {
      const response = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${options.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: options.from, to: [message.to], subject: message.subject, text: message.text, html: message.html }),
      });
      if (!response.ok) throw new Error(`email provider answered ${response.status}`);
    },
  };
}

/** Development stand-in: prints the subject and body, never the address. */
export function createConsoleMailer(log: (line: string) => void = console.info): Mailer {
  return {
    async send(message) {
      log(`[dev email] ${message.subject}\n${message.text}`);
    },
  };
}
