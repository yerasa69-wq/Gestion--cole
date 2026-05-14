import { useState, useEffect } from "react";

const ADMIN_MATRICULE = "12174303D";

const STORAGE_KEYS = {
  users: "ge_users",
  classes: "ge_classes",
  notes: "ge_notes",
};

function loadData(key) {
  try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; }
}
function saveData(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

const defaultClasses = [
  {
    id: "2nde-a", name: "2nde A",
    eleves: [
      { matricule: "EL001", nom: "Kouassi", prenoms: "Ama Clarisse", dob: "2008-03-15" },
      { matricule: "EL002", nom: "Diallo", prenoms: "Moussa Ibrahim", dob: "2007-11-22" },
      { matricule: "EL003", nom: "Bamba", prenoms: "Fatoumata Nadia", dob: "2008-06-04" },
    ]
  },
  {
    id: "1ere-b", name: "1ère B",
    eleves: [
      { matricule: "EL004", nom: "N'Goran", prenoms: "Kofi Serge", dob: "2007-01-18" },
      { matricule: "EL005", nom: "Coulibaly", prenoms: "Mariam Aïcha", dob: "2006-09-30" },
    ]
  },
  {
    id: "tle-c", name: "Terminale C",
    eleves: [
      { matricule: "EL006", nom: "Touré", prenoms: "Abou Jean-Claude", dob: "2006-05-12" },
      { matricule: "EL007", nom: "Yao", prenoms: "Sylvie Rosine", dob: "2005-12-08" },
      { matricule: "EL008", nom: "Koffi", prenoms: "Emmanuel Prince", dob: "2006-07-25" },
    ]
  },
];

function getMoyenne(notes) {
  const vals = Object.values(notes).filter(v => v !== "" && !isNaN(parseFloat(v)));
  if (!vals.length) return null;
  return vals.reduce((s, v) => s + parseFloat(v), 0) / vals.length;
}

function getObservation(moy) {
  if (moy === null) return "—";
  if (moy >= 16) return "Très bien";
  if (moy >= 14) return "Bien";
  if (moy >= 12) return "Assez bien";
  if (moy >= 10) return "Passable";
  return "Insuffisant";
}

function getObsColor(obs) {
  if (obs === "Très bien") return "#0f6e56";
  if (obs === "Bien") return "#185fa5";
  if (obs === "Assez bien") return "#ba7517";
  if (obs === "Passable") return "#888780";
  if (obs === "Insuffisant") return "#a32d2d";
  return "#888780";
}

const MATIERES = ["Maths", "Français", "Anglais", "SVT", "Physique", "Histoire-Géo", "EPS", "Philo"];

export default function App() {
  const [users, setUsers] = useState(() => loadData(STORAGE_KEYS.users) || {});
  const [classes, setClasses] = useState(() => loadData(STORAGE_KEYS.classes) || defaultClasses);
  const [notes, setNotes] = useState(() => loadData(STORAGE_KEYS.notes) || {});
  const [page, setPage] = useState("login");
  const [currentUser, setCurrentUser] = useState(null);
  const [loginMat, setLoginMat] = useState("");
  const [loginError, setLoginError] = useState("");
  const [regData, setRegData] = useState({ nom: "", prenoms: "", dob: "", matricule: "", role: "eleve" });
  const [regError, setRegError] = useState("");
  const [activeTab, setActiveTab] = useState(null);
  const [selectedClass, setSelectedClass] = useState(null);
  const [editNotes, setEditNotes] = useState({});
  const [saveFeedback, setSaveFeedback] = useState("");
  const [adminTab, setAdminTab] = useState("classes");
  const [newClassName, setNewClassName] = useState("");
  const [newEleve, setNewEleve] = useState({ matricule: "", nom: "", prenoms: "", dob: "", classeId: "" });
  const [addEleveError, setAddEleveError] = useState("");
  const [notifAdmin, setNotifAdmin] = useState("");

  useEffect(() => { saveData(STORAGE_KEYS.users, users); }, [users]);
  useEffect(() => { saveData(STORAGE_KEYS.classes, classes); }, [classes]);
  useEffect(() => { saveData(STORAGE_KEYS.notes, notes); }, [notes]);

  function handleLogin() {
    setLoginError("");
    const mat = loginMat.trim().toUpperCase();
    if (!mat) { setLoginError("Veuillez entrer votre matricule."); return; }
    if (mat === ADMIN_MATRICULE) {
      setCurrentUser({ role: "admin", matricule: mat, nom: "Administrateur", prenoms: "" });
      setPage("admin"); setAdminTab("classes"); return;
    }
    const u = users[mat];
    if (!u) { setLoginError("Matricule introuvable. Créez un compte d'abord."); return; }
    setCurrentUser(u);
    if (u.role === "enseignant") { setPage("enseignant"); setActiveTab("notes"); setSelectedClass(null); }
    else { setPage("eleve"); }
  }

  function handleRegister() {
    setRegError("");
    const mat = regData.matricule.trim().toUpperCase();
    if (!mat || !regData.nom.trim() || !regData.prenoms.trim() || !regData.dob) {
      setRegError("Tous les champs sont obligatoires."); return;
    }
    if (mat === ADMIN_MATRICULE) { setRegError("Ce matricule est réservé."); return; }
    if (users[mat]) { setRegError("Ce matricule est déjà enregistré."); return; }
    if (regData.role === "eleve") {
      const found = classes.some(c => c.eleves.some(e => e.matricule.toUpperCase() === mat));
      if (!found) { setRegError("Matricule introuvable dans les listes d'élèves. Contactez l'administration."); return; }
    }
    const newUser = { ...regData, matricule: mat };
    setUsers(prev => ({ ...prev, [mat]: newUser }));
    setRegData({ nom: "", prenoms: "", dob: "", matricule: "", role: "eleve" });
    setPage("login");
    setLoginError("✓ Compte créé ! Connectez-vous avec votre matricule.");
  }

  function logout() {
    setCurrentUser(null); setPage("login"); setLoginMat(""); setLoginError("");
    setSelectedClass(null); setEditNotes({});
  }

  function getEleveData(mat) {
    for (const cls of classes) {
      const el = cls.eleves.find(e => e.matricule.toUpperCase() === mat.toUpperCase());
      if (el) return { ...el, classe: cls.name, classeId: cls.id };
    }
    return null;
  }

  function getNotesEleve(classeId, mat) {
    return (notes[classeId] || {})[mat.toUpperCase()] || {};
  }

  function getRangs(classeId) {
    const cls = classes.find(c => c.id === classeId);
    if (!cls) return {};
    const moyennes = cls.eleves.map(el => ({
      mat: el.matricule.toUpperCase(),
      moy: getMoyenne(getNotesEleve(classeId, el.matricule))
    })).filter(x => x.moy !== null).sort((a, b) => b.moy - a.moy);
    const rangs = {};
    moyennes.forEach((item, i) => { rangs[item.mat] = i + 1; });
    return rangs;
  }

  function saveNotes(classeId) {
    setNotes(prev => {
      const updated = { ...prev, [classeId]: { ...(prev[classeId] || {}), ...editNotes } };
      return updated;
    });
    setSaveFeedback("Notes enregistrées !");
    setTimeout(() => setSaveFeedback(""), 2500);
  }

  function handleNoteChange(mat, matiere, val) {
    const v = val === "" ? "" : Math.min(20, Math.max(0, parseFloat(val) || 0));
    setEditNotes(prev => ({
      ...prev,
      [mat.toUpperCase()]: { ...(prev[mat.toUpperCase()] || {}), [matiere]: v === "" ? "" : String(v) }
    }));
  }

  function initEditNotes(classeId) {
    const existing = notes[classeId] || {};
    setEditNotes(JSON.parse(JSON.stringify(existing)));
  }

  function addClasse() {
    if (!newClassName.trim()) return;
    const id = newClassName.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now();
    setClasses(prev => [...prev, { id, name: newClassName.trim(), eleves: [] }]);
    setNewClassName("");
    setNotifAdmin("Classe ajoutée.");
    setTimeout(() => setNotifAdmin(""), 2500);
  }

  function deleteClasse(id) {
    setClasses(prev => prev.filter(c => c.id !== id));
    setNotes(prev => { const n = { ...prev }; delete n[id]; return n; });
    setNotifAdmin("Classe supprimée.");
    setTimeout(() => setNotifAdmin(""), 2500);
  }

  function addEleveToClasse() {
    setAddEleveError("");
    if (!newEleve.nom.trim() || !newEleve.prenoms.trim() || !newEleve.matricule.trim() || !newEleve.dob || !newEleve.classeId) {
      setAddEleveError("Tous les champs sont requis."); return;
    }
    const mat = newEleve.matricule.trim().toUpperCase();
    const exists = classes.some(c => c.eleves.some(e => e.matricule.toUpperCase() === mat));
    if (exists) { setAddEleveError("Ce matricule existe déjà."); return; }
    setClasses(prev => prev.map(c => c.id === newEleve.classeId
      ? { ...c, eleves: [...c.eleves, { ...newEleve, matricule: mat }] }
      : c
    ));
    setNewEleve({ matricule: "", nom: "", prenoms: "", dob: "", classeId: "" });
    setNotifAdmin("Élève ajouté avec succès.");
    setTimeout(() => setNotifAdmin(""), 2500);
  }

  function deleteEleve(classeId, mat) {
    setClasses(prev => prev.map(c => c.id === classeId
      ? { ...c, eleves: c.eleves.filter(e => e.matricule.toUpperCase() !== mat.toUpperCase()) }
      : c
    ));
    setNotes(prev => {
      const n = { ...prev };
      if (n[classeId]) { n[classeId] = { ...n[classeId] }; delete n[classeId][mat.toUpperCase()]; }
      return n;
    });
  }

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'DM Sans', sans-serif; background: #f0ede6; min-height: 100vh; color: #1a1a1a; }
    .app { min-height: 100vh; display: flex; flex-direction: column; }
    .header { background: #1a2b4a; color: #fff; padding: 0 2rem; display: flex; align-items: center; justify-content: space-between; height: 60px; position: sticky; top: 0; z-index: 100; }
    .header-brand { font-family: 'DM Serif Display', serif; font-size: 1.35rem; letter-spacing: 0.02em; color: #e8d5a3; }
    .header-brand span { color: #fff; }
    .header-right { display: flex; align-items: center; gap: 1rem; }
    .badge-role { background: #e8d5a3; color: #1a2b4a; font-size: 0.7rem; font-weight: 600; padding: 3px 10px; border-radius: 20px; letter-spacing: 0.08em; text-transform: uppercase; }
    .badge-role.admin { background: #c0392b; color: #fff; }
    .badge-role.enseignant { background: #2980b9; color: #fff; }
    .btn-logout { background: transparent; border: 1px solid rgba(255,255,255,0.3); color: #fff; font-size: 0.8rem; padding: 5px 14px; border-radius: 20px; cursor: pointer; font-family: inherit; transition: all 0.2s; }
    .btn-logout:hover { background: rgba(255,255,255,0.1); }
    .main { flex: 1; padding: 2.5rem 2rem; max-width: 1100px; margin: 0 auto; width: 100%; }
    .login-wrap { display: flex; align-items: center; justify-content: center; min-height: calc(100vh - 60px); padding: 2rem; }
    .login-card { background: #fff; border-radius: 20px; padding: 3rem 3rem 2.5rem; width: 100%; max-width: 420px; box-shadow: 0 8px 40px rgba(26,43,74,0.12); }
    .login-logo { text-align: center; margin-bottom: 2rem; }
    .login-logo .school-icon { width: 70px; height: 70px; background: #1a2b4a; border-radius: 18px; display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem; }
    .login-logo .school-icon svg { fill: #e8d5a3; }
    .login-logo h1 { font-family: 'DM Serif Display', serif; font-size: 1.6rem; color: #1a2b4a; }
    .login-logo p { color: #888; font-size: 0.85rem; margin-top: 4px; }
    .form-group { margin-bottom: 1.2rem; }
    .form-group label { display: block; font-size: 0.78rem; font-weight: 600; color: #555; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 6px; }
    .form-group input, .form-group select { width: 100%; border: 1.5px solid #e0ddd5; border-radius: 10px; padding: 10px 14px; font-size: 0.9rem; font-family: inherit; color: #1a1a1a; transition: border-color 0.2s; outline: none; background: #faf9f7; }
    .form-group input:focus, .form-group select:focus { border-color: #1a2b4a; background: #fff; }
    .btn-primary { width: 100%; background: #1a2b4a; color: #fff; border: none; border-radius: 10px; padding: 12px; font-size: 0.95rem; font-weight: 500; font-family: inherit; cursor: pointer; transition: background 0.2s; }
    .btn-primary:hover { background: #253d6a; }
    .btn-sm { background: #1a2b4a; color: #fff; border: none; border-radius: 8px; padding: 7px 16px; font-size: 0.82rem; font-weight: 500; font-family: inherit; cursor: pointer; transition: background 0.2s; }
    .btn-sm:hover { background: #253d6a; }
    .btn-danger { background: #c0392b; }
    .btn-danger:hover { background: #a93226; }
    .btn-success { background: #0f6e56; }
    .btn-success:hover { background: #0a5240; }
    .link-btn { background: none; border: none; color: #1a2b4a; font-size: 0.85rem; cursor: pointer; text-decoration: underline; font-family: inherit; }
    .error-msg { background: #fef2f2; border: 1px solid #fca5a5; color: #b91c1c; font-size: 0.82rem; padding: 8px 12px; border-radius: 8px; margin-top: 0.8rem; }
    .success-msg { background: #f0fdf4; border: 1px solid #86efac; color: #166534; font-size: 0.82rem; padding: 8px 12px; border-radius: 8px; margin-top: 0.8rem; }
    .page-title { font-family: 'DM Serif Display', serif; font-size: 1.8rem; color: #1a2b4a; margin-bottom: 0.3rem; }
    .page-subtitle { color: #777; font-size: 0.9rem; margin-bottom: 2rem; }
    .tabs { display: flex; gap: 4px; background: #e8e5de; padding: 4px; border-radius: 12px; margin-bottom: 2rem; width: fit-content; }
    .tab { padding: 8px 20px; border-radius: 9px; border: none; background: transparent; font-family: inherit; font-size: 0.87rem; font-weight: 500; color: #666; cursor: pointer; transition: all 0.2s; }
    .tab.active { background: #fff; color: #1a2b4a; box-shadow: 0 1px 4px rgba(0,0,0,0.08); }
    .class-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 2rem; }
    .class-card { background: #fff; border: 2px solid #e8e5de; border-radius: 14px; padding: 1.2rem 1.4rem; cursor: pointer; transition: all 0.2s; }
    .class-card:hover, .class-card.selected { border-color: #1a2b4a; background: #f5f8ff; }
    .class-card h3 { font-size: 1rem; color: #1a2b4a; margin-bottom: 4px; }
    .class-card p { font-size: 0.78rem; color: #888; }
    .notes-table-wrap { overflow-x: auto; background: #fff; border-radius: 14px; box-shadow: 0 2px 12px rgba(0,0,0,0.05); }
    table { border-collapse: collapse; width: 100%; font-size: 0.83rem; }
    thead tr { background: #1a2b4a; color: #fff; }
    thead th { padding: 10px 12px; text-align: left; font-weight: 500; white-space: nowrap; }
    tbody tr:nth-child(even) { background: #faf9f7; }
    tbody td { padding: 8px 12px; border-bottom: 1px solid #f0ede6; vertical-align: middle; }
    .note-input { width: 56px; border: 1.5px solid #d5d2ca; border-radius: 6px; padding: 4px 6px; font-size: 0.82rem; font-family: inherit; text-align: center; outline: none; }
    .note-input:focus { border-color: #1a2b4a; }
    .moy-badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-weight: 600; font-size: 0.82rem; }
    .rang-badge { display: inline-block; background: #1a2b4a; color: #e8d5a3; padding: 3px 10px; border-radius: 20px; font-weight: 600; font-size: 0.82rem; }
    .save-bar { display: flex; align-items: center; gap: 1rem; margin-top: 1.2rem; }
    .feedback { color: #0f6e56; font-size: 0.85rem; font-weight: 500; }
    .profil-card { background: #fff; border-radius: 20px; padding: 2.5rem; max-width: 500px; box-shadow: 0 4px 24px rgba(0,0,0,0.07); }
    .profil-avatar { width: 80px; height: 80px; background: #1a2b4a; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.8rem; color: #e8d5a3; font-family: 'DM Serif Display', serif; margin-bottom: 1.5rem; }
    .profil-info-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #f0ede6; font-size: 0.9rem; }
    .profil-info-row:last-child { border-bottom: none; }
    .profil-label { color: #888; font-size: 0.78rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
    .profil-val { color: #1a1a1a; font-weight: 500; text-align: right; }
    .admin-section { background: #fff; border-radius: 14px; padding: 1.5rem 1.8rem; margin-bottom: 1.5rem; }
    .admin-section h2 { font-size: 1.05rem; color: #1a2b4a; margin-bottom: 1.2rem; font-weight: 600; }
    .inline-form { display: flex; gap: 0.7rem; flex-wrap: wrap; align-items: flex-end; }
    .inline-form .form-group { margin-bottom: 0; flex: 1; min-width: 140px; }
    .classe-list-item { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f5f2ec; }
    .classe-list-item:last-child { border-bottom: none; }
    .notif-bar { background: #f0fdf4; border: 1px solid #86efac; color: #166534; font-size: 0.85rem; padding: 10px 16px; border-radius: 10px; margin-bottom: 1rem; }
    .empty-state { text-align: center; padding: 3rem; color: #aaa; font-size: 0.95rem; }
    .stat-mini { display: inline-flex; align-items: center; gap: 4px; font-size: 0.75rem; background: #f0ede6; padding: 2px 8px; border-radius: 12px; color: #666; margin-left: 8px; }
  `;

  const initials = (nom, prenoms) => {
    const n = (nom || "").trim();
    const p = (prenoms || "").trim();
    return ((n[0] || "") + (p[0] || "")).toUpperCase() || "?";
  };

  if (page === "login") return (
    <div className="app">
      <style>{css}</style>
      <header className="header"><span className="header-brand"><span>Gestion</span> École</span></header>
      <div className="login-wrap">
        <div className="login-card">
          <div className="login-logo">
            <div className="school-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24"><path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z"/></svg>
            </div>
            <h1>Gestion École</h1>
            <p>Lycée — Portail de gestion scolaire</p>
          </div>
          <div className="form-group">
            <label>Matricule</label>
            <input type="text" placeholder="Ex: EL001 ou ENS01" value={loginMat} onChange={e => setLoginMat(e.target.value)} onKeyDown={e => e.key === "Enter" && handleLogin()} />
          </div>
          <button className="btn-primary" onClick={handleLogin}>Se connecter</button>
          {loginError && <div className={loginError.startsWith("✓") ? "success-msg" : "error-msg"}>{loginError}</div>}
          <div style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "0.85rem", color: "#888" }}>
            Première connexion ?{" "}
            <button className="link-btn" onClick={() => { setPage("register"); setRegError(""); }}>Créer un compte</button>
          </div>
        </div>
      </div>
    </div>
  );

  if (page === "register") return (
    <div className="app">
      <style>{css}</style>
      <header className="header"><span className="header-brand"><span>Gestion</span> École</span></header>
      <div className="login-wrap">
        <div className="login-card">
          <div className="login-logo">
            <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.4rem", color: "#1a2b4a" }}>Créer un compte</h1>
            <p>Renseignez vos informations pour vous inscrire</p>
          </div>
          <div className="form-group">
            <label>Type de profil</label>
            <select value={regData.role} onChange={e => setRegData(p => ({ ...p, role: e.target.value }))}>
              <option value="eleve">Élève</option>
              <option value="enseignant">Enseignant(e)</option>
            </select>
          </div>
          <div className="form-group"><label>Nom</label><input type="text" placeholder="Nom de famille" value={regData.nom} onChange={e => setRegData(p => ({ ...p, nom: e.target.value }))} /></div>
          <div className="form-group"><label>Prénoms</label><input type="text" placeholder="Prénoms" value={regData.prenoms} onChange={e => setRegData(p => ({ ...p, prenoms: e.target.value }))} /></div>
          <div className="form-group"><label>Date de naissance</label><input type="date" value={regData.dob} onChange={e => setRegData(p => ({ ...p, dob: e.target.value }))} /></div>
          <div className="form-group"><label>Matricule</label><input type="text" placeholder={regData.role === "eleve" ? "Ex: EL001" : "Ex: ENS01"} value={regData.matricule} onChange={e => setRegData(p => ({ ...p, matricule: e.target.value }))} /></div>
          {regData.role === "eleve" && <div className="error-msg" style={{ background: "#fffbeb", borderColor: "#fcd34d", color: "#92400e" }}>Votre matricule doit avoir été préalablement enregistré par l'administration.</div>}
          <button className="btn-primary" style={{ marginTop: "1rem" }} onClick={handleRegister}>Créer le compte</button>
          {regError && <div className="error-msg">{regError}</div>}
          <div style={{ textAlign: "center", marginTop: "1.2rem" }}>
            <button className="link-btn" onClick={() => setPage("login")}>← Retour à la connexion</button>
          </div>
        </div>
      </div>
    </div>
  );

  if (page === "eleve" && currentUser) {
    const elData = getEleveData(currentUser.matricule);
    const notesEl = elData ? getNotesEleve(elData.classeId, currentUser.matricule) : {};
    const moy = elData ? getMoyenne(notesEl) : null;
    const rangs = elData ? getRangs(elData.classeId) : {};
    const rang = rangs[currentUser.matricule.toUpperCase()];
    const obs = getObservation(moy);
    const cls = elData ? classes.find(c => c.id === elData.classeId) : null;
    const totalEleves = cls ? cls.eleves.length : 0;

    return (
      <div className="app">
        <style>{css}</style>
        <header className="header">
          <span className="header-brand"><span>Gestion</span> École</span>
          <div className="header-right">
            <span className="badge-role">Élève</span>
            <button className="btn-logout" onClick={logout}>Déconnexion</button>
          </div>
        </header>
        <div className="main">
          <h1 className="page-title">Mon espace</h1>
          <p className="page-subtitle">Consultez vos résultats scolaires</p>
          <div className="profil-card">
            <div className="profil-avatar">{initials(currentUser.nom, currentUser.prenoms)}</div>
            {[
              ["Nom", currentUser.nom],
              ["Prénoms", currentUser.prenoms],
              ["Date de naissance", currentUser.dob ? new Date(currentUser.dob).toLocaleDateString("fr-FR") : "—"],
              ["Matricule", currentUser.matricule],
              ["Classe", elData ? elData.classe : "Non affecté"],
              ["Moyenne générale", moy !== null ? (
                <span className="moy-badge" style={{ background: getObsColor(obs) + "20", color: getObsColor(obs) }}>{moy.toFixed(2)} / 20</span>
              ) : <span style={{ color: "#aaa" }}>Notes non disponibles</span>],
              ["Observation", <span style={{ color: getObsColor(obs), fontWeight: 600 }}>{obs}</span>],
              ["Rang", rang ? <span className="rang-badge">{rang}<sup>e</sup> / {totalEleves}</span> : <span style={{ color: "#aaa" }}>—</span>],
            ].map(([label, val], i) => (
              <div className="profil-info-row" key={i}>
                <span className="profil-label">{label}</span>
                <span className="profil-val">{val}</span>
              </div>
            ))}
            {elData && moy !== null && Object.keys(notesEl).length > 0 && (
              <div style={{ marginTop: "1.5rem" }}>
                <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#888", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.7rem" }}>Détail des notes</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                  {Object.entries(notesEl).filter(([, v]) => v !== "").map(([mat, note]) => (
                    <div key={mat} style={{ background: "#faf9f7", borderRadius: "8px", padding: "6px 10px", display: "flex", justifyContent: "space-between", fontSize: "0.82rem" }}>
                      <span style={{ color: "#666" }}>{mat}</span>
                      <span style={{ fontWeight: 600, color: "#1a2b4a" }}>{parseFloat(note).toFixed(1)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (page === "enseignant" && currentUser) {
    return (
      <div className="app">
        <style>{css}</style>
        <header className="header">
          <span className="header-brand"><span>Gestion</span> École</span>
          <div className="header-right">
            <span style={{ fontSize: "0.85rem", color: "#aaa" }}>{currentUser.prenoms} {currentUser.nom}</span>
            <span className="badge-role enseignant">Enseignant</span>
            <button className="btn-logout" onClick={logout}>Déconnexion</button>
          </div>
        </header>
        <div className="main">
          <h1 className="page-title">Saisie des notes</h1>
          <p className="page-subtitle">Sélectionnez une classe pour saisir ou modifier les notes</p>
          <div className="class-grid">
            {classes.map(cls => (
              <div key={cls.id} className={`class-card${selectedClass === cls.id ? " selected" : ""}`} onClick={() => { setSelectedClass(cls.id); initEditNotes(cls.id); setSaveFeedback(""); }}>
                <h3>{cls.name}</h3>
                <p>{cls.eleves.length} élève{cls.eleves.length !== 1 ? "s" : ""}</p>
              </div>
            ))}
          </div>
          {selectedClass && (() => {
            const cls = classes.find(c => c.id === selectedClass);
            if (!cls) return null;
            const rangs = getRangs(selectedClass);
            return (
              <div>
                <h2 style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.2rem", color: "#1a2b4a", marginBottom: "1rem" }}>{cls.name}</h2>
                <div className="notes-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Élève</th>
                        {MATIERES.map(m => <th key={m}>{m}</th>)}
                        <th>Moyenne</th>
                        <th>Observation</th>
                        <th>Rang</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cls.eleves.map(el => {
                        const mat = el.matricule.toUpperCase();
                        const existingNotes = (notes[selectedClass] || {})[mat] || {};
                        const editRow = editNotes[mat] || {};
                        const merged = { ...existingNotes, ...editRow };
                        const moy = getMoyenne(merged);
                        const obs = getObservation(moy);
                        const rang = rangs[mat];
                        return (
                          <tr key={mat}>
                            <td>
                              <div style={{ fontWeight: 500, fontSize: "0.85rem" }}>{el.nom} {el.prenoms}</div>
                              <div style={{ fontSize: "0.72rem", color: "#aaa" }}>{el.matricule}</div>
                            </td>
                            {MATIERES.map(m => (
                              <td key={m}>
                                <input className="note-input" type="number" min="0" max="20" step="0.5"
                                  value={editRow[m] !== undefined ? editRow[m] : (existingNotes[m] !== undefined ? existingNotes[m] : "")}
                                  onChange={e => handleNoteChange(mat, m, e.target.value)}
                                  placeholder="—"
                                />
                              </td>
                            ))}
                            <td>{moy !== null ? <span className="moy-badge" style={{ background: getObsColor(obs) + "20", color: getObsColor(obs) }}>{moy.toFixed(2)}</span> : <span style={{ color: "#ccc" }}>—</span>}</td>
                            <td><span style={{ color: getObsColor(obs), fontWeight: 500, fontSize: "0.82rem" }}>{obs}</span></td>
                            <td>{rang ? <span className="rang-badge">{rang}e</span> : <span style={{ color: "#ccc" }}>—</span>}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="save-bar">
                  <button className="btn-sm btn-success" onClick={() => saveNotes(selectedClass)}>Enregistrer les notes</button>
                  {saveFeedback && <span className="feedback">✓ {saveFeedback}</span>}
                </div>
              </div>
            );
          })()}
          {classes.length === 0 && <div className="empty-state">Aucune classe disponible. Contactez l'administrateur.</div>}
        </div>
      </div>
    );
  }

  if (page === "admin" && currentUser) {
    return (
      <div className="app">
        <style>{css}</style>
        <header className="header">
          <span className="header-brand"><span>Gestion</span> École</span>
          <div className="header-right">
            <span className="badge-role admin">Administrateur</span>
            <button className="btn-logout" onClick={logout}>Déconnexion</button>
          </div>
        </header>
        <div className="main">
          <h1 className="page-title">Tableau de bord administrateur</h1>
          <p className="page-subtitle">Gérez les classes, les élèves et les comptes utilisateurs</p>

          <div className="tabs">
            {[["classes", "Classes & Élèves"], ["comptes", "Comptes utilisateurs"], ["resultats", "Résultats"]].map(([k, v]) => (
              <button key={k} className={`tab${adminTab === k ? " active" : ""}`} onClick={() => setAdminTab(k)}>{v}</button>
            ))}
          </div>

          {notifAdmin && <div className="notif-bar">✓ {notifAdmin}</div>}

          {adminTab === "classes" && (
            <div>
              <div className="admin-section">
                <h2>Ajouter une classe</h2>
                <div className="inline-form">
                  <div className="form-group" style={{ flex: 2 }}>
                    <label>Nom de la classe</label>
                    <input type="text" placeholder="Ex: Terminale D" value={newClassName} onChange={e => setNewClassName(e.target.value)} />
                  </div>
                  <button className="btn-sm" onClick={addClasse} style={{ marginTop: "22px" }}>Ajouter</button>
                </div>
              </div>
              <div className="admin-section">
                <h2>Liste des classes ({classes.length})</h2>
                {classes.length === 0 && <p style={{ color: "#aaa", fontSize: "0.88rem" }}>Aucune classe enregistrée.</p>}
                {classes.map(cls => (
                  <div key={cls.id} className="classe-list-item">
                    <div>
                      <span style={{ fontWeight: 600, fontSize: "0.95rem" }}>{cls.name}</span>
                      <span className="stat-mini">{cls.eleves.length} élève{cls.eleves.length !== 1 ? "s" : ""}</span>
                    </div>
                    <button className="btn-sm btn-danger" onClick={() => deleteClasse(cls.id)}>Supprimer</button>
                  </div>
                ))}
              </div>
              <div className="admin-section">
                <h2>Ajouter un élève à une classe</h2>
                <div className="inline-form" style={{ flexWrap: "wrap", gap: "0.7rem" }}>
                  <div className="form-group"><label>Classe</label>
                    <select value={newEleve.classeId} onChange={e => setNewEleve(p => ({ ...p, classeId: e.target.value }))}>
                      <option value="">Sélectionner…</option>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label>Matricule</label><input type="text" placeholder="EL009" value={newEleve.matricule} onChange={e => setNewEleve(p => ({ ...p, matricule: e.target.value }))} /></div>
                  <div className="form-group"><label>Nom</label><input type="text" value={newEleve.nom} onChange={e => setNewEleve(p => ({ ...p, nom: e.target.value }))} /></div>
                  <div className="form-group"><label>Prénoms</label><input type="text" value={newEleve.prenoms} onChange={e => setNewEleve(p => ({ ...p, prenoms: e.target.value }))} /></div>
                  <div className="form-group"><label>Date de naissance</label><input type="date" value={newEleve.dob} onChange={e => setNewEleve(p => ({ ...p, dob: e.target.value }))} /></div>
                  <button className="btn-sm btn-success" onClick={addEleveToClasse} style={{ marginTop: "22px" }}>Ajouter l'élève</button>
                </div>
                {addEleveError && <div className="error-msg" style={{ marginTop: "0.7rem" }}>{addEleveError}</div>}
              </div>
              {classes.map(cls => cls.eleves.length > 0 && (
                <div key={cls.id} className="admin-section">
                  <h2>{cls.name} — Effectif</h2>
                  <div className="notes-table-wrap">
                    <table>
                      <thead><tr><th>Matricule</th><th>Nom</th><th>Prénoms</th><th>Naissance</th><th>Action</th></tr></thead>
                      <tbody>
                        {cls.eleves.map(el => (
                          <tr key={el.matricule}>
                            <td style={{ fontFamily: "monospace", fontSize: "0.85rem" }}>{el.matricule}</td>
                            <td>{el.nom}</td>
                            <td>{el.prenoms}</td>
                            <td>{el.dob ? new Date(el.dob).toLocaleDateString("fr-FR") : "—"}</td>
                            <td><button className="btn-sm btn-danger" onClick={() => deleteEleve(cls.id, el.matricule)}>Retirer</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}

          {adminTab === "comptes" && (
            <div className="admin-section">
              <h2>Comptes enregistrés ({Object.keys(users).length})</h2>
              {Object.keys(users).length === 0 && <p style={{ color: "#aaa", fontSize: "0.88rem" }}>Aucun compte utilisateur créé.</p>}
              <div className="notes-table-wrap">
                <table>
                  <thead><tr><th>Matricule</th><th>Nom</th><th>Prénoms</th><th>Date naiss.</th><th>Rôle</th></tr></thead>
                  <tbody>
                    {Object.values(users).map(u => (
                      <tr key={u.matricule}>
                        <td style={{ fontFamily: "monospace", fontSize: "0.85rem" }}>{u.matricule}</td>
                        <td>{u.nom}</td>
                        <td>{u.prenoms}</td>
                        <td>{u.dob ? new Date(u.dob).toLocaleDateString("fr-FR") : "—"}</td>
                        <td><span className={`badge-role ${u.role}`}>{u.role}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {adminTab === "resultats" && (
            <div>
              {classes.map(cls => {
                const rangs = getRangs(cls.id);
                const elevesSorted = [...cls.eleves].sort((a, b) => {
                  const ma = getMoyenne(getNotesEleve(cls.id, a.matricule));
                  const mb = getMoyenne(getNotesEleve(cls.id, b.matricule));
                  if (ma === null && mb === null) return 0;
                  if (ma === null) return 1;
                  if (mb === null) return -1;
                  return mb - ma;
                });
                return (
                  <div key={cls.id} className="admin-section">
                    <h2>{cls.name}</h2>
                    <div className="notes-table-wrap">
                      <table>
                        <thead><tr><th>Rang</th><th>Élève</th><th>Moyenne</th><th>Observation</th></tr></thead>
                        <tbody>
                          {elevesSorted.map(el => {
                            const n = getNotesEleve(cls.id, el.matricule);
                            const moy = getMoyenne(n);
                            const obs = getObservation(moy);
                            const rang = rangs[el.matricule.toUpperCase()];
                            return (
                              <tr key={el.matricule}>
                                <td>{rang ? <span className="rang-badge">{rang}e</span> : <span style={{ color: "#ccc" }}>—</span>}</td>
                                <td><span style={{ fontWeight: 500 }}>{el.nom} {el.prenoms}</span><br /><span style={{ fontSize: "0.72rem", color: "#aaa" }}>{el.matricule}</span></td>
                                <td>{moy !== null ? <span className="moy-badge" style={{ background: getObsColor(obs) + "20", color: getObsColor(obs) }}>{moy.toFixed(2)}/20</span> : <span style={{ color: "#ccc" }}>—</span>}</td>
                                <td><span style={{ color: getObsColor(obs), fontWeight: 500 }}>{obs}</span></td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return <div><style>{css}</style><div style={{ padding: "2rem" }}>Chargement…</div></div>;
}
