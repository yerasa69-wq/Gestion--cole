# Gestion École

Portail de gestion scolaire pour lycée.

## Comptes de test
- **Admin** : matricule `12174303D`
- **Élèves démo** : EL001 à EL008 (créer un compte d'abord sur le site)
- **Enseignant** : créer un compte avec n'importe quel matricule enseignant

---

## Déploiement sur Netlify (recommandé — gratuit)

### Option A — Glisser-déposer (le plus simple, 2 minutes)
1. Va sur [netlify.com](https://netlify.com) et connecte-toi
2. Dans le terminal local :
   ```bash
   npm install
   npm run build
   ```
3. Glisse le dossier `dist/` généré dans la zone de dépôt sur Netlify
4. Ton site est en ligne avec une URL du type `https://xxx.netlify.app`

### Option B — Via GitHub
1. Pousse ce dossier sur un dépôt GitHub
2. Sur Netlify : **Add new site → Import from Git**
3. Sélectionne le dépôt → Netlify détecte tout automatiquement
4. Clique **Deploy site**

---

## Déploiement sur Vercel (gratuit)

1. Pousse ce dossier sur GitHub
2. Va sur [vercel.com](https://vercel.com) → **New Project**
3. Importe le dépôt GitHub
4. Vercel détecte Vite automatiquement → clique **Deploy**

---

## Lancer en local

```bash
npm install
npm run dev
```

Puis ouvre `http://localhost:5173`
