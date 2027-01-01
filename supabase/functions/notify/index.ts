// FRUWA · envoi des notifications (Supabase Edge Function « notify »)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

// Seuls le site FRUWA et les applis iPhone/Android peuvent appeler cette fonction depuis un navigateur
const ORIGINS = ["https://fruwa.fr", "https://www.fruwa.fr", "https://fruwa-appli.fruwa.workers.dev", "https://b2a-wahil.github.io", "capacitor://localhost", "https://localhost", "http://localhost"];
let cors: Record<string, string> = {};
const corsFor = (req: Request) => {
  const o = req.headers.get("Origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const recent = (t: string | null | undefined, minutes: number) => !!t && Date.now() - new Date(t).getTime() < minutes * 60000;
const eur = (c: number) => (Math.round(c) / 100).toFixed(2).replace(".", ",") + " €";
// ---------- iPhone : envoi par Apple (APNs) ----------
// Secrets à créer dans Supabase (Edge Functions › Secrets) une fois le compte Apple Developer ouvert :
// APNS_KEY_ID, APNS_TEAM_ID, APNS_PRIVATE_KEY (contenu du fichier .p8), et APNS_SANDBOX=1 tant que l'appli est lancée depuis Xcode.
// Sans ces secrets, seules les notifications web partent (rien ne casse).
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
let apnsJwt: { t: Promise<string>; at: number; id: string } | null = null;
function apnsToken(kid: string, team: string, pem: string) {
  const id = kid + team + pem;                                               // Apple veut un jeton de moins d'une heure, refait si la clé change
  if (!apnsJwt || apnsJwt.id !== id || Date.now() - apnsJwt.at > 45 * 60000) apnsJwt = { t: makeApnsToken(kid, team, pem), at: Date.now(), id };
  apnsJwt.t.catch(() => { apnsJwt = null; });
  return apnsJwt.t;
}
async function makeApnsToken(kid: string, team: string, pem: string) {
  const der = Uint8Array.from(atob(pem.replace(/\\n/g, "\n").replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const enc = (o: unknown) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const head = enc({ alg: "ES256", kid }) + "." + enc({ iss: team, iat: Math.floor(Date.now() / 1000) });
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(head)));
  return head + "." + b64u(sig);
}
// Renvoie "ok", "gone" (jeton à oublier) ou "fail".
// Un iPhone installé depuis Xcode a un jeton « sandbox », un iPhone installé depuis l'App Store ou TestFlight un jeton « production » :
// on essaie d'abord le serveur Apple indiqué par APNS_SANDBOX, puis l'autre si Apple répond que le jeton n'est pas de ce serveur.
// Ainsi, les deux marchent en même temps et aucun jeton de client n'est effacé par erreur.
async function apnsSend(token: string, title: string, body: string): Promise<"ok" | "gone" | "fail"> {
  const kid = Deno.env.get("APNS_KEY_ID"), team = Deno.env.get("APNS_TEAM_ID"), pem = Deno.env.get("APNS_PRIVATE_KEY");
  if (!kid || !team || !pem) return "fail";
  const hosts = Deno.env.get("APNS_SANDBOX") === "1" ? ["api.sandbox.push.apple.com", "api.push.apple.com"] : ["api.push.apple.com", "api.sandbox.push.apple.com"];
  let bad = 0;
  for (const host of hosts) {
    const r = await fetch(`https://${host}/3/device/${token}`, {
      method: "POST",
      headers: { authorization: `bearer ${await apnsToken(kid, team, pem)}`, "apns-topic": Deno.env.get("APNS_BUNDLE_ID") || "fr.fruwa.app",
        "apns-push-type": "alert", "apns-priority": "10", "apns-expiration": String(Math.floor(Date.now() / 1000) + 86400) },
      body: JSON.stringify({ aps: { alert: { title, body }, sound: "default" } }),
    });
    if (r.ok) return "ok";
    const reason = (await r.json().catch(() => ({}))).reason || "";
    if (reason === "BadDeviceToken") { bad++; continue; }                     // jeton de l'autre serveur : on essaie l'autre
    if (r.status === 410 || reason === "DeviceTokenNotForTopic") return "gone";
    if (r.status === 403) apnsJwt = null;                                     // jeton Apple refusé : on en refait un au prochain envoi
    console.error("APNs", host, r.status, reason);
    return "fail";
  }
  return bad === hosts.length ? "gone" : "fail";
}

const STATUS: Record<string, string> = {
  "À préparer": "est en préparation.",
  "En livraison": "est en route !",
  "Livrée": "est livrée. Merci ! Donnez-nous votre avis dans l'appli, onglet Commandes.",
  "Annulée": "a été annulée.",
};

Deno.serve(async (req) => {
  cors = corsFor(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    // Clés d'envoi : créées une seule fois, gardées dans la base (jamais montrées)
    let { data: k } = await db.from("push_keys").select("*").eq("id", 1).maybeSingle();
    if (!k) {
      const v = webpush.generateVAPIDKeys();
      await db.from("push_keys").upsert({ id: 1, public_key: v.publicKey, private_key: v.privateKey }, { onConflict: "id", ignoreDuplicates: true });
      k = (await db.from("push_keys").select("*").eq("id", 1).single()).data;
    }
    const body = await req.json().catch(() => ({}));
    if (body.action === "key") return json({ key: k.public_key });

    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
    const { data: u } = await db.auth.getUser(jwt);
    const user = u?.user;
    if (!user) return json({ error: "Connectez-vous." }, 401);
    const role = (await db.from("staff").select("role").eq("user_id", user.id).maybeSingle()).data?.role || null;

    let only: string[] | null = null;                    // null = tout le monde ; sinon ces comptes seulement
    let title = "FRUWA", text = "", url = "./#app";
    if (body.action === "order") {
      const o = (await db.from("orders").select("*").eq("id", body.order_id).maybeSingle()).data;
      if (!o || o.user_id !== user.id) return json({ error: "Commande introuvable." }, 403);
      if (!recent(o.created_at, 10)) return json({ sent: 0 });   // pas de rappel en boucle d'une vieille commande
      const d = o.data || {};
      const total = (d.sub || 0) - (d.welcome || 0) - (d.promoDisc || 0) - (d.fwDisc || 0) + (d.fee || 0);
      const staff = ((await db.from("staff").select("user_id")).data || []).map((x: { user_id: string }) => x.user_id);
      if (!staff.length) return json({ sent: 0 });
      only = staff;
      title = `Nouvelle commande F-${1000 + o.id}`;
      text = `${eur(total)} · ${d.city || ""} · livraison le ${d.date || ""}`;
    } else if (body.action === "status") {
      if (!role) return json({ error: "Réservé à l'équipe." }, 403);
      const o = (await db.from("orders").select("id,user_id,status").eq("id", body.order_id).maybeSingle()).data;
      if (!o || !o.user_id || !STATUS[o.status]) return json({ sent: 0 });
      only = [o.user_id];
      text = `Votre commande F-${1000 + o.id} ${STATUS[o.status]}`;
    } else if (body.action === "modified") {
      const o = (await db.from("orders").select("*").eq("id", body.order_id).maybeSingle()).data;
      if (!o || o.user_id !== user.id) return json({ error: "Commande introuvable." }, 403);
      const d = o.data || {};
      if (!d.modified || !recent(d.modified, 10)) return json({ sent: 0 });
      const total = (d.sub || 0) - (d.welcome || 0) - (d.promoDisc || 0) - (d.fwDisc || 0) + (d.fee || 0);
      const staff = ((await db.from("staff").select("user_id")).data || []).map((x: { user_id: string }) => x.user_id);
      if (!staff.length) return json({ sent: 0 });
      only = staff;
      title = `Commande F-${1000 + o.id} modifiée`;
      text = `${eur(total)} · ${d.city || ""} · livraison le ${d.date || ""}${d.slot ? " (" + d.slot + ")" : ""}`;
    } else if (body.action === "arrive") {
      if (!role) return json({ error: "Réservé à l'équipe." }, 403);
      const o = (await db.from("orders").select("id,user_id,status").eq("id", body.order_id).maybeSingle()).data;
      if (!o || !o.user_id || o.status !== "En livraison") return json({ sent: 0 });
      only = [o.user_id];
      text = `Votre livreur arrive dans quelques minutes (commande F-${1000 + o.id}).`;
    } else if (body.action === "code") {
      // le livreur vient de taper le bon code de livraison : seul l'administrateur est prévenu
      if (!role) return json({ error: "Réservé à l'équipe." }, 403);
      const o = (await db.from("orders").select("id,data").eq("id", body.order_id).maybeSingle()).data;
      const ok = o?.data?.codeOk;
      if (!o || !ok || ok.by !== "code" || !recent(ok.at, 10)) return json({ sent: 0 });
      const admins = ((await db.from("staff").select("user_id").eq("role", "admin")).data || []).map((x: { user_id: string }) => x.user_id);
      if (!admins.length) return json({ sent: 0 });
      only = admins;
      title = `Code validé · F-${1000 + o.id}`;
      text = `${ok.name || "Le livreur"} a remis la commande : le client a donné le bon code.`;
    } else if (body.action === "review") {
      const o = (await db.from("orders").select("id,user_id").eq("id", body.order_id).maybeSingle()).data;
      const r = (await db.from("reviews").select("stars,text,created_at,updated_at").eq("order_id", body.order_id).maybeSingle()).data;
      if (!o || !r || o.user_id !== user.id) return json({ error: "Avis introuvable." }, 403);
      if (!recent(r.updated_at || r.created_at, 10)) return json({ sent: 0 });
      const name = (await db.from("profiles").select("name").eq("id", user.id).maybeSingle()).data?.name || "Un client";
      const staff = ((await db.from("staff").select("user_id")).data || []).map((x: { user_id: string }) => x.user_id);
      if (!staff.length) return json({ sent: 0 });
      only = staff;
      title = `Nouvel avis ${"★".repeat(r.stars)}${"☆".repeat(5 - r.stars)} · F-${1000 + o.id}`;
      text = `${name} : ${r.text ? r.text.slice(0, 150) : "sans commentaire"}`;
    } else if (body.action === "signup") {
      const p = (await db.from("profiles").select("name,phone,data").eq("id", user.id).maybeSingle()).data;
      if (!p || p.data?.signupNotified || !recent(user.created_at, 2 * 24 * 60)) return json({ sent: 0 });   // une seule fois, et seulement pour un compte créé il y a moins de 2 jours
      await db.from("profiles").update({ data: { ...(p.data || {}), signupNotified: true } }).eq("id", user.id);
      const staff = ((await db.from("staff").select("user_id")).data || []).map((x: { user_id: string }) => x.user_id);
      if (!staff.length) return json({ sent: 0 });
      only = staff;
      title = "Nouveau client";
      text = `${p.name || "Sans nom"} · ${user.email || ""}${p.data?.ref ? " · parrainé (" + p.data.ref + ")" : ""}`;
    } else if (body.action === "broadcast") {
      if (role !== "admin") return json({ error: "Réservé à l'administrateur." }, 403);
      title = String(body.title || "FRUWA").slice(0, 60);
      text = String(body.body || "").slice(0, 200);
      if (!text) return json({ error: "Message vide." }, 400);
    } else return json({ error: "Action inconnue." }, 400);

    webpush.setVapidDetails("https://fruwa.fr/", k.public_key, k.private_key);
    let subsQ = db.from("push_subs").select("endpoint,sub"), natQ = db.from("push_native").select("token");
    if (only) { subsQ = subsQ.in("user_id", only); natQ = natQ.in("user_id", only); }
    const subs = (await subsQ).data || [], nat = (await natQ).data || [];
    const payload = JSON.stringify({ title, body: text, url });
    let sent = 0, failed = 0;
    await Promise.all(subs.map(async (s: { endpoint: string; sub: webpush.PushSubscription }) => {
      try { await webpush.sendNotification(s.sub, payload, { TTL: 86400 }); sent++; }
      catch (e) {
        failed++;
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint);
      }
    }));
    await Promise.all(nat.map(async (n: { token: string }) => {
      const r = await apnsSend(n.token, title, text).catch((e) => { console.error(e); return "fail" as const; });
      if (r === "ok") sent++; else failed++;
      if (r === "gone") await db.from("push_native").delete().eq("token", n.token);
    }));
    return json({ sent, failed });
  } catch (e) {
    console.error(e);                                  // détail visible seulement dans les journaux Supabase
    return json({ error: "Erreur du service de notifications." }, 500);
  }
});
