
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

// =============================
// KUHIFADHI AKAUNTI
// =============================

function hifadhiToken(value) {
  token = value || "";

  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

function hifadhiUser(user) {
  currentUser = user || null;

  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }
}

function ujumbeWaHitilafu(error) {
  return error?.message || "Hitilafu imetokea. Jaribu tena.";
}

// =============================
// API CONNECTION
// =============================

async function api(path, method = "GET", data = null) {
  const headers = {};

  if (data !== null) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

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

    throw new Error(
      result.error ||
      result.message ||
      "Ombi halikufanikiwa."
    );
  }

  return result;
}

// =============================
// KUONYESHA UKURASA
// =============================


function onyeshaLanding() {
  if (el("splash-screen")) {
    el("splash-screen").style.display = "none";
  }

  if (el("welcome-screen")) {
    el("welcome-screen").style.display = "block";
  }

  if (el("landing-screen")) {
    el("landing-screen").style.display = "block";
  }

  if (el("auth-container")) {
    el("auth-container").style.display = "none";
  }

  if (el("main-screen")) {
    el("main-screen").style.display = "none";
  }
}

function onyeshaLogin() {
  if (el("splash-screen")) {
    el("splash-screen").style.display = "none";
  }

  if (el("welcome-screen")) {
    el("welcome-screen").style.display = "block";
  }

  if (el("landing-screen")) {
    el("landing-screen").style.display = "none";
  }

  if (el("auth-container")) {
    el("auth-container").hidden = false;
    el("auth-container").style.display = "block";
  }

  if (el("main-screen")) {
    el("main-screen").style.display = "none";
  }

  if (el("login-form")) {
    el("login-form").hidden = false;
    el("login-form").style.display = "block";
  }

  if (el("register-form")) {
    el("register-form").hidden = true;
    el("register-form").style.display = "none";
  }
}

function onyeshaRegister() {
  if (el("splash-screen")) {
    el("splash-screen").style.display = "none";
  }

  if (el("welcome-screen")) {
    el("welcome-screen").style.display = "block";
  }

  if (el("landing-screen")) {
    el("landing-screen").style.display = "none";
  }

  if (el("auth-container")) {
    el("auth-container").hidden = false;
    el("auth-container").style.display = "block";
  }

  if (el("main-screen")) {
    el("main-screen").style.display = "none";
  }

  if (el("login-form")) {
    el("login-form").hidden = true;
    el("login-form").style.display = "none";
  }

  if (el("register-form")) {
    el("register-form").hidden = false;
    el("register-form").style.display = "block";
  }
}

function funguaProgramu() {
  if (el("splash-screen")) {
    el("splash-screen").style.display = "none";
  }

  if (el("welcome-screen")) {
    el("welcome-screen").style.display = "none";
  }

  if (el("main-screen")) {
    el("main-screen").style.display = "flex";
  }

  if (el("admin-badge")) {
    el("admin-badge").textContent =
      "TRUST AI • Karibu " +
      (currentUser?.username || "");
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
    if (message) {
      message.textContent =
        "Password iwe na herufi zisizopungua 8.";
    }
    return;
  }

  try {
    if (message) {
      message.textContent = "Inatengeneza akaunti...";
    }

    const result = await api("/auth/register", "POST", {
      username,
      email,
      password
    });

    if (!result.token || !result.user) {
      throw new Error(
        result.message || "Usajili haujakamilika."
      );
    }

    hifadhiToken(result.token);
    hifadhiUser(result.user);

    if (message) message.textContent = "";

    await funguaBaadaYaKuingia();

  } catch (error) {
    if (message) {
      message.textContent = ujumbeWaHitilafu(error);
    }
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
    if (message) {
      message.textContent = "Weka email na password.";
    }
    return;
  }

  try {
    if (message) message.textContent = "Inaingia...";

    const result = await api("/auth/login", "POST", {
      email,
      password
    });

    if (!result.token || !result.user) {
      throw new Error(
        result.message || "Imeshindikana kuingia."
      );
    }

    hifadhiToken(result.token);
    hifadhiUser(result.user);

    if (message) message.textContent = "";

    await funguaBaadaYaKuingia();

  } catch (error) {
    if (message) {
      message.textContent = ujumbeWaHitilafu(error);
    }
  }
}

// =============================
// UKURASA WA MWANZO WA TRUST AI
// =============================

function onyeshaSplashKishaAnza() {
  const splash = el("splash-screen");

  if (splash) {
    splash.style.display = "flex";
  }

  if (el("welcome-screen")) {
    el("welcome-screen").style.display = "none";
  }

  if (el("main-screen")) {
    el("main-screen").style.display = "none";
  }

  setTimeout(() => {
    if (splash) {
      splash.style.display = "none";
    }

    anzaProgramu();
  }, 2000);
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
    onyeshaLanding();
    return;
  }

  console.log("ANZA PROGRAMU IMEFANYA KAZI");

  try {
    const result = await api("/auth/me");

    if (!result.user) {
      throw new Error("Akaunti haijathibitishwa.");
    }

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
    item.className = "kipengele-historia";
    item.textContent =
      chat.title || "Mazungumzo mapya";

    item.addEventListener("click", async () => {
      try {
        currentChatId = chat.id;
        await pakiaUjumbe(chat.id);
        fungaMenyu();
      } catch (error) {
        onyeshaHitilafuChat(ujumbeWaHitilafu(error));
      }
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

  } catch (error) {
    onyeshaHitilafuChat(ujumbeWaHitilafu(error));
  }
}

// =============================
// KUPAKIA UJUMBE WA CHAT
// =============================

async function pakiaUjumbe(chatId) {
  const result = await api(
    `/chats/${chatId}/messages`
  );

  const messages = result.messages || [];

  chatHistory = [];

  safishaChatScreen();

  messages.forEach((message) => {
    const role =
      message.role === "user" ? "user" : "model";

    chatHistory.push({
      role,
      parts: [{ text: message.content || "" }]
    });

    onyeshaUjumbe(
      role,
      message.content || ""
    );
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

  return await api(
    `/chats/${currentChatId}/messages`,
    "POST",
    {
      role,
      content
    }
  );
}

// =============================
// KUSAFISHA CHAT SCREEN
// =============================

function safishaChatScreen() {
  const box = el("chat-box");

  if (!box) return;

  box.innerHTML = "";
}

// =============================
// KUONYESHA HITILAFU
// =============================

function onyeshaHitilafuChat(maandishi) {
  onyeshaUjumbe(
    "model",
    "Hitilafu: " + maandishi
  );
}

// =============================
// SAUTI YA TRUST AI
// =============================

function somaKwaSauti(maandishi) {
  if (!("speechSynthesis" in window)) {
    alert("Browser yako haiungi mkono sauti.");
    return;
  }

  window.speechSynthesis.cancel();

  const vipande = maandishi.split(/(TRUST\s+AI)/gi);
  const voices = window.speechSynthesis.getVoices();

  vipande.forEach((kipande) => {
    if (!kipande) return;

    const niJina = /^TRUST\s+AI$/i.test(kipande);

    const sauti = new SpeechSynthesisUtterance(
      niJina ? "Trust A I" : kipande
    );

    sauti.lang = niJina ? "en-US" : "sw-TZ";
    sauti.rate = 0.9;
    sauti.pitch = 1;

    const voice = voices.find((v) =>
      niJina
        ? v.lang.toLowerCase().startsWith("en")
        : v.lang.toLowerCase().startsWith("sw")
    );

    if (voice) {
      sauti.voice = voice;
    }

    window.speechSynthesis.speak(sauti);
  });
}

// =============================
// MICROPHONE
// =============================

let utambuziSauti = null;

function anzaKusikiliza() {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert(
      "Browser hii haiungi mkono microphone. Jaribu Chrome."
    );
    return;
  }

  const input = el("swali");

  if (!input) return;

  utambuziSauti = new SpeechRecognition();

  utambuziSauti.lang = "sw-TZ";
  utambuziSauti.continuous = false;
  utambuziSauti.interimResults = false;

  const mic = el("btn-mic");

  utambuziSauti.onstart = () => {
    if (mic) mic.textContent = "🔴";
  };

  utambuziSauti.onresult = (event) => {
    const maandishi =
      event.results[0][0].transcript;

    input.value = input.value
      ? input.value + " " + maandishi
      : maandishi;
  };

  utambuziSauti.onerror = (event) => {
    alert("Tatizo la microphone: " + event.error);
  };

  utambuziSauti.onend = () => {
    if (mic) mic.textContent = "🎙️";
  };

  utambuziSauti.start();
}

// =============================
// KUONYESHA UJUMBE
// =============================

function onyeshaUjumbe(
  role,
  content,
  pichaDataUrl = null
) {
  const box = el("chat-box");

  if (!box) return;

  const message = document.createElement("div");

  message.className =
    role === "user"
      ? "ujumbe-user"
      : "ujumbe-ai";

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
      window.speechSynthesis.cancel();
    };

    controls.appendChild(speakButton);
    controls.appendChild(stopButton);

    message.appendChild(controls);
  }

  box.appendChild(message);
  box.scrollTop = box.scrollHeight;
}

// =============================
// KAMUSI BINAFSI
// =============================

function kamusiKey() {
  return (
    "trust_ai_kamusi_" +
    (currentUser?.id || "guest")
  );
}

function somaKamusi() {
  try {
    return JSON.parse(
      localStorage.getItem(kamusiKey()) || "{}"
    );
  } catch {
    return {};
  }
}

function hifadhiKamusi(data) {
  localStorage.setItem(
    kamusiKey(),
    JSON.stringify(data)
  );
}

// =============================
// MENU YA ZIADA
// =============================

function funguaMenuPlus() {
  const menu = el("menu-plus");

  if (!menu) return;

  menu.hidden = !menu.hidden;
}

// =============================
// KAMUSI: JIFUNZE NA SAHAU
// =============================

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

    if (!key || !answer) {
      return "Andika swali na jibu.";
    }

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
// KUUNGANISHA TRUST AI NA WORKER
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
            "Unatumia teknolojia ya Cloudflare Workers AI kupitia Cloudflare Worker. " +
            "Usitoe madai yasiyo sahihi kuhusu chanzo au teknolojia inayokuendesha. " +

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
      result.error || "TRUST AI imeshindwa kutoa jibu."
    );
  }

  const answer =
    result.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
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

  if (button) {
    button.disabled = true;
    button.innerHTML = '<span class="mshale-inazunguka">↑</span>';
    button.setAttribute("aria-label", "AI inachakata");
  }

  if (input) input.value = "";

  try {
    if (!currentChatId) {
      await anzishaChatMpya();
    }

    if (!currentChatId) {
      throw new Error("Chat haipatikani.");
    }

    const maandishi =
      swali || "Nisaidie kuelewa picha hii.";

    const pichaDataUrl = pichaIliyopo
      ? `data:${pichaIliyopo.mimeType};base64,${pichaIliyopo.data}`
      : null;

    onyeshaUjumbe(
      "user",
      maandishi,
      pichaDataUrl
    );

    const jibuLaKamusi = pichaIliyopo
      ? null
      : await jaribuKamusi(maandishi);

    if (jibuLaKamusi) {
      onyeshaUjumbe("model", jibuLaKamusi);

      await hifadhiUjumbe("user", maandishi);
      await hifadhiUjumbe("model", jibuLaKamusi);

      chatHistory.push(
        {
          role: "user",
          parts: [{ text: maandishi }]
        },
        {
          role: "model",
          parts: [{ text: jibuLaKamusi }]
        }
      );

      pichaIliyopo = null;

      return;
    }

    const contents = [...chatHistory];

    const parts = [{
      text: maandishi
    }];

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
    );

    onyeshaUjumbe("model", jibu);

    await hifadhiUjumbe("user", maandishi);
    await hifadhiUjumbe("model", jibu);

    chatHistory.push(
      {
        role: "user",
        parts
      },
      {
        role: "model",
        parts: [{ text: jibu }]
      }
    );

    if (chatHistory.length > MAX_MESSAGES) {
      chatHistory = chatHistory.slice(-MAX_MESSAGES);
    }

    pichaIliyopo = null;

  } catch (error) {
    onyeshaHitilafuChat(
      ujumbeWaHitilafu(error)
    );

  } finally {
    inatuma = false;

    if (button) {
      button.disabled = false;
      button.innerHTML = "↑";
      button.setAttribute("aria-label", "Tuma ujumbe");
    }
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

    reader.onerror = () => {
      reject(
        new Error("Hitilafu wakati wa kusoma picha.")
      );
    };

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

    onyeshaUjumbe(
      "model",
      "Picha imechaguliwa.",
      `data:${pichaIliyopo.mimeType};base64,${pichaIliyopo.data}`
    );

  } catch (error) {
    onyeshaHitilafuChat(
      ujumbeWaHitilafu(error)
    );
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
    await api(
      `/chats/${idYaChat}`,
      "DELETE"
    );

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
    onyeshaHitilafuChat(
      ujumbeWaHitilafu(error)
    );
  }
}

// =============================
// KUTOKA KWENYE AKAUNTI
// =============================

async function tokaAkaunti() {
  try {
    if (token) {
      await api("/auth/logout", "POST");
    }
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
// MENU YA SIDEBAR
// =============================

function fungaMenyu() {
  const drawer = el("sidebar-drawer");
  const backdrop = el("sidebar-backdrop");

  if (drawer) {
    drawer.classList.remove("wazi");
  }

  if (backdrop) {
    backdrop.classList.remove("active");
  }
}

function fungaAuFunguaMenyu() {
  const drawer = el("sidebar-drawer");
  const backdrop = el("sidebar-backdrop");

  if (drawer) {
    drawer.classList.toggle("wazi");
  }

  if (backdrop) {
    backdrop.classList.toggle("active");
  }
}

// =============================
// QUICK ACTIONS
// =============================

function ulizaHaraka(maandishi) {
  const input = el("swali");

  if (!input) return;

  input.value = maandishi;

  tumaUjumbe();
}

function angaliaEnter(event) {
  if (
    event.key === "Enter" &&
    !event.shiftKey
  ) {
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
window.anzaKusikiliza = anzaKusikiliza;
window.funguaMenuPlus = funguaMenuPlus;

console.log("TRUST AI SCRIPT IMEFUNGUKA");

// =============================
// KUANZISHA EVENTS
// =============================

function unganishaEvents() {
  el("login-form")?.addEventListener(
    "submit",
    ingiaAkaunti
  );

  el("register-form")?.addEventListener(
    "submit",
    sajiliAkaunti
  );

  el("show-login")?.addEventListener(
    "click",
    onyeshaLogin
  );

  el("show-register")?.addEventListener(
    "click",
    onyeshaRegister
  );
el("landing-login")?.addEventListener(
  "click",
  onyeshaLogin
);

el("landing-register")?.addEventListener(
  "click",
  onyeshaRegister
);
  el("logout-button")?.addEventListener(
    "click",
    tokaAkaunti
  );

  document.querySelector(".btn-tuma")
    ?.addEventListener("click", tumaUjumbe);

  document.querySelector(".btn-futa")
    ?.addEventListener("click", futaChat);

  document.querySelector(".btn-picha")
    ?.addEventListener("click", () => {
      el("picha-input")?.click();
    });

  el("btn-mic")?.addEventListener(
    "click",
    anzaKusikiliza
  );

  el("picha-input")?.addEventListener(
    "change",
    chaguaPicha
  );

  el("swali")?.addEventListener(
    "keydown",
    angaliaEnter
  );

  el("sidebar-backdrop")?.addEventListener(
    "click",
    fungaMenyu
  );

   onyeshaSplashKishaAnza(); 
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    unganishaEvents
  );
} else {
  unganishaEvents();
}
