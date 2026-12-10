# Claude Code Status Line (PowerShell)

Une status line colorée pour [Claude Code](https://docs.claude.com/en/docs/claude-code) sous Windows, écrite en PowerShell pur — aucune dépendance.

![Aperçu de la barre dans l'app de bureau : modèle, dossier, branche, contexte, limites 5h et 7j avec heure de remise à zéro](docs/barre-statut.png)

## Ce qu'elle affiche

| Ligne | Contenu |
|-------|---------|
| 1 | Modèle actif · dossier courant · branche Git (ou hash court en HEAD détachée) |
| 2 | Remplissage de la fenêtre de contexte |
| 3 | Utilisation de la limite **5 heures** + temps restant avant reset |
| 4 | Utilisation de la limite **7 jours** + temps restant (💀 au-delà de 80 %) |

Couleurs des barres : 🟢 < 50 % · 🟠 50–79 % · 🔴 ≥ 80 %.
Si une donnée n'est pas fournie par Claude Code, la ligne affiche `n/a`.

## Prérequis

- Windows 10/11 avec Windows PowerShell 5.1 (ou PowerShell 7+)
- Claude Code
- `git` dans le PATH (optionnel, pour la branche)
- Un terminal qui gère les couleurs ANSI 256 et les emojis (Windows Terminal recommandé)

## Installation

### Automatique

```powershell
git clone https://github.com/zendqorex/claude-statusline-ps.git
cd claude-statusline-ps
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

Le script copie `statusline.ps1` dans `%USERPROFILE%\.claude\` et ajoute le bloc `statusLine` à `settings.json` (une copie `settings.json.bak` est créée).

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

## Application de bureau Claude (onglet Code)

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

Les barres `5h` / `7j` affichent `n/a` jusqu'à la première réponse de la session.

## Tester sans Claude Code

```powershell
Get-Content .\examples\sample-input.json -Raw | powershell -NoProfile -ExecutionPolicy Bypass -File .\statusline.ps1
```

## Personnalisation

Les couleurs (codes ANSI 256) sont définies en haut de `statusline.ps1` :

```powershell
$GREEN = 71; $ORANGE = 208; $RED = 167; $DIM = 238; $BLUE = 75; $YELLOW = 220; $GRAY = 245; $WHITE = 255
```

Les seuils se règlent dans la fonction `Level-Color`.

## Licence

[MIT](LICENSE)
