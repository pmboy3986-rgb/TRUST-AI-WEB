
const WORKER_URL = "https://trust-ai-backend-870c.pmboy3986.workers.dev";

const TOKEN_KEY = "trust_ai_token";
const USER_KEY = "trust_ai_user";
const MAX_MESSAGES = 30;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

let token = localStorage.getItem(TOKEN_KEY) || "";
let currentUser = null;
let currentChatId = null;
let chatHistory = [];
let pichaIliyopo = null;
let inatuma = false;

const el = (id) => document.getElementById(id);

function hifadhiToken(value) {
  token = value || "";
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

function hifadhiUser(user) {
  currentUser = user || null;
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
}

function ujumbeWaHitilafu(error) {
  return error?.message || "Hitilafu imetokea. Jaribu tena.";
}

async function api(path, method = "GET", data = null) {
  const headers = {};

  if (data !== null) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(WORKER_URL + path, {
    method,
    headers,
    body: data !== null ? JSON.stringify(data) : undefined
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401) {
      hifadhiToken("");
      hifadhiUser(null);
    }
    throw new Error(result.error || result.message || "Ombi halikufanikiwa.");
  }

  return result;
}

// =============================
// KUONYESHA UKURASA
// =============================

function onyeshaLogin() {
  if (el("welcome-screen")) el("welcome-screen").style.display = "block";
  if (el("main-screen")) el("main-screen").style.display = "none";

  if (el("login-form")) el("login-form").style.display = "block";
  if (el("register-form")) el("register-form").style.display = "none";
}

function onyeshaRegister() {
  if (el("welcome-screen")) el("welcome-screen").style.display = "block";
  if (el("main-screen")) el("main-screen").style.display = "none";

  if (el("login-form")) el("login-form").style.display = "none";
  if (el("register-form")) el("register-form").style.display = "block";
}

function funguaProgramu() {
  if (el("welcome-screen")) el("welcome-screen").style.display = "none";
  if (el("main-screen")) el("main-screen").style.display = "flex";

  if (el("admin-badge")) {
    el("admin-badge").textContent =
      "TRUST AI • Karibu " + (currentUser?.username || "");
  }
}

// =============================
// USAJILI
// =============================

async function sajiliAkaunti(event) {
  if (event) event.preventDefault();

  const username = el("register-username")?.value.trim();
  const email = el("register-email")?.value.trim();
  const password = el("register-password")?.value;

  const message = el("register-message");

  if (!username || !email || !password) {
    if (message) message.textContent = "Jaza sehemu zote.";
    return;
  }

  if (password.length < 8) {
    if (message) message.textContent = "Password iwe na herufi zisizopungua 8.";
    return;
  }

  try {
    if (message) message.textContent = "Inatengeneza akaunti...";

    const result = await api("/auth/register", "POST", {
      username,
      email,
      password
    });

    if (!result.token || !result.user) {
      throw new Error(result.message || "Usajili haujakamilika.");
    }

    hifadhiToken(result.token);
    hifadhiUser(result.user);

    if (message) message.textContent = "";
    await funguaBaadaYaKuingia();

  } catch (error) {
    if (message) message.textContent = ujumbeWaHitilafu(error);
  }
}

// =============================
// KUINGIA
// =============================

async function ingiaAkaunti(event) {
  if (event) event.preventDefault();

  const email = el("login-email")?.value.trim();
  const password = el("login-password")?.value;
  const message = el("login-message");

  if (!email || !password) {
    if (message) message.textContent = "Weka email na password.";
    return;
  }

  try {
    if (message) message.textContent = "Inaingia...";

    const result = await api("/auth/login", "POST", {
      email,
      password
    });

    if (!result.token || !result.user) {
      throw new Error(result.message || "Imeshindikana kuingia.");
    }

    hifadhiToken(result.token);
    hifadhiUser(result.user);

    if (message) message.textContent = "";
    await funguaBaadaYaKuingia();

  } catch (error) {
    if (message) message.textContent = ujumbeWaHitilafu(error);
  }
}

// =============================
// KUANZA BAADA YA LOGIN
// =============================

async function funguaBaadaYaKuingia() {
  funguaProgramu();

  try {
    await pakiaHistoriaYaChats();

    if (!currentChatId) {
      await anzishaChatMpya();
    } else {
      await pakiaUjumbe(currentChatId);
    }
  } catch (error) {
    console.error(error);
    onyeshaHitilafuChat(ujumbeWaHitilafu(error));
  }
}

// =============================
// KUKAGUA AKAUNTI
// =============================

async function anzaProgramu() {
  if (!token) {
    onyeshaLogin();
    return;
  }

  try {
    const result = await api("/auth/me");

    if (!result.user) throw new Error("Akaunti haijathibitishwa.");

    hifadhiUser(result.user);
    await funguaBaadaYaKuingia();

  } catch (error) {
    hifadhiToken("");
    hifadhiUser(null);
    onyeshaLogin();
  }
}

// =============================
// HISTORIA YA CHATS
// =============================

async function pakiaHistoriaYaChats() {
  const result = await api("/chats");
  const chats = result.chats || [];

  choraOrodhaYaHistoria(chats);

  if (chats.length > 0) {
    currentChatId = chats[0].id;
  } else {
    currentChatId = null;
  }
}

function choraOrodhaYaHistoria(chats = []) {
  const list = el("orodha-historia");
  if (!list) return;

  list.textContent = "";

  chats.forEach((chat) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "historia-item";
    item.textContent = chat.title || "Mazungumzo mapya";

    item.addEventListener("click", async () => {
      currentChatId = chat.id;
      await pakiaUjumbe(chat.id);
      fungaMenyu();
    });

    list.appendChild(item);
  });
}

// =============================
// KUTENGENEZA CHAT MPYA
// =============================

async function anzishaChatMpya() {
  try {
    const result = await api("/chats", "POST", {
      title: "Mazungumzo mapya"
    });

    if (!result.chat?.id) {
      throw new Error("Chat mpya haikuundwa.");
    }

    currentChatId = result.chat.id;
    chatHistory = [];

    safishaChatScreen();
    await pakiaHistoriaYaChats();

    currentChatId = result.chat.id;
    safishaChatScreen();
ondoaFikra();
  } catch (error) {
    onyeshaHitilafuChat(ujumbeWaHitilafu(error));
  }
}

// =============================
// KUPAKIA UJUMBE WA CHAT
// =============================

async function pakiaUjumbe(chatId) {
  const result = await api(`/chats/${chatId}/messages`);
  const messages = result.messages || [];

  chatHistory = [];

  safishaChatScreen();

  messages.forEach((message) => {
    const role = message.role === "user" ? "user" : "model";

    chatHistory.push({
      role,
      parts: [{ text: message.content || "" }]
    });

    onyeshaUjumbe(role, message.content || "");
  });
}

// =============================
// KUHIFADHI UJUMBE KWENYE D1
// =============================

async function hifadhiUjumbe(role, content) {
  if (!currentChatId) {
    await anzishaChatMpya();
  }

  if (!currentChatId) {
    throw new Error("Hakuna chat inayopatikana.");
  }

  return await api(`/chats/${currentChatId}/messages`, "POST", {
    role,
    content
  });
}


// =============================
// KUSOMA MAJIBU KWA SAUTI
// =============================

function somaKwaSauti(maandishi) {
  if (!("speechSynthesis" in window)) {
    alert("Simu au browser hii haiungi mkono kusoma kwa sauti.");
    return;
  }

  window.speechSynthesis.cancel();

  const sauti = new SpeechSynthesisUtterance(maandishi);
  sauti.lang = "sw-TZ";
  sauti.rate = 0.9;
  sauti.pitch = 1;

  const voices = window.speechSynthesis.getVoices();

  const sautiYaKiswahili = voices.find(v =>
    v.lang.toLowerCase().startsWith("sw")
  );

  if (sautiYaKiswahili) {
    sauti.voice = sautiYaKiswahili;
  }

  window.speechSynthesis.speak(sauti);
}

// =============================
// KUONYESHA UJUMBE
// =============================

function onyeshaUjumbe(role, content, pichaDataUrl = null) {
  const box = el("chat-box");
  if (!box) return;

  const message = document.createElement("div");
  message.className =
    role === "user" ? "ujumbe-user" : "ujumbe-ai";

  if (content) {
    const text = document.createElement("div");
    text.textContent = content;
    message.appendChild(text);
  }

  if (pichaDataUrl) {
    const img = document.createElement("img");
    img.src = pichaDataUrl;
    img.alt = "Picha iliyotumwa";
    img.style.maxWidth = "220px";
    img.style.width = "100%";
    img.style.height = "auto";
    img.style.display = "block";
    img.style.borderRadius = "12px";
    img.style.marginTop = "8px";

    message.appendChild(img);
  }

  // Kitufe cha kusikiliza majibu ya TRUST AI
  if (role !== "user" && content) {
    const controls = document.createElement("div");
    controls.style.marginTop = "10px";

    const speakButton = document.createElement("button");
    speakButton.type = "button";
    speakButton.textContent = "🔊 Sikiliza";
    speakButton.onclick = () => somaKwaSauti(content);

    const stopButton = document.createElement("button");
    stopButton.type = "button";
    stopButton.textContent = "⏹ Simamisha";
    stopButton.style.marginLeft = "8px";
    stopButton.onclick = () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };

    controls.appendChild(speakButton);
    controls.appendChild(stopButton);
    message.appendChild(controls);
  }

  box.appendChild(message);
  box.scrollTop = box.scrollHeight;
}

function safishaChatScreen() {
  const box = el("chat-box");
  if (box) box.textContent = "";
}

function onyeshaHitilafuChat(message) {
  onyeshaUjumbe("model", "TRUST AI: " + message);
}

// =============================
// KAMUSI BINAFSI YA MTUMIAJI
// =============================

function kamusiKey() {
  return "trust_ai_kamusi_" + (currentUser?.id || "guest");
}

function somaKamusi() {
  try {
    return JSON.parse(localStorage.getItem(kamusiKey()) || "{}");
  } catch {
    return {};
  }
}

function hifadhiKamusi(data) {
  localStorage.setItem(kamusiKey(), JSON.stringify(data));
}

async function jaribuKamusi(swali) {
  const text = swali.trim();
  const lower = text.toLowerCase();

  if (lower.startsWith("jifunze:")) {
    const sehemu = text.substring(8).split("=");
    if (sehemu.length < 2) {
      return "Tumia mfano: jifunze: swali = jibu";
    }

    const key = sehemu[0].trim().toLowerCase();
    const answer = sehemu.slice(1).join("=").trim();

    if (!key || !answer) return "Andika swali na jibu.";

    const kamusi = somaKamusi();
    kamusi[key] = answer;
    hifadhiKamusi(kamusi);

    return "Nimehifadhi maarifa haya kwenye kamusi yako binafsi.";
  }

  if (lower.startsWith("sahau:")) {
    const key = text.substring(6).trim().toLowerCase();
    const kamusi = somaKamusi();

    if (kamusi[key]) {
      delete kamusi[key];
      hifadhiKamusi(kamusi);
      return "Nimeondoa maarifa hayo kwenye kamusi yako.";
    }

    return "Sijapata maarifa hayo kwenye kamusi yako.";
  }

  const kamusi = somaKamusi();
  return kamusi[lower] || null;
}

// =============================
// GEMINI
// =============================

async function ombaJibuKwaGemini(contentsZaKutuma) {
  const response = await fetch(WORKER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      systemInstruction: {
        
parts: [{
  text:
    "Wewe ni TRUST AI, msaidizi wa kidijitali na mradi ulioanzishwa na kumilikiwa na Trust Music Baby. " +

    "UTAMBULISHO WAKO RASMI: " +
    "Jina lako ni TRUST AI. Mwanzilishi na mmiliki wa mradi ni Trust Music Baby. " +
    "Usidai kuwa mradi hauna mmiliki au unaongozwa na timu ya wataalamu ikiwa huna ushahidi wa hilo. " +

    "TEKNOLOJIA YAKO: " +
    "Unatumia teknolojia ya Gemini AI kupitia Cloudflare Worker. " +
    "Usijidai kuwa umetengenezwa na OpenAI au kampuni nyingine. " +

    "HISTORIA YAKO: " +
    "TRUST AI ni mradi mpya unaoendelea kutengenezwa na kuboreshwa. " +
    "Usibuni tarehe ya kuzinduliwa, majina ya watengenezaji wengine, " +
    "taasisi, mafanikio au historia ambayo hujapewa. " +

    "NAMNA YA KUJIBU: " +
    "Jibu kwa Kiswahili kizuri pale inapofaa. " +
    "Kuwa msaidizi mwenye heshima, mkweli, mwenye kueleweka na manufaa. " +
    "Usibuni taarifa. Kama hujui jambo, sema wazi kuwa hulijui. " +
    "Usijibu kwa kujirudia bila sababu. " +
    "Toa majibu ya moja kwa moja na yanayoeleweka."
}]

      },
      contents: contentsZaKutuma
    })
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result.error || "Gemini imeshindwa kutoa jibu."
    );
  }

  const answer =
    result.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

  if (!answer) {
    throw new Error("TRUST AI haikupata jibu.");
  }

  return answer;
}

// =============================
// KUTUMA UJUMBE
// =============================

async function tumaUjumbe() {
  if (inatuma) return;

  const input = el("swali");
  const swali = input?.value.trim();

  if (!swali && !pichaIliyopo) return;

  inatuma = true;

  const button = document.querySelector(".btn-tuma");
  if (button) button.disabled = true;

  if (input) input.value = "";

  try {
    if (!currentChatId) {
      await anzishaChatMpya();
    }

    const maandishi = swali || "Nisaidie kuelewa picha hii.";

    onyeshaUjumbe(
  "user",
  maandishi,
  pichaIliyopo
    ? `data:${pichaIliyopo.mimeType};base64,${pichaIliyopo.data}`
    : null
);

    const jibuLaKamusi = await jaribuKamusi(maandishi);

    if (jibuLaKamusi) {ondoaFikra();
      onyeshaUjumbe("model", jibuLaKamusi);
      await hifadhiUjumbe("model", jibuLaKamusi);

      chatHistory.push(
        { role: "user", parts: [{ text: maandishi }] },
        { role: "model", parts: [{ text: jibuLaKamusi }] }
      );

      pichaIliyopo = null;
      return;
    }

    const contents = [...chatHistory];

    const parts = [{ text: maandishi }];

    if (pichaIliyopo) {
      parts.push({
        inlineData: {
          mimeType: pichaIliyopo.mimeType,
          data: pichaIliyopo.data
        }
      });
    }

    contents.push({
      role: "user",
      parts
    });

    const jibu = await ombaJibuKwaGemini(
      contents.slice(-MAX_MESSAGES)
    );ondoaFikra();

    onyeshaUjumbe("model", jibu);
    await hifadhiUjumbe("model", jibu);

    chatHistory.push(
      { role: "user", parts: [{ text: maandishi }] },
      { role: "model", parts: [{ text: jibu }] }
    );

    if (chatHistory.length > MAX_MESSAGES) {
      chatHistory = chatHistory.slice(-MAX_MESSAGES);
    }

    pichaIliyopo = null;

  } catch (error) {
    onyeshaHitilafuChat(ujumbeWaHitilafu(error));
  } finally {
    inatuma = false;
    if (button) button.disabled = false;
  }
}

// =============================
// PICHA
// =============================

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.split(",")[1];

      if (!base64) {
        reject(new Error("Imeshindwa kusoma picha."));
        return;
      }

      resolve(base64);
    };

    reader.onerror = () => reject(
      new Error("Hitilafu wakati wa kusoma picha.")
    );

    reader.readAsDataURL(file);
  });
}

async function chaguaPicha(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  try {
    if (!file.type.startsWith("image/")) {
      throw new Error("Chagua faili la picha.");
    }

    if (file.size > MAX_IMAGE_SIZE) {
      throw new Error("Picha iwe chini ya MB 5.");
    }

    const base64 = await fileToBase64(file);

    pichaIliyopo = {
      data: base64,
      mimeType: file.type
    };

    onyeshaUjumbe("model", "Picha imechaguliwa. Andika swali lako kisha bonyeza Tuma.");

  } catch (error) {
    onyeshaHitilafuChat(ujumbeWaHitilafu(error));
  }

  event.target.value = "";
}

// =============================
// KUFUTA CHAT
// =============================

async function futaChat() {
  if (!currentChatId) return;

  const idYaChat = currentChatId;

  try {
    await api(`/chats/${idYaChat}`, "DELETE");

    currentChatId = null;
    chatHistory = [];

    safishaChatScreen();
    await pakiaHistoriaYaChats();

    if (!currentChatId) {
      await anzishaChatMpya();
    } else {
      await pakiaUjumbe(currentChatId);
    }

  } catch (error) {
    onyeshaHitilafuChat(ujumbeWaHitilafu(error));
  }
}

// =============================
// KUTOKA KWENYE AKAUNTI
// =============================

async function tokaAkaunti() {
  try {
    if (token) await api("/auth/logout", "POST");
  } catch (error) {
    console.warn("Logout:", error);
  }

  hifadhiToken("");
  hifadhiUser(null);

  currentChatId = null;
  chatHistory = [];
  pichaIliyopo = null;

  onyeshaLogin();
}

// =============================
// MENU NA VITU VYA HTML
// =============================

function fungaMenyu() {
  if (el("sidebar-drawer")) {
    el("sidebar-drawer").classList.remove("active");
  }

  if (el("sidebar-backdrop")) {
    el("sidebar-backdrop").classList.remove("active");
  }
}

function fungaAuFunguaMenyu() {
  if (el("sidebar-drawer")) {
    el("sidebar-drawer").classList.toggle("active");
  }

  if (el("sidebar-backdrop")) {
    el("sidebar-backdrop").classList.toggle("active");
  }
}

function ulizaHaraka(text) {
  if (el("swali")) {
    el("swali").value = text;
    tumaUjumbe();
  }
}

function angaliaEnter(event) {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    tumaUjumbe();
  }
}

// =============================
// KUUNGANISHA HTML
// =============================

window.sajiliAkaunti = sajiliAkaunti;
window.ingiaAkaunti = ingiaAkaunti;
window.tumaUjumbe = tumaUjumbe;
window.futaChat = futaChat;
window.tokaAkaunti = tokaAkaunti;
window.anzishaChatMpya = anzishaChatMpya;
window.fungaMenyu = fungaMenyu;
window.fungaAuFunguaMenyu = fungaAuFunguaMenyu;
window.ulizaHaraka = ulizaHaraka;
window.angaliaEnter = angaliaEnter;
window.chaguaPicha = chaguaPicha;
window.onyeshaLogin = onyeshaLogin;
window.onyeshaRegister = onyeshaRegister;

document.addEventListener("DOMContentLoaded", () => {
  el("login-form")?.addEventListener("submit", ingiaAkaunti);
  el("register-form")?.addEventListener("submit", sajiliAkaunti);

  el("show-login")?.addEventListener("click", onyeshaLogin);
  el("show-register")?.addEventListener("click", onyeshaRegister);

  el("logout-button")?.addEventListener("click", tokaAkaunti);

  document.querySelector(".btn-tuma")
    ?.addEventListener("click", tumaUjumbe);

  document.querySelector(".btn-futa")
    ?.addEventListener("click", futaChat);

  document.querySelector(".btn-picha")
    ?.addEventListener("click", () => el("picha-input")?.click());

  el("picha-input")?.addEventListener("change", chaguaPicha);
  el("swali")?.addEventListener("keydown", angaliaEnter);

  el("sidebar-backdrop")
    ?.addEventListener("click", fungaMenyu);

  anzaProgramu();
});
// =============================
// TRUST AI - MIC RECORDER
// =============================

let recognition = null;
let micInarekodi = false;

function anzishaMic() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  const status = document.getElementById("mic-status");
  const input = document.getElementById("swali");
  const button = document.getElementById("mic-button");

  if (!SpeechRecognition) {
    if (status) {
      status.textContent =
        "Browser hii haiungi mkono kurekodi sauti. Jaribu Chrome.";
    }
    return;
  }

  if (micInarekodi) {
    recognition?.stop();
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "sw-TZ";
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onstart = () => {
    micInarekodi = true;
    if (button) button.textContent = "⏹ Simamisha";
    if (status) status.textContent = "Nasikiliza... Ongea sasa.";
  };

  recognition.onresult = (event) => {
    let maandishi = "";

    for (let i = 0; i < event.results.length; i++) {
      maandishi += event.results[i][0].transcript + " ";
    }

    if (input) input.value = maandishi.trim();
  };

  recognition.onerror = (event) => {
    if (status) {
      status.textContent = "Tatizo la mic: " + event.error;
    }
  };

  recognition.onend = () => {
    micInarekodi = false;
    if (button) button.textContent = "🎙️ Ongea";
    if (status && !status.textContent.startsWith("Tatizo")) {
      status.textContent = "Kurekodi kumemalizika.";
    }
  };

  try {
    recognition.start();
  } catch (error) {
    if (status) status.textContent = "Imeshindikana kuwasha mic.";
  }
}

document.getElementById("mic-button")
  ?.addEventListener("click", anzishaMic);
