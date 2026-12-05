import { supabase } from "./supabase.js";

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const id = q.get("app") || "";
const TYPES = {
  apk: ["fa-brands fa-android", "Android", "Download APK", "Open the file on your phone and allow installation from this source."],
  ipa: ["fa-brands fa-apple", "iPhone", "Download IPA", "Install with TestFlight, or with AltStore or Sideloadly if the file is not signed by Apple."],
  exe: ["fa-brands fa-windows", "Windows", "Download installer", "Run the installer on your computer."],
};

function detect() {
  const forced = q.get("p");
  if (forced && TYPES[forced]) return forced;
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "apk";
  if (/iphone|ipad|ipod/i.test(ua)) return "ipa";
  if (/windows/i.test(ua)) return "exe";
  return "";
}

function say(text) {
  $("view").hidden = true;
  $("state").hidden = false;
  $("state").querySelector("p").textContent = text;
}

function button(app, t) {
  const [ic, title, label, note] = TYPES[t];
  const a = document.createElement("a");
  a.className = "btn";
  a.href = `/api/download?id=${app.job_id}&type=${t}`;
  const i = document.createElement("i");
  i.className = ic;
  const s = document.createElement("span");
  s.textContent = title + " · " + label;
  const sm = document.createElement("small");
  sm.textContent = note;
  s.appendChild(sm);
  a.append(i, s);
  return a;
}

async function main() {
  if (!/^[a-f0-9]{16}$/.test(id)) return say("This link is not valid.");
  const { data, error } = await supabase.rpc("get_app", { p_share: id });
  const app = Array.isArray(data) ? data[0] : data;
  if (error || !app) return say("App not found. The link may be old.");
  document.title = app.name + " | IDT";
  $("appName").textContent = app.name;
  $("appTitle").textContent = app.name;
  $("appVer").textContent = "Version " + app.version;
  $("appDate").textContent = "Updated " + new Date(app.updated_at).toLocaleDateString();
  if (app.icon) $("appIcon").src = app.icon;
  else $("appIcon").hidden = true;
  const files = app.files || {};
  const all = Object.keys(TYPES).filter((t) => files[t]);
  const mine = detect();
  const box = $("platforms");

  function showAll() {
    box.replaceChildren(...all.map((t) => button(app, t)));
  }

  if (!all.length) {
    box.innerHTML = '<p class="hint">No files are ready yet.</p>';
  } else if (mine && files[mine]) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "btn ghost";
    more.textContent = "Other devices";
    more.onclick = showAll;
    box.replaceChildren(button(app, mine));
    if (all.length > 1) box.appendChild(more);
  } else if (mine) {
    box.innerHTML = '<p class="hint">This update has no file for your device yet.</p>';
  } else {
    showAll();
  }
  $("state").hidden = true;
  $("view").hidden = false;
}

main();
