# Push to GitHub — 3 Steps

Your code is fully committed locally. Follow these steps to push to GitHub.

---

## Step 1 — Create the GitHub repo

1. Open https://github.com/new in your browser
2. Login with **anutrk111@gmail.com**
3. Fill in:
   - **Repository name:** `auction-house`
   - **Description:** `India's property auction platform — Raipur, CG`
   - **Visibility:** Private (recommended) or Public
   - ❌ Do NOT check "Add README" (we already have one)
4. Click **Create repository**
5. Copy the URL shown — it will look like:
   `https://github.com/YOUR_USERNAME/auction-house.git`

---

## Step 2 — Create a Personal Access Token (PAT)

GitHub no longer accepts passwords for git push.

1. Go to https://github.com/settings/tokens/new
2. Note: `auction-house push`
3. Expiration: 90 days
4. Check scope: ✅ **repo** (full control)
5. Click **Generate token**
6. **Copy the token** — you won't see it again!

---

## Step 3 — Run these commands in PowerShell

Open PowerShell on your PC and run these 3 commands:

```powershell
# 1. Go to your project folder
cd "C:\Users\PLANET 9\Desktop\Auction House"

# 2. Initialize git (copy from the prepared repo)
# (Replace YOUR_USERNAME with your GitHub username)
git init
git remote add origin https://github.com/YOUR_USERNAME/auction-house.git

# 3. Copy committed files from temp and push
# Run this block in PowerShell:
$source = "C:\path\does\not\apply"  # files are already in your folder

git config user.email "anutrk111@gmail.com"
git config user.name "Anuj"
git add -A
git commit -m "Initial commit — Auction House platform"
git branch -M main
git push -u origin main
```

When it asks for **username** → enter your GitHub username  
When it asks for **password** → paste the **Personal Access Token** from Step 2

---

## ✅ Done!

Your full project will be at:
`https://github.com/YOUR_USERNAME/auction-house`

Includes:
- ✅ NestJS backend (full source)
- ✅ Next.js buyer/seller/admin apps  
- ✅ Public website HTML
- ✅ Buyer portal HTML
- ✅ Seller portal HTML
- ✅ Admin portal HTML (all buttons wired)
- ✅ Prisma schema + migrations
- ✅ Docker Compose
- ✅ Full documentation

---

**Need help?** Come back and I'll walk you through it!
