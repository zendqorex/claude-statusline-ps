# Claude Code Status Line (Windows)

> ⭐ **Status Bar Pro** : 6 thèmes, alertes « limite proche », mode compact, anglais/français, macOS/Linux et app de bureau, installation en une commande.
> 👉 [zendqorex.gumroad.com/l/status-bar-pro](https://zendqorex.gumroad.com/l/status-bar-pro)

Une barre d'état colorée pour [Claude Code](https://docs.claude.com/en/docs/claude-code) sous Windows, sans dépendance. Deux versions :

- **App de bureau** : le plugin [`barre-statut/`](barre-statut), au-dessus de la zone de saisie (image ci-dessous).
- **Terminal** : le script PowerShell [`statusline.ps1`](statusline.ps1).

![Aperçu de la barre dans l'app de bureau : modèle, dossier, branche, contexte, limites 5h et 7j avec heure de remise à zéro](docs/barre-statut.png)

## Ce qu'elle affiche

| Ligne | App de bureau (`barre-statut`) | Terminal (`statusline.ps1`) |
|-------|--------------------------------|-----------------------------|
| 🤖 | Modèle · dossier · branche Git | Pareil, avec le hash court si HEAD est détachée (rien dans l'app) |
| 🧠 | Contexte utilisé | Pareil |
| ⏳ 5h | Limite **5 heures** · temps restant · heure de reset | Limite **5 heures** · temps restant |
| 📅 7j | Limite **7 jours** · temps restant · date et heure de reset | Limite **7 jours** · temps restant |

Couleurs des barres : 🟢 < 50 % · 🟡 50–79 % (🟠 dans le terminal) · 🔴 ≥ 80 %.
💀 à partir de 80 % : sur toutes les barres dans l'app, sur la ligne 7j dans le terminal.
Si une donnée n'est pas fournie par Claude Code, la ligne affiche `n/a`. C'est le cas des limites `5h` / `7j` avant la première réponse de la session, et sans abonnement claude.ai (Pro, Max ou Ultra).

## Prérequis

- Windows 10/11 avec Windows PowerShell 5.1 (ou PowerShell 7+)
- Claude Code
- `git` dans le PATH (optionnel, pour la branche)
- Un terminal qui gère les couleurs ANSI 256 et les emojis (Windows Terminal recommandé)

## Installation dans l'app de bureau (onglet Code)

L'app de bureau n'utilise pas le `statusLine` de `settings.json`. Pour elle, le dossier [`barre-statut/`](barre-statut) contient un plugin qui affiche les mêmes 4 lignes, avec en plus l'heure de remise à zéro des limites, juste au-dessus de la zone de saisie. Il reste masqué dans le terminal, qui a déjà sa status line.

Installation, au choix :

- **Dans l'app de bureau** : cliquez sur **+** à côté de la zone de saisie → **Plugins** → **Add marketplace** avec `zendqorex/claude-statusline-ps`, puis **Add plugin** sur `barre-statut`.
- **Dans une session Claude Code en terminal** :

  ```
  /plugin install barre-statut --marketplace zendqorex/claude-statusline-ps
  ```

  Répondez `y` pour ajouter la marketplace, puis choisissez la portée *user* pour l'avoir dans toutes vos sessions.
- **Depuis un shell** :

  ```powershell
  claude plugin install barre-statut --marketplace zendqorex/claude-statusline-ps
  ```

## Installation dans le terminal

### Automatique

```powershell
git clone https://github.com/zendqorex/claude-statusline-ps.git
cd claude-statusline-ps
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

Le script copie `statusline.ps1` dans `%USERPROFILE%\.claude\` et ajoute le bloc `statusLine` à `settings.json`, ou remplace celui qui s'y trouve. Si `settings.json` existait déjà, une copie `settings.json.bak` est créée. Redémarrez ensuite Claude Code.

### Manuelle

1. Copiez `statusline.ps1` dans `%USERPROFILE%\.claude\`.
2. Ajoutez dans `%USERPROFILE%\.claude\settings.json` :

```json
{
  "statusLine": {
    "type": "command",
    "command": "powershell -NoProfile -ExecutionPolicy Bypass -File \"C:\\Users\\<VOUS>\\.claude\\statusline.ps1\""
  }
}
```

3. Redémarrez Claude Code.

## Tester le script du terminal sans Claude Code

```powershell
Get-Content .\examples\sample-input.json -Raw | powershell -NoProfile -ExecutionPolicy Bypass -File .\statusline.ps1
```

L'exemple ne contient pas d'heure de remise à zéro : le temps restant n'apparaît donc pas.

## Personnalisation

**App de bureau** : les couleurs et les seuils sont dans les fonctions `couleur` et `couleurCase` de [`barre-statut/hooks/register.tsx`](barre-statut/hooks/register.tsx). Le seuil du 💀 est à part, dans la fonction `ligne`.

**Terminal** : les couleurs (codes ANSI 256) sont en haut de `statusline.ps1` :

```powershell
$GREEN = 71; $ORANGE = 208; $RED = 167; $DIM = 238; $BLUE = 75; $YELLOW = 220; $GRAY = 245; $WHITE = 255
```

Les seuils se règlent dans la fonction `Level-Color`, sauf celui du 💀, dans la fonction `Meter`.

## Licence

[MIT](LICENSE)
