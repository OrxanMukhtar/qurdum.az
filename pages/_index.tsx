import React, { FormEvent, useEffect, useMemo, useState } from "react";
import styles from "./_index.module.css";

type User = { id: string; name: string; username: string; email: string };
type Comment = { id: string; author: string; text: string; createdAt: string };
type Project = { id: string; creatorId?: string; title: string; maker: string; category: string; kind: string; status: string; description: string; emoji: string; color: string; tags: string[]; url: string; cover?: Uploaded | null; coverUrl?: string; createdAt?: string; files: Uploaded[]; stars: string[]; starCount: number; starred: boolean; views: number; clicks: number; comments: Comment[]; commentCount: number };
type Stats = { projectCount: number; userCount: number; totalViews: number; totalStars: number; totalClicks: number };
type Uploaded = { id: string; name: string; type: string; size: number };

const initialProjects: Project[] = [];
const emptyStats: Stats = { projectCount: 0, userCount: 0, totalViews: 0, totalStars: 0, totalClicks: 0 };
const categories = ["Hamısı", "Oyunlar", "Tətbiqlər", "AI alətləri", "Kreativ"];
const tokenKey = "kuce-session";
const starIconUrl = "https://img.icons8.com/?size=100&id=zX00FT5x6S7M&format=png&color=c8ff43";
const arrowIconUrl = "https://api.iconify.design/mdi:arrow-up-right.svg";
const downIconUrl = "https://api.iconify.design/mdi:arrow-down.svg";
const sparkleIconUrl = "https://api.iconify.design/mdi:creation.svg";
const coverSource = (project: Project) => project.cover ? `/uploads/${project.cover.id}` : project.coverUrl || "";
const api = async (path: string, init: RequestInit = {}) => {
 const token = localStorage.getItem(tokenKey);
 const headers = new Headers(init.headers || {});
 if (token) headers.set("Authorization", `Bearer ${token}`);
 if (init.body && typeof init.body === "string") headers.set("Content-Type", "application/json");
 const response = await fetch(path, { ...init, headers });
 const payload = await response.json().catch(() => ({}));
 if (!response.ok) throw new Error(payload.error || "Sorğu alınmadı.");
 return payload;
};
const sortAttention = (items: Project[]) => [...items].sort((a, b) => ((b.starCount || b.stars?.length || 0) * 5 + (b.views || 0) + (b.clicks || 0) * 3) - ((a.starCount || a.stars?.length || 0) * 5 + (a.views || 0) + (a.clicks || 0) * 3));

export default function Home() {
 const [projects, setProjects] = useState(initialProjects);
 const [stats, setStats] = useState<Stats>({ ...emptyStats, projectCount: initialProjects.length });
 const [user, setUser] = useState<User | null>(null);
 const [category, setCategory] = useState("Hamısı"); const [query, setQuery] = useState(""); const [sideTool, setSideTool] = useState("discover");
 const [selected, setSelected] = useState<Project | null>(null);
 const [submitOpen, setSubmitOpen] = useState(false); const [authOpen, setAuthOpen] = useState(false);
 const [settingsOpen, setSettingsOpen] = useState(false); const [accountProjects, setAccountProjects] = useState<Project[]>([]); const [accountStats, setAccountStats] = useState({ projectCount: 0, views: 0, clicks: 0, stars: 0, comments: 0 });
 const [authMode, setAuthMode] = useState<"login" | "register">("register");
 const [authError, setAuthError] = useState(""); const [formError, setFormError] = useState(""); const [settingsError, setSettingsError] = useState(""); const [notice, setNotice] = useState("");
 const [commentText, setCommentText] = useState(""); const [uploaded, setUploaded] = useState<Uploaded[]>([]); const [cover, setCover] = useState<Uploaded | null>(null);
 const [busy, setBusy] = useState(false);

 useEffect(() => {
  const refresh = () => api("/api/bootstrap").then(data => { setProjects(sortAttention(data.projects)); setStats(data.stats); setUser(data.user); }).catch(() => {});
  refresh(); const interval = window.setInterval(refresh, 30000);
  return () => window.clearInterval(interval);
 }, []);
 useEffect(() => {
  if (!notice) return;
  const timer = window.setTimeout(() => setNotice(""), 3500);
  return () => window.clearTimeout(timer);
 }, [notice]);
 const featured = sortAttention(projects)[0];
 const filtered = useMemo(() => {
  let items = projects.filter(p => (category === "Hamısı" || p.category === category) && (`${p.title} ${p.maker} ${p.description} ${p.tags.join(" ")}`).toLowerCase().includes(query.toLowerCase()));
  if (sideTool === "starred") items = items.filter(project => project.starred);
  if (sideTool === "popular") items = sortAttention(items);
  if (sideTool === "new") items = [...items].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  return items;
 }, [projects, category, query, sideTool]);
 const requireLogin = () => { setAuthMode("login"); setAuthError(""); setAuthOpen(true); };
 const updateProject = (next: Project) => { setProjects(previous => sortAttention(previous.map(item => item.id === next.id ? next : item))); setSelected(next); };

 async function handleAuth(event: FormEvent<HTMLFormElement>) {
  event.preventDefault(); setBusy(true); setAuthError("");
  const data = new FormData(event.currentTarget);
  try {
   const result = await api(`/api/${authMode === "register" ? "register" : "login"}`, { method: "POST", body: JSON.stringify({ name: data.get("name"), username: data.get("username"), email: data.get("email"), password: data.get("password") }) });
   localStorage.setItem(tokenKey, result.token); setUser(result.user); setAuthOpen(false); setNotice(`Salam, ${result.user.name}!`); api("/api/bootstrap").then(next => { setProjects(sortAttention(next.projects)); setStats(next.stats); });
  } catch (error) { setAuthError(error instanceof Error ? error.message : "Giriş alınmadı."); }
  finally { setBusy(false); }
 }
 async function logout() {
  try { await api("/api/logout", { method: "POST" }); } catch {}
  localStorage.removeItem(tokenKey); setUser(null); api("/api/bootstrap").then(data => { setProjects(sortAttention(data.projects)); setStats(data.stats); });
 }
 async function openSettings() {
  if (!user) { requireLogin(); return; }
  setSettingsError(""); setSettingsOpen(true);
  try { const result = await api("/api/account/projects"); setAccountProjects(result.projects); setAccountStats(result.stats); }
  catch (error) { setSettingsError(error instanceof Error ? error.message : "Hesab məlumatları yüklənmədi."); }
 }
 async function saveAccount(event: FormEvent<HTMLFormElement>) {
  event.preventDefault(); const form = event.currentTarget; setBusy(true); setSettingsError(""); const data = new FormData(form);
  try {
   const result = await api("/api/account", { method: "PATCH", body: JSON.stringify({ name: data.get("name"), username: data.get("username"), email: data.get("email"), currentPassword: data.get("currentPassword"), newPassword: data.get("newPassword") }) });
   setUser(result.user); setNotice("Hesab məlumatları yeniləndi."); form.reset();
   for (const [field, value] of [["name", result.user.name], ["username", result.user.username], ["email", result.user.email]] as const) {
    const input = form.querySelector<HTMLInputElement>(`[name="${field}"]`); if (input) input.value = value;
   }
   const next = await api("/api/account/projects"); setAccountProjects(next.projects); setAccountStats(next.stats); api("/api/bootstrap").then(data => { setProjects(sortAttention(data.projects)); setStats(data.stats); });
  } catch (error) { setSettingsError(error instanceof Error ? error.message : "Hesab məlumatları yenilənmədi."); }
  finally { setBusy(false); }
 }
 async function deleteProject(project: Project) {
  if (!window.confirm(`“${project.title}” layihəsini silmək istəyirsən? Bu əməliyyat geri qaytarılmır.`)) return;
  try {
   const result = await api(`/api/projects/${project.id}`, { method: "DELETE" });
   setProjects(previous => previous.filter(item => item.id !== project.id)); setAccountProjects(previous => previous.filter(item => item.id !== project.id)); setStats(result.stats);
   const own = await api("/api/account/projects"); setAccountStats(own.stats); if (selected?.id === project.id) setSelected(null); setNotice("Layihə silindi.");
  } catch (error) { setSettingsError(error instanceof Error ? error.message : "Layihə silinmədi."); }
 }
 async function openProject(project: Project) {
  setSelected(project); setCommentText("");
  const viewed = sessionStorage.getItem(`kuce-view-${project.id}`);
  if (!viewed) {
   sessionStorage.setItem(`kuce-view-${project.id}`, "1");
   try { const data = await api(`/api/projects/${project.id}/view`, { method: "POST" }); setStats(data.stats); setProjects(old => sortAttention(old.map(item => item.id === project.id ? { ...item, views: data.views } : item))); setSelected(old => old?.id === project.id ? { ...old, views: data.views } : old); } catch {}
  }
 }
 async function toggleStar(project: Project) {
  if (!user) { requireLogin(); return; }
  try { const result = await api(`/api/projects/${project.id}/star`, { method: "POST" }); updateProject(result.project); setStats(result.stats); }
  catch (error) { setNotice(error instanceof Error ? error.message : "Ulduz əlavə edilmədi."); }
 }
 async function trackClick(project: Project) {
  try { const data = await api(`/api/projects/${project.id}/click`, { method: "POST" }); setStats(data.stats); setProjects(old => sortAttention(old.map(item => item.id === project.id ? { ...item, clicks: data.clicks } : item))); }
  catch {}
 }
 async function addComment(event: FormEvent<HTMLFormElement>) {
  event.preventDefault(); if (!selected) return;
  try { const result = await api(`/api/projects/${selected.id}/comments`, { method: "POST", body: JSON.stringify({ text: commentText }) }); updateProject(result.project); setStats(result.stats); setCommentText(""); }
  catch (error) { setNotice(error instanceof Error ? error.message : "Şərh əlavə edilmədi."); }
 }
 async function uploadFiles(files: FileList | null) {
  if (!files?.length) return;
  if (!user) { requireLogin(); return; }
  if (uploaded.length + files.length > 12) { setFormError("Bir layihəyə ən çox 12 fayl əlavə etmək olar."); return; }
  setBusy(true); setFormError("");
  try {
   const additions: Uploaded[] = [];
   for (const file of Array.from(files)) {
    const result = await api("/api/upload", { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream", "X-File-Name": encodeURIComponent(file.name) }, body: file });
    additions.push(result);
   }
   setUploaded(previous => [...previous, ...additions]);
  } catch (error) { setFormError(error instanceof Error ? error.message : "Fayl yüklənmədi."); }
  finally { setBusy(false); }
 }
 async function uploadCover(file: File | undefined) {
  if (!file) return;
  if (!user) { requireLogin(); return; }
  if (!file.type.startsWith("image/")) { setFormError("Layihə şəkli üçün şəkil faylı seç."); return; }
  setBusy(true); setFormError("");
  try { const result = await api("/api/upload", { method: "POST", headers: { "Content-Type": file.type, "X-File-Name": encodeURIComponent(file.name) }, body: file }); setCover(result); }
  catch (error) { setFormError(error instanceof Error ? error.message : "Şəkil yüklənmədi."); }
  finally { setBusy(false); }
 }
 async function submitProject(event: FormEvent<HTMLFormElement>) {
  event.preventDefault(); if (!user) { requireLogin(); return; }
  setBusy(true); setFormError(""); const data = new FormData(event.currentTarget);
  try {
   const result = await api("/api/projects", { method: "POST", body: JSON.stringify({ title: data.get("title"), description: data.get("description"), category: data.get("category"), kind: data.get("kind"), url: data.get("url"), files: uploaded, coverFileId: cover?.id }) });
   setProjects(previous => sortAttention([result.project, ...previous])); setStats(result.stats); setSubmitOpen(false); setUploaded([]); setCover(null); setNotice("Layihə göndərildi. Admin təsdiqindən sonra hamıya görünəcək.");
  } catch (error) { setFormError(error instanceof Error ? error.message : "Layihə saxlanmadı."); }
  finally { setBusy(false); }
 }

 return <main className={styles.page}>
 <header className={styles.nav}><a className={styles.brand} href="#top"><span className={styles.brandMark}><img src={sparkleIconUrl} alt="" /></span> Qurdum<span className={styles.brandDot}>.</span><small>az</small></a>{user && <div className={styles.navActions}><button className="navUser" onClick={openSettings}>@{user.username}</button></div>}</header>
  <aside className={`${styles.mobileNotice} noticeShift`}>Bəzi layihələr mobil cihazlarda düzgün işləməyə bilər. Uyğunluğu layihənin öz səhifəsində yoxla.</aside>
  {notice && <button className={styles.notice} onClick={() => setNotice("")}>{notice} <span>×</span></button>}
  <section className={styles.hero} id="top"><div className={styles.heroCopy}><div className={styles.eyebrow}><span className={styles.liveDot}/> AZƏRBAYCANIN RƏQƏMSAL BAZARI</div><h1>Yaradılan hər şey<br/>burada <em>kəşf olunur.</em></h1><p>AI ilə hazırlanan oyunlar, tətbiqlər və virtual məhsullar. Yerli yaradıcıların işlərini kəşf et, sına və dəstəklə.</p><div className={styles.heroActions}><a href="#discover" className={styles.primaryCta}>Məhsulları kəşf et <img className={styles.inlineIcon} src={downIconUrl} alt="" /></a><button className={styles.textCta} onClick={() => { if (!user) { requireLogin(); return; } setSubmitOpen(true); }}>Öz layihəni təqdim et <img className={styles.inlineIcon} src={arrowIconUrl} alt="" /></button></div><div className={styles.stats}><div><b>{stats.projectCount}</b><small>Layihə</small></div><div><b>{stats.userCount}</b><small>Yaradıcı</small></div><div><b>{stats.totalViews}</b><small>Baxış</small></div><div><b>{stats.totalClicks}</b><small>Keçid</small></div><div><b>{stats.totalStars}</b><small>Ulduz</small></div></div></div><div className={styles.heroVisual}><div className={styles.orbit}/>  <div className={styles.heroSticker}><span>MADE IN AZ</span><img src={sparkleIconUrl} alt="" /><small>CREATIVITY<br/>UNLOCKED</small></div>{featured && <div className={styles.heroTile} key={featured.id}><div className={styles.tileTop}><span>ƏN ÇOX MARAQ / {featured.starCount} ★</span><span>↗</span></div><div className={styles.tileArt} style={{ background: coverSource(featured) ? "#1b201b" : `linear-gradient(140deg, ${featured.color}, #222)` }}>{coverSource(featured) ? <img className={styles.coverImage} src={coverSource(featured)} alt={`${featured.title} layihə şəkli`} /> : featured.emoji}</div><h3>{featured.title}</h3><p>{featured.description}</p><div className={styles.tileBottom}><span>{featured.maker.toUpperCase()}</span><span className={styles.demo}>{featured.views} BAXIŞ</span></div></div>}  <div className={styles.floatingTag}>✦ İcmanın seçimi<br/>canlı yenilənir</div></div></section>
  <section className={styles.discovery} id="discover"><div className={styles.sectionHead}><div><div className={styles.eyebrow}>BAZARI GƏZ</div><h2>İdeyadan məhsula.</h2></div><span className={styles.count}>{filtered.length.toString().padStart(2,"0")} LAYİHƏ</span></div><div className={styles.discoverLayout}><aside className="rail"><button type="button" aria-label="Kəşf et" title="Kəşf et" className={sideTool === "discover" ? "on" : ""} onClick={() => { setSideTool("discover"); setCategory("Hamısı"); document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" }); }}><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16 16l4 4"/></svg></button><button type="button" aria-label="Populyar" title="Populyar" className={sideTool === "popular" ? "on" : ""} onClick={() => { setSideTool("popular"); document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" }); }}><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 17l6-6 4 4 6-8M15 7h5v5"/></svg></button><button type="button" aria-label="Yenilər" title="Yenilər" className={sideTool === "new" ? "on" : ""} onClick={() => { setSideTool("new"); document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" }); }}><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 7v5l3 2"/></svg></button><button type="button" aria-label="Ulduzlananlar" title="Ulduzlananlar" className={sideTool === "starred" ? "on" : ""} onClick={() => { if (!user) { requireLogin(); return; } setSideTool("starred"); document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" }); }}><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7z"/></svg></button><hr/><button type="button" aria-label="Layihə əlavə et" title="Layihə əlavə et" onClick={() => { if (!user) { requireLogin(); return; } setFormError(""); setSubmitOpen(true); }}><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" aria-label="Profil / Daxil ol" title="Profil / Daxil ol" onClick={openSettings}><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8M4 20c1-4 4-6 8-6s7 2 8 6"/></svg></button>{user && <button type="button" aria-label="Çıxış" title="Çıxış" onClick={logout}><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 5H5v14h5M14 8l4 4-4 4M18 12H9"/></svg></button>}</aside><div className={styles.discoverMain}><div className={styles.filters}><div className={styles.tabs}>{categories.map(c => <button key={c} className={category===c?styles.activeTab:""} onClick={() => setCategory(c)}>{c}</button>)}</div><label className={styles.search}><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Layihə və ya yaradıcı axtar..."/><kbd>⌘ K</kbd></label></div><div className={styles.grid}>{filtered.map(p => <article className={styles.product} key={p.id}><button className={`${styles.save} ${p.starred ? styles.starred : ""}`} aria-label={p.starred?`Ulduzu götür, ${p.starCount} ulduz`:`Ulduz ver, ${p.starCount} ulduz`} title={`${p.starCount} ulduz`} onClick={() => toggleStar(p)}><img className={styles.starIcon} src={starIconUrl} alt=""/><span>{p.starCount || 0}</span></button><button className={styles.art} style={{background:p.color}} onClick={() => openProject(p)}>{coverSource(p) ? <img className={styles.coverImage} src={coverSource(p)} alt={`${p.title} layihə şəkli`} /> : <span className={styles.artEmoji}>{p.emoji}</span>}<span className={styles.artLabel}>{p.kind.toUpperCase()}</span><span className={styles.artNumber}>0{filtered.indexOf(p)+1}</span></button><div className={styles.productInfo}><div className={styles.productMeta}><span>{p.category}</span><span className={styles.status}><i/> {p.status}</span></div><h3>{p.title}</h3><p>{p.description}</p><div className={styles.productFoot}><div><small>{p.maker}</small><b><img className={styles.starSmall} src={starIconUrl} alt=""/> {p.starCount || 0} <span>·</span> ◉ {p.views || 0} <span>·</span> ↗ {p.clicks || 0}</b></div><button onClick={() => openProject(p)}>Bax ↗</button></div></div></article>)}</div>{filtered.length===0&&<div className={styles.empty}>Bu axtarışa uyğun layihə tapılmadı. Başqa söz yoxla.</div>}</div></div></section>
  <section className={styles.creator} id="how"><div className={styles.creatorIcon}><img src={arrowIconUrl} alt="" /></div><div><div className={styles.eyebrow}>SƏN DƏ YARADIRSAN?</div><h2>Layihən artıq hazırdır.<br/><em>İndi onu göstər.</em></h2><p>Layihənin səhifə linkini əlavə et, istənilən formatda fayllarını yüklə və ilk istifadəçilərini burada tap.</p></div><button onClick={() => { if (!user) { requireLogin(); return; } setSubmitOpen(true); }}>Layihəni təqdim et <img className={styles.inlineIcon} src={arrowIconUrl} alt="" /></button></section>
  <footer className={styles.footer}><a className={styles.brand} href="#top"><span className={styles.brandMark}><img src={sparkleIconUrl} alt="" /></span> Qurdum<span className={styles.brandDot}>.</span><small>az</small></a><span>Yerli yaradıcılıq. Rəqəmsal gələcək.</span><span>© 2026 QURDUM.AZ <b>PROTOTİP V2</b></span></footer>
  {selected && <div className={styles.overlay} onClick={() => setSelected(null)}><div className={styles.modal} onClick={e => e.stopPropagation()}><button className={styles.close} onClick={() => setSelected(null)}>×</button><div className={styles.modalArt} style={{background:selected.color}}>{coverSource(selected) ? <img className={styles.coverImage} src={coverSource(selected)} alt={`${selected.title} layihə şəkli`} /> : selected.emoji}</div><div className={styles.eyebrow}>{selected.category} / {selected.kind}</div><h2>{selected.title}</h2><p>{selected.description}</p><div className={styles.modalDetails}><span>Yaradıcı <b>{selected.maker}</b></span><span>Baxış <b>{selected.views || 0}</b></span><span>Keçid <b>{selected.clicks || 0}</b></span><span>Ulduz <b><img className={styles.starSmall} src={starIconUrl} alt=""/> {selected.starCount || 0}</b></span></div>{selected.url && <a className={styles.primaryCta} href={selected.url} target="_blank" rel="noreferrer" onClick={() => trackClick(selected)}>Layihəni aç ↗</a>}{(selected.files || []).map(file => <a className={styles.fileLink} key={file.id} href={`/uploads/${file.id}`} onClick={() => trackClick(selected)}>Faylı endir: {file.name}</a>)}<section className={styles.comments}><h3>Şərhlər <small>{selected.commentCount || selected.comments?.length || 0}</small></h3>{user ? <form onSubmit={addComment}><textarea value={commentText} onChange={e => setCommentText(e.target.value)} minLength={2} maxLength={2000} placeholder="Fikirlərini yaz..." required/><button className={styles.primaryCta}>Şərh əlavə et</button></form> : <button className={styles.accountBtn} onClick={requireLogin}>Şərh yazmaq üçün daxil ol</button>}<div className={styles.commentList}>{(selected.comments || []).slice().reverse().map(comment => <article key={comment.id}><b>{comment.author}</b><p>{comment.text}</p><small>{new Date(comment.createdAt).toLocaleDateString("az-AZ")}</small></article>)}</div></section></div></div>}
  {settingsOpen && user && <div className={styles.overlay} onClick={() => setSettingsOpen(false)}><div className={`${styles.modal} ${styles.settingsModal}`} onClick={e => e.stopPropagation()}><button className={styles.close} onClick={() => setSettingsOpen(false)}>×</button><div className={styles.eyebrow}>HESABIN</div><h2>Parametrlər.</h2><form className={styles.submitForm} onSubmit={saveAccount}><label>Ad və soyad<input name="name" defaultValue={user.name} minLength={3} maxLength={70} required/></label><label>Username <small>(unikal, 3–24 simvol)</small><input name="username" defaultValue={user.username} pattern="[A-Za-z0-9_]{3,24}" minLength={3} maxLength={24} required/></label><label>E-poçt<input name="email" type="email" defaultValue={user.email} required/></label><label>Cari parol<input name="currentPassword" type="password" autoComplete="current-password" required placeholder="Dəyişikliyi təsdiqlə"/></label>  <label>Yeni parol <small>(dəyişmirsə boş saxla)</small><input name="newPassword" type="password" minLength={12} maxLength={200} pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{12,200}" autoComplete="new-password" placeholder="12+ simvol: böyük, kiçik hərf və rəqəm"/></label>{settingsError && <p className={styles.formError}>{settingsError}</p>}<button className={styles.primaryCta} disabled={busy}>{busy ? "Saxlanır..." : "Hesabı yenilə"}</button></form><section className={styles.accountProjects}><h3>Layihələrim <small>{accountStats.projectCount}</small></h3><div className={styles.ownerStats}><span>{accountStats.views} baxış</span><span>{accountStats.clicks} keçid</span><span>{accountStats.stars} ulduz</span><span>{accountStats.comments} şərh</span></div>{accountProjects.length ? accountProjects.map(project => <article className={styles.settingsProject} key={project.id}><div className={styles.settingsProjectCover}>{project.cover ? <img src={`/uploads/${project.cover.id}`} alt=""/> : project.emoji}</div><div className={styles.settingsProjectInfo}><b>{project.title}</b><small>{project.category} · {project.status}</small><small>◉ {project.views} · ↗ {project.clicks} · <img className={styles.starSmall} src={starIconUrl} alt=""/> {project.starCount} · ☰ {project.commentCount}</small></div><button className={styles.deleteBtn} onClick={() => deleteProject(project)}>Sil</button></article>) : <p className={styles.settingsEmpty}>Hələ layihə əlavə etməmisən.</p>}</section></div></div>}
  {authOpen && <div className={styles.overlay} onClick={() => setAuthOpen(false)}><div className={styles.modal} onClick={e => e.stopPropagation()}><button className={styles.close} onClick={() => setAuthOpen(false)}>×</button><div className={styles.eyebrow}>QURDUM İCMASI</div><h2>{authMode === "register" ? "Hesabını yarat." : "Xoş gəldin."}</h2><p>Layihə əlavə etmək, ulduz vermək və şərh yazmaq üçün hesabına daxil ol.</p><div className={styles.authSwitch}><button className={authMode === "register" ? styles.activeTab : ""} onClick={() => { setAuthMode("register"); setAuthError(""); }}>Qeydiyyat</button><button className={authMode === "login" ? styles.activeTab : ""} onClick={() => { setAuthMode("login"); setAuthError(""); }}>Daxil ol</button></div><form className={styles.submitForm} onSubmit={handleAuth}>{authMode === "register" && <><label>Ad və soyad<input name="name" minLength={3} maxLength={70} autoComplete="name" required placeholder="Məsələn, Orxan Məmmədov"/></label><label>Username <small>(unikal, 3–24 simvol; latın hərfi, rəqəm və _)</small><input name="username" pattern="[A-Za-z0-9_]{3,24}" minLength={3} maxLength={24} autoComplete="username" required placeholder="orxan_dev"/></label></>}<label>E-poçt<input name="email" type="email" autoComplete="email" required placeholder="sen@example.com"/></label>  <label>Parol<input name="password" type="password" minLength={authMode === "register" ? 12 : 10} maxLength={200} pattern={authMode === "register" ? "(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{12,200}" : undefined} autoComplete={authMode === "register" ? "new-password" : "current-password"} required placeholder={authMode === "register" ? "12+ simvol: böyük, kiçik hərf və rəqəm" : "Cari parol"}/></label>{authError && <p className={styles.formError}>{authError}</p>}<button className={styles.primaryCta} disabled={busy}>{busy ? "Gözlə..." : authMode === "register" ? "Hesab yarat" : "Daxil ol"}</button></form></div></div>}
  {submitOpen && <div className={styles.overlay} onClick={() => setSubmitOpen(false)}><div className={styles.modal} onClick={e => e.stopPropagation()}><button className={styles.close} onClick={() => setSubmitOpen(false)}>×</button><div className={styles.eyebrow}>YARADICILAR ÜÇÜN</div><h2>Layihəni bazara çıxar.</h2><p>Linki əlavə et və təqdimat fayllarını yüklə.</p><form className={styles.submitForm} onSubmit={submitProject}><label>Layihənin adı<input name="title" required minLength={2} maxLength={100} placeholder="Məhsulun adı"/></label><label>Layihə linki <small>(istəyə bağlı)</small><input name="url" type="url" placeholder="https://..."/></label><label>Kateqoriya<select name="category" defaultValue="Oyunlar"><option>Oyunlar</option><option>Tətbiqlər</option><option>AI alətləri</option><option>Kreativ</option></select></label><label>Platforma / növ<input name="kind" maxLength={80} placeholder="Web, Windows, Android, iOS..."/></label><label>Qısa təsvir<textarea name="description" required minLength={15} maxLength={1200} placeholder="Layihən nə edir?"/></label><label>Layihənin profil şəkli <small>(cover)</small><input type="file" accept="image/*" onChange={e => uploadCover(e.target.files?.[0])}/></label>{cover && <div className={styles.coverPreview}><img src={`/uploads/${cover.id}`} alt="Seçilmiş layihə şəkli"/><span>{cover.name}</span><button type="button" onClick={() => setCover(null)}>Götür</button></div>}<label>Layihə faylları <small>(istənilən format, hər fayl maksimum 100 MB)</small><input type="file" multiple onChange={e => uploadFiles(e.target.files)}/></label>{uploaded.length > 0 && <div className={styles.uploadList}>{uploaded.map(file => <span key={file.id}>{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</span>)}</div>}{formError && <p className={styles.formError}>{formError}</p>}<button className={styles.primaryCta} disabled={busy}>{busy ? "Yüklənir..." : "Layihəni əlavə et ↗"}</button></form></div></div>}
 </main>;
}
