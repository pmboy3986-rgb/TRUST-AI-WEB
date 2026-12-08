import { Agent } from "agents";

export class TRUSTVoiceAgent extends Agent {}
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Content-Type": "application/json"
};

const ITERATIONS = 100000;
const SESSION_MINUTES = 30;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: CORS_HEADERS
  });
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(value) {
  const data = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), b =>
    b.toString(16).padStart(2, "0")
  ).join("");
}

function toBase64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

function fromBase64(value) {
  return Uint8Array.from(atob(value), c => c.charCodeAt(0));
}

async function hashPassword(password, salt = null) {
  const saltBytes = salt
    ? fromBase64(salt)
    : crypto.getRandomValues(new Uint8Array(16));

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: ITERATIONS,
      hash: "SHA-256"
    },
    key,
    256
  );

  return {
    salt: toBase64(saltBytes),
    hash: toBase64(bits)
  };
}

async function verifyPassword(password, stored) {
  try {
    const parts = stored.split("$");

    if (parts.length !== 4 || parts[0] !== "pbkdf2") {
      return false;
    }

    const iterations = Number(parts[1]);

    if (iterations !== ITERATIONS) return false;

    const result = await hashPassword(password, parts[2]);

    const a = new TextEncoder().encode(result.hash);
    const b = new TextEncoder().encode(parts[3]);

    if (a.length !== b.length) return false;

    let difference = 0;

    for (let i = 0; i < a.length; i++) {
      difference |= a[i] ^ b[i];
    }

    return difference === 0;
  } catch {
    return false;
  }
}

async function createSession(env, userId) {
  const token = randomToken();
  const tokenHash = await sha256(token);

  const expires = new Date(
    Date.now() + SESSION_MINUTES * 60 * 1000
  ).toISOString();

  await env.DB.prepare(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)"
  ).bind(tokenHash, userId, expires).run();

  return { token, expires };
}

async function getUser(request, env) {
  const authorization = request.headers.get("Authorization") || "";
  const match = authorization.match(/^Bearer ([a-f0-9]{64})$/i);

  if (!match) return null;

  const tokenHash = await sha256(match[1]);

  return await env.DB.prepare(`
    SELECT users.id, users.username, users.email
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.id = ?
      AND sessions.expires_at > ?
  `).bind(tokenHash, new Date().toISOString()).first();
}
async function readBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function handleRegister(request, env) {
  const body = await readBody(request);

  if (!body) return json({ error: "Taarifa si sahihi" }, 400);

  const username = String(body.username || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (username.length < 3 || username.length > 30) {
    return json({ error: "Jina liwe na herufi 3 hadi 30" }, 400);
  }

  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return json({ error: "Jina lina herufi zisizokubalika" }, 400);
  }

  if (email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "Barua pepe si sahihi" }, 400);
  }

  if (password.length < 8 || password.length > 128) {
    return json({ error: "Nywila iwe na angalau herufi 8" }, 400);
  }

  const existing = await env.DB.prepare(
    "SELECT id FROM users WHERE email = ?"
  ).bind(email).first();

  if (existing) {
    return json({ error: "Barua pepe hii tayari imesajiliwa" }, 409);
  }

  const userId = crypto.randomUUID();
  const passwordData = await hashPassword(password);

  const passwordHash =
    `pbkdf2$${ITERATIONS}$${passwordData.salt}$${passwordData.hash}`;

  try {
    await env.DB.prepare(`
      INSERT INTO users (id, username, email, password_hash)
      VALUES (?, ?, ?, ?)
    `).bind(userId, username, email, passwordHash).run();
  } catch {
    return json({ error: "Usajili haujakamilika. Jaribu tena." }, 409);
  }

  const session = await createSession(env, userId);

  return json({
    success: true,
    message: "Akaunti imefunguliwa",
    token: session.token,
    expires: session.expires,
    user: { id: userId, username, email }
  }, 201);
}

async function handleLogin(request, env) {
  const body = await readBody(request);

  if (!body) return json({ error: "Taarifa si sahihi" }, 400);

  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (!email || !password || password.length > 128) {
    return json({ error: "Weka email na nywila" }, 400);
  }

  const user = await env.DB.prepare(`
    SELECT id, username, email, password_hash
    FROM users
    WHERE email = ?
  `).bind(email).first();

  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return json({ error: "Email au nywila si sahihi" }, 401);
  }

  const session = await createSession(env, user.id);

  return json({
    success: true,
    message: "Umeingia kwenye akaunti",
    token: session.token,
    expires: session.expires,
    user: {
      id: user.id,
      username: user.username,
      email: user.email
    }
  });
}

async function handleMe(request, env) {
  const user = await getUser(request, env);

  if (!user) {
    return json({ error: "Hujaingia au kikao kimeisha" }, 401);
  }

  return json({ success: true, user });
}

async function handleLogout(request, env) {
  const authorization = request.headers.get("Authorization") || "";
  const match = authorization.match(/^Bearer ([a-f0-9]{64})$/i);

  if (match) {
    const tokenHash = await sha256(match[1]);

    await env.DB.prepare(
      "DELETE FROM sessions WHERE id = ?"
    ).bind(tokenHash).run();
  }

  return json({ success: true, message: "Umetoka kwenye akaunti" });
}

async function handleChats(request, env) {
  const user = await getUser(request, env);

  if (!user) return json({ error: "Tafadhali ingia kwanza" }, 401);

  if (request.method === "GET") {
    const result = await env.DB.prepare(`
      SELECT id, title, created_at
      FROM chats
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).bind(user.id).all();

    return json({ success: true, chats: result.results || [] });
  }

  const body = await readBody(request);

  if (!body) return json({ error: "Taarifa si sahihi" }, 400);

  const chatId = crypto.randomUUID();
  const title = String(body.title || "Mazungumzo mapya").slice(0, 100);

  await env.DB.prepare(`
    INSERT INTO chats (id, user_id, title)
    VALUES (?, ?, ?)
  `).bind(chatId, user.id, title).run();

  return json({
    success: true,
    chat: { id: chatId, title }
  }, 201);
}

async function handleMessages(request, env, chatId) {
  const user = await getUser(request, env);

  if (!user) return json({ error: "Tafadhali ingia kwanza" }, 401);

  const chat = await env.DB.prepare(`
    SELECT id FROM chats
    WHERE id = ? AND user_id = ?
  `).bind(chatId, user.id).first();

  if (!chat) return json({ error: "Mazungumzo hayajapatikana" }, 404);

  if (request.method === "GET") {
    const result = await env.DB.prepare(`
      SELECT role, content, created_at
      FROM messages
      WHERE chat_id = ?
      ORDER BY created_at ASC
    `).bind(chatId).all();

    return json({ success: true, messages: result.results || [] });
  }

  const body = await readBody(request);

  if (!body) return json({ error: "Taarifa si sahihi" }, 400);

  const role = String(body.role || "");
  const content = String(body.content || "");

  if (!["user", "model", "assistant"].includes(role)) {
    return json({ error: "Aina ya ujumbe si sahihi" }, 400);
  }

  if (!content.trim() || content.length > 50000) {
    return json({ error: "Ujumbe hauruhusiwi au ni mrefu sana" }, 400);
  }

  await env.DB.prepare(`
    INSERT INTO messages (chat_id, role, content)
    VALUES (?, ?, ?)
  `).bind(chatId, role, content).run();

  return json({ success: true, message: "Ujumbe umehifadhiwa" }, 201);
}
async function handleDeleteChat(request, env, chatId) {
  const user = await getUser(request, env);

  if (!user) {
    return json({ error: "Tafadhali ingia kwanza" }, 401);
  }

  const chat = await env.DB.prepare(`
    SELECT id FROM chats
    WHERE id = ? AND user_id = ?
  `).bind(chatId, user.id).first();

  if (!chat) {
    return json({ error: "Mazungumzo hayajapatikana" }, 404);
  }

  await env.DB.prepare(
    "DELETE FROM messages WHERE chat_id = ?"
  ).bind(chatId).run();

  await env.DB.prepare(
    "DELETE FROM chats WHERE id = ? AND user_id = ?"
  ).bind(chatId, user.id).run();

  return json({
    success: true,
    message: "Mazungumzo yamefutwa"
  });
}

async function handleTrustAI(request, env) { 
  // Hakikisha mtumiaji ameingia
  const user = await getUser(request, env);

  if (!user) {
    return json({
      error: "Tafadhali ingia kwanza kwenye akaunti yako"
    }, 401);
  }

  // Hakikisha Workers AI imeunganishwa
  if (!env.AI) {
    return json({
      error: "Workers AI binding AI haijapatikana"
    }, 500);
  }

  const body = await readBody(request);

  if (!body) {
    return json({
      error: "Taarifa si sahihi"
    }, 400);
  }

  try {
    // Pata maelekezo ya TRUST AI
    const systemText =
      body.systemInstruction?.parts
        ?.map(part => part.text || "")
        .join("\n") || "";

    const messages = [];

    if (systemText) {
      messages.push({
        role: "system",
        content: systemText
      });
    }

    // Badilisha historia ya Gemini kuwa format ya Workers AI
    for (const item of (body.contents || [])) {
      const role =
        item.role === "model" ? "assistant" : "user";

      const parts = [];

      for (const part of (item.parts || [])) {
        if (part.text) {
          parts.push({
            type: "text",
            text: part.text
          });
        }

        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType || "image/jpeg";

          parts.push({
            type: "image_url",
            image_url: {
              url: `data:${mime};base64,${part.inlineData.data}`
            }
          });
        }
      }

      if (parts.length > 0) {
        messages.push({
          role,
          content: parts
        });
      }
    }

    if (messages.length === 0) {
      return json({
        error: "Hakuna ujumbe wa kutuma kwa AI"
      }, 400);
    }

    // Endesha Gemma 4 kupitia Cloudflare
    const result = await env.AI.run(
      "@cf/google/gemma-4-26b-a4b-it",
      {
        messages,
        max_completion_tokens: 1200,
        temperature: 0.7
      }
    );

    // Pata jibu la model
    let answer =
      result?.choices?.[0]?.message?.content ??
      result?.response ??
      result?.result ??
      "";

    if (Array.isArray(answer)) {
      answer = answer
        .map(part => part.text || "")
        .join("");
    }

    answer = String(answer || "").trim();

    if (!answer) {
      throw new Error("Model haikurudisha jibu.");
    }

    // Rudisha format ileile ambayo script.js inatarajia
    return json({
      candidates: [
        {
          content: {
            role: "model",
            parts: [
              { text: answer }
            ]
          },
          finishReason: "STOP"
        }
      ]
    });

  } catch (error) {
    console.error("Workers AI error:", error);

    return json({
      error: "TRUST AI imeshindwa kupata jibu. Jaribu tena."
    }, 502);
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    try {
      if (
        path.startsWith("/auth/") ||
        path.startsWith("/chats")
      ) {
        if (!env.DB) {
          return json({ error: "D1 database binding DB haipo" }, 500);
        }
      }

      if (path === "/auth/register" && request.method === "POST") {
        return await handleRegister(request, env);
      }

      if (path === "/auth/login" && request.method === "POST") {
        return await handleLogin(request, env);
      }

      if (path === "/auth/me" && request.method === "GET") {
        return await handleMe(request, env);
      }

      if (path === "/auth/logout" && request.method === "POST") {
        return await handleLogout(request, env);
      }

      if (
        path === "/chats" &&
        ["GET", "POST"].includes(request.method)
      ) {
        return await handleChats(request, env);
      }

      // Kuhifadhi na kusoma ujumbe
      const messageMatch = path.match(
        /^\/chats\/([a-f0-9-]+)\/messages$/i
      );

      if (
        messageMatch &&
        ["GET", "POST"].includes(request.method)
      ) {
        return await handleMessages(
          request,
          env,
          messageMatch[1]
        );
      }

      // Kufuta mazungumzo
      const chatMatch = path.match(
        /^\/chats\/([a-f0-9-]+)$/i
      );

      if (chatMatch && request.method === "DELETE") {
        return await handleDeleteChat(
          request,
          env,
          chatMatch[1]
        );
      }

      // TRUST AI
if (path === "/" && request.method === "POST") {
  return await handleTrustAI(request, env);
}

      return json({ error: "Njia haijapatikana" }, 404);

    } catch (error) {
      console.error("TRUST AI Worker error:", error);

      return json({
        error: "Hitilafu ya ndani. Jaribu tena."
      }, 500);
    }
  }
};
