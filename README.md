# TRMNL Stock Vest Plugin

A Cloudflare Worker that powers a TRMNL ePaper display showing real-time stock vest information: ticker, current price, shares vesting, USD value, and days until vest date.

## How It Works

Your TRMNL device polls every 15 minutes → Cloudflare Worker fetches live price from finnhub → renders HTML as PNG → device displays image.

**Tech Stack:**
- Backend: TypeScript on Cloudflare Workers
- Display: HTML + Liquid templating  
- Stock Data: finnhub API (free tier)
- Deployment: GitHub Actions + Cloudflare Workers

## Deployment

### Option 1: GitHub Actions (Recommended)

Automatic deployment on every push to `main`.

1. **Create GitHub repository**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/trmnl-stock-vest-plugin.git
   git branch -M main
   git push -u origin main
   ```

2. **Get Cloudflare API credentials**
   - API Token: https://dash.cloudflare.com/profile/api-tokens (create token with "Edit Cloudflare Workers" permissions)
   - Account ID: visible in your dashboard URL

3. **Add GitHub secrets** (Repo → Settings → Secrets and variables → Actions)
   - `CLOUDFLARE_API_TOKEN` = your API token
   - `CLOUDFLARE_ACCOUNT_ID` = your account ID

4. **Push to trigger deployment**
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

Done! Monitor deployment in your repo's Actions tab.

### Option 2: Manual Deployment

1. **Install dependencies**
   ```bash
   npm install
   wrangler login
   ```

2. **Add account ID to wrangler.toml**
   ```toml
   account_id = "YOUR_CLOUDFLARE_ACCOUNT_ID"
   ```

3. **Deploy**
   ```bash
   wrangler deploy
   ```

## TRMNL Plugin Setup

1. **Get finnhub API key**: https://finnhub.io (free account)

2. **Create private plugin** at https://trmnl.com/account/plugins
   - Name: "Stock Vest"
   - Strategy: "Polling"

3. **Add Form Fields** in the "Form Fields" section. Paste this YAML:
   ```yaml
   - keyname: ticker
     field_type: string
     name: Stock Ticker
     description: Stock symbol (e.g., AAPL)

   - keyname: shares
     field_type: number
     name: Shares Vesting
     description: Number of shares to vest
     min: 1

   - keyname: vestDate
     field_type: date
     name: Vest Date
     description: Date shares vest (MM/DD/YYYY)

   - keyname: apiKey
     field_type: password
     name: finnhub API Key
     description: Get free key at finnhub.io
   ```

4. **Configure Polling Settings**:
   
   **Polling URL(s)**:
   ```
   https://trmnl-stock-vest.YOUR_USERNAME.workers.dev?ticker={{ ticker }}&shares={{ shares }}&vestDate={{ vestDate }}&apiKey={{ apiKey }}
   ```
   Replace `YOUR_USERNAME` with your Cloudflare account username.
   
   **Polling Verb**: GET
   
   **Polling Headers**: (leave empty)
   
   **Polling Body**: (leave empty)
   
   **Max refresh rate**: Every 15 mins

5. **Copy markup** from `trmnl-plugin.html` into plugin's Markup tab

6. **Add to device** and configure with your stock details

## Display

Shows on your ePaper device:
```
┌─────────────────────────────┐
│  AAPL        $225.50        │
├──────────────┬──────────────┤
│ Shares       │ Days Until   │
│ 1,000        │     145      │
├──────────────┴──────────────┤
│    Current Value             │
│    $225,500.00               │
└─────────────────────────────┘
   Vests: Jun 15, 2025
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "No account id found" | Add `account_id = "..."` to `wrangler.toml` |
| "Authentication failed" | Verify GitHub secrets are set correctly |
| "Invalid ticker" | Use uppercase ticker (AAPL, not aapl) |
| "Deployment doesn't trigger" | Check branch is `main`, verify `.github/workflows/deploy.yml` exists |

## Rollback

```bash
# Revert to previous version
git revert COMMIT_HASH
git push origin main
# GitHub Actions automatically redeploys
```

## Files

```
worker.ts                      # Cloudflare Worker backend
trmnl-plugin.html             # Display template  
trmnl-plugin-simple.html      # Minimal version for testing
.github/workflows/deploy.yml  # GitHub Actions workflow
wrangler.toml                 # Worker config
package.json                  # Dependencies
```

## Security

- API keys stored in GitHub Secrets (never visible)
- finnhub key passed via query parameter (over HTTPS)
- Worker uses 5-minute response caching
- No data stored permanently

## Resources

- **TRMNL Docs**: https://docs.trmnl.com
- **TRMNL Plugin Strategies**: https://help.trmnl.com/en/articles/17434705-plugin-strategies
- **TRMNL Form Builder**: https://help.trmnl.com/en/articles/10513740-custom-plugin-form-builder
- **Cloudflare Workers**: https://developers.cloudflare.com/workers
- **Wrangler GitHub Action**: https://github.com/cloudflare/wrangler-action
- **finnhub API**: https://finnhub.io/docs/api

## License

MIT
