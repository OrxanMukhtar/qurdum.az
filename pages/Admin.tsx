import React, { useEffect, useState } from "react";
const call = async (path: string, body?: object) => {
  const res = await fetch(path, { method: body ? "POST" : "GET", headers: { Authorization: `Bearer ${sessionStorage.getItem("admin") || ""}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Sorğu alınmadı.");
  return data;
};
export default function Admin() {
  const [data, setData] = useState<any>(null); const [error, setError] = useState(""); const [tab, setTab] = useState("projects"); const [armed, setArmed] = useState("");
  useEffect(() => { if (sessionStorage.getItem("admin")) call("/api/admin/data").then(setData).catch(() => {}); }, []);
  const act = (type: string, id: string, projectId?: string) => call("/api/admin/action", { type, id, projectId }).then(d => { setData(d); setError(""); }).catch(e => setError(e.message));
  const danger = (key: string, label: string, run: () => void) => <button className="bad" onClick={() => { if (armed === key) { setArmed(""); run(); } else setArmed(key); }}>{armed === key ? "Əminsən?" : label}</button>;
  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try { const r = await call("/api/admin/login", { password: new FormData(e.currentTarget).get("password") }); sessionStorage.setItem("admin", r.token); setData(await call("/api/admin/data")); setError(""); }
    catch (x) { setError((x as Error).message); }
  }
  if (!data) return <main className="admin"><h1>Qurdum.az admin</h1><form onSubmit={login}><input name="password" type="password" placeholder="Admin parolu" required /> <button>Daxil ol</button></form>{error && <p role="alert">{error}</p>}<a href="#">Sayta qayıt</a></main>;
  const pending = data.projects.filter((p: any) => p.status === "Yoxlamadadır").length;
  return <main className="admin">
    <h1>Qurdum.az admin</h1>
    <p>{data.projects.length} layihə · {pending} təsdiq gözləyir · {data.users.length} istifadəçi · {data.stats.totalViews} baxış</p>
    <nav><button onClick={() => setTab("projects")} disabled={tab === "projects"}>Layihələr</button> <button onClick={() => setTab("users")} disabled={tab === "users"}>İstifadəçilər</button> <button onClick={() => call("/api/admin/data").then(setData)}>Yenilə</button> <a href="#">Sayta qayıt</a></nav>
    {error && <p role="alert">{error}</p>}
    {tab === "projects" && (data.projects.length ? [...data.projects].reverse().map((p: any) => <article key={p.id}>
      <h3>{p.title} <small>{p.status}</small></h3><p>{p.maker} · {p.category}</p><p>{p.description}</p>
      {p.url && <p><a href={p.url} target="_blank" rel="noreferrer">{p.url}</a></p>}
      {(p.coverUrl || p.cover) && <img src={p.coverUrl || `/uploads/${p.cover.id}`} alt="" />}
      {p.files?.map((f: any) => <p key={f.id}><a href={`/uploads/${f.id}`}>{f.name}</a></p>)}
      {(p.comments || []).map((c: any) => <p key={c.id}><b>{c.author}:</b> {c.text} {danger(c.id, "Şərhi sil", () => act("deleteComment", c.id, p.id))}</p>)}
      {p.status !== "Dərc olunub" ? <button onClick={() => act("publish", p.id)}>Təsdiqlə</button> : <button onClick={() => act("hide", p.id)}>Gizlət</button>} {danger(p.id, "Sil", () => act("delete", p.id))}
    </article>) : <p>Hələ layihə yoxdur.</p>)}
    {tab === "users" && data.users.map((u: any) => <article key={u.id}><b>{u.name}</b> @{u.username} · {u.email} {u.blocked ? <button onClick={() => act("unblock", u.id)}>Bloku aç</button> : danger(u.id, "Blokla", () => act("block", u.id))}</article>)}
  </main>;
}
