import { google } from "googleapis";
 
const SCOPES = [
  "openid", "email", "profile",
  "https://www.googleapis.com/auth/gmail.modify",
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/drive.readonly"
];
 
export function oauthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
}
 
export function authUrl() {
  return oauthClient().generateAuthUrl({ access_type: "offline", prompt: "consent", scope: SCOPES });
}
 
export async function exchangeCode(code) {
  const client = oauthClient();
  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);
  const oauth2 = google.oauth2({ version: "v2", auth: client });
  const { data } = await oauth2.userinfo.get();
  return { tokens, email: data.email };
}
 
function clientFor(tokens) {
  const client = oauthClient();
  client.setCredentials(tokens);
  return client;
}
 
function decodeBody(payload) {
  const part = payload.parts?.find((p) => p.mimeType === "text/plain") || payload;
  const data = part.body?.data;
  return data ? Buffer.from(data, "base64url").toString("utf8").slice(0, 1500) : "";
}
 
export const gmail = {
  async list(tokens, query = "is:unread", max = 5) {
    const g = google.gmail({ version: "v1", auth: clientFor(tokens) });
    const { data } = await g.users.messages.list({ userId: "me", q: query, maxResults: max });
    const items = await Promise.all((data.messages || []).map(async (m) => {
      const msg = await g.users.messages.get({ userId: "me", id: m.id, format: "full" });
      const h = (n) => msg.data.payload.headers.find((x) => x.name === n)?.value || "";
      return { id: m.id, from: h("From"), subject: h("Subject"), date: h("Date"), snippet: msg.data.snippet, body: decodeBody(msg.data.payload) };
    }));
    return items;
  },
 
  async send(tokens, { to, subject, body }) {
    const g = google.gmail({ version: "v1", auth: clientFor(tokens) });
    const raw = Buffer.from(`To: ${to}\r\nSubject: ${subject}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${body}`).toString("base64url");
    await g.users.messages.send({ userId: "me", requestBody: { raw } });
    return `Email sent to ${to}.`;
  }
};
 
export const calendar = {
  async list(tokens, days = 2) {
    const c = google.calendar({ version: "v3", auth: clientFor(tokens) });
    const timeMin = new Date();
    const timeMax = new Date(Date.now() + days * 86_400_000);
    const { data } = await c.events.list({ calendarId: "primary", timeMin: timeMin.toISOString(), timeMax: timeMax.toISOString(), singleEvents: true, orderBy: "startTime", maxResults: 15 });
    return (data.items || []).map((e) => ({ id: e.id, title: e.summary, start: e.start.dateTime || e.start.date, end: e.end.dateTime || e.end.date, location: e.location || "" }));
  },
 
  async create(tokens, { title, start, end, description = "" }) {
    const c = google.calendar({ version: "v3", auth: clientFor(tokens) });
    const tz = process.env.DEFAULT_TIMEZONE || "Asia/Kolkata";
    await c.events.insert({ calendarId: "primary", requestBody: { summary: title, description, start: { dateTime: start, timeZone: tz }, end: { dateTime: end, timeZone: tz } } });
    return `Event "${title}" created.`;
  },
 
  async remove(tokens, { id }) {
    const c = google.calendar({ version: "v3", auth: clientFor(tokens) });
    await c.events.delete({ calendarId: "primary", eventId: id });
    return "Event deleted.";
  }
};
 
export const drive = {
  async search(tokens, query, max = 8) {
    const d = google.drive({ version: "v3", auth: clientFor(tokens) });
    const { data } = await d.files.list({ q: `name contains '${query.replace(/'/g, "")}' and trashed = false`, pageSize: max, fields: "files(id,name,mimeType,modifiedTime,webViewLink)" });
    return data.files || [];
  }
};
