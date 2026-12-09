// FRUWA · envoi des notifications (Supabase Edge Function « notify »)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

// Seuls le site FRUWA et les applis iPhone/Android peuvent appeler cette fonction depuis un navigateur
const ORIGINS = ["https://b2a-wahil.github.io", "capacitor://localhost", "https://localhost", "http://localhost"];
let cors: Record<string, string> = {};
const corsFor = (req: Request) => {
  const o = req.headers.get("Origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const recent = (t: string | null | undefined, minutes: number) => !!t && Date.now() - new Date(t).getTime() < minutes * 60000;
const eur = (c: number) => (Math.round(c) / 100).toFixed(2).replace(".", ",") + " €";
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

    let subsQ = db.from("push_subs").select("endpoint,sub");
    let title = "FRUWA", text = "", url = "./#app";
    if (body.action === "order") {
      const o = (await db.from("orders").select("*").eq("id", body.order_id).maybeSingle()).data;
      if (!o || o.user_id !== user.id) return json({ error: "Commande introuvable." }, 403);
      if (!recent(o.created_at, 10)) return json({ sent: 0 });   // pas de rappel en boucle d'une vieille commande
      const d = o.data || {};
      const total = (d.sub || 0) - (d.welcome || 0) - (d.promoDisc || 0) - (d.fwDisc || 0) + (d.fee || 0);
      const staff = ((await db.from("staff").select("user_id")).data || []).map((x: { user_id: string }) => x.user_id);
      if (!staff.length) return json({ sent: 0 });
      subsQ = subsQ.in("user_id", staff);
      title = `Nouvelle commande F-${1000 + o.id}`;
      text = `${eur(total)} · ${d.city || ""} · livraison le ${d.date || ""}`;
    } else if (body.action === "status") {
      if (!role) return json({ error: "Réservé à l'équipe." }, 403);
      const o = (await db.from("orders").select("id,user_id,status").eq("id", body.order_id).maybeSingle()).data;
      if (!o || !STATUS[o.status]) return json({ sent: 0 });
      subsQ = subsQ.eq("user_id", o.user_id);
      text = `Votre commande F-${1000 + o.id} ${STATUS[o.status]}`;
    } else if (body.action === "review") {
      const o = (await db.from("orders").select("id,user_id").eq("id", body.order_id).maybeSingle()).data;
      const r = (await db.from("reviews").select("stars,text,created_at,updated_at").eq("order_id", body.order_id).maybeSingle()).data;
      if (!o || !r || o.user_id !== user.id) return json({ error: "Avis introuvable." }, 403);
      if (!recent(r.updated_at || r.created_at, 10)) return json({ sent: 0 });
      const name = (await db.from("profiles").select("name").eq("id", user.id).maybeSingle()).data?.name || "Un client";
      const staff = ((await db.from("staff").select("user_id")).data || []).map((x: { user_id: string }) => x.user_id);
      if (!staff.length) return json({ sent: 0 });
      subsQ = subsQ.in("user_id", staff);
      title = `Nouvel avis ${"★".repeat(r.stars)}${"☆".repeat(5 - r.stars)} · F-${1000 + o.id}`;
      text = `${name} : ${r.text ? r.text.slice(0, 150) : "sans commentaire"}`;
    } else if (body.action === "signup") {
      const p = (await db.from("profiles").select("name,phone,data").eq("id", user.id).maybeSingle()).data;
      if (!p || p.data?.signupNotified) return json({ sent: 0 });
      await db.from("profiles").update({ data: { ...(p.data || {}), signupNotified: true } }).eq("id", user.id);
      const staff = ((await db.from("staff").select("user_id")).data || []).map((x: { user_id: string }) => x.user_id);
      if (!staff.length) return json({ sent: 0 });
      subsQ = subsQ.in("user_id", staff);
      title = "Nouveau client";
      text = `${p.name || "Sans nom"} · ${user.email || ""}${p.data?.ref ? " · parrainé (" + p.data.ref + ")" : ""}`;
    } else if (body.action === "broadcast") {
      if (role !== "admin") return json({ error: "Réservé à l'administrateur." }, 403);
      title = String(body.title || "FRUWA").slice(0, 60);
      text = String(body.body || "").slice(0, 200);
      if (!text) return json({ error: "Message vide." }, 400);
    } else return json({ error: "Action inconnue." }, 400);

    webpush.setVapidDetails("https://b2a-wahil.github.io/fruwa-appli/", k.public_key, k.private_key);
    const subs = (await subsQ).data || [];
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
    return json({ sent, failed });
  } catch (e) {
    console.error(e);                                  // détail visible seulement dans les journaux Supabase
    return json({ error: "Erreur du service de notifications." }, 500);
  }
});
