# Neon Calc — Official Website & Free Online Calculators

[![License: MIT](https://img.shields.io/badge/License-MIT-34D399.svg)](LICENSE)
[![Google Play](https://img.shields.io/badge/Google%20Play-Download%20Neon%20Calc-34D399?logo=google-play)](https://play.google.com/store/apps/details?id=com.ramascript.neoncalc)

The official, open-source website for **[Neon Calc](https://play.google.com/store/apps/details?id=com.ramascript.neoncalc)** — a fast, minimal, **ad-free** Android calculator featuring scientific mode, 7 offline everyday tools, and a live currency converter.

- **Live Website:** https://ramascript.com/neon-calc/
- **Android App:** https://play.google.com/store/apps/details?id=com.ramascript.neoncalc
- **Privacy Policy:** https://ramascript.com/neon-calc/privacy-policy.html

## Included Interactive Web Tools

Zero tracking, zero ads, zero build step — pure HTML, CSS, and safe vanilla JS (no `eval()`):

| Page | Description |
| :--- | :--- |
| `index.html` | Landing page + interactive Basic & Scientific Calculator |
| `gst-calculator.html` | GST & Tax Calculator (`+GST` / `−GST`, CGST/SGST split) |
| `emi-calculator.html` | Loan EMI Calculator with interactive Principal vs Interest donut chart |
| `sip-calculator.html` | Monthly SIP & Lump Sum Compound Interest Calculator |
| `unit-converter.html` | 10 categories incl. **Bigha, Gaj, Marla, Acre, Tola** |
| `currency-converter.html` | Live currency converter with offline fallback rates |
| `discount-tip-calculator.html` | Sale discount, tax, tip & bill split |
| `age-bmi-calculator.html` | Percentage modes, exact age & BMI calculator |
| `privacy-policy.html` | Play Store–compliant privacy policy |
| `terms.html` | Terms of use |

## SEO & Performance Built-In

- Unique `<title>`, meta description, canonical URL, OpenGraph & Twitter cards on every page
- JSON-LD structured data (`SoftwareApplication`, `WebApplication`, `FAQPage`, `BreadcrumbList`)
- `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `site.webmanifest`, `.nojekyll`, and `404.html`
- Accessible semantic HTML, skip-to-content link, keyboard shortcuts on calculator
- 4 switchable minimal accent themes (`Mint`, `Ice`, `Mono`, `Warm`) + Dark / Light mode

## Run Locally

```bash
git clone https://github.com/ramascript/neon-calc.git
cd neon-calc
python3 -m http.server 8080
```

## License

MIT © 2026 [RamaScript](https://github.com/ramascript) — see [LICENSE](LICENSE).
