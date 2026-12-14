# Urmia AI

یک دستیار هوش مصنوعی شخصی، متن‌باز (MIT) و چندکاره برای **چت عمومی**، **کدنویسی** و **تحلیل اسناد** با رابط کاربری دوزبانه (**فارسی RTL / انگلیسی LTR**)، تغییر تم **روشن / تیره** و آماده استقرار مستقیم از GitHub روی **Cloudflare Pages + Workers AI**.

An open-source, bilingual (Persian/English) personal AI workspace for general chat, software engineering, and document analysis, designed for zero-database local storage and one-click GitHub deployment to Cloudflare Pages with free Cloudflare Workers AI open-weight models.

---

## ویژگی‌ها | Features

- **چندکاره (Multi-Mode)**: حالت‌های تخصصی گفتگوی عمومی، کدنویسی (با بلوک کد LTR و کپی سریع) و تحلیل اسناد.
- **تحلیل اسناد در مرورگر (Client-Side Document Parsing)**: پشتیبانی از فایل‌های `PDF`، `Markdown`، `TXT`، `CSV`، `JSON` و فایل‌های کد بدون ارسال فایل‌های سنگین به سرور.
- **موتور متن‌باز کلودفلر (Cloudflare Workers AI)**: از پیش پیکربندی‌شده در `functions/api/chat.ts` و `wrangler.toml` با مدل‌های متن‌باز:
  - `@cf/meta/llama-3.3-70b-instruct-fp8-fast`
  - `@cf/qwen/qwen2.5-coder-32b-instruct`
  - `@cf/deepseek-ai/deepseek-r1-distill-qwen-32b`
  - `@cf/qwen/qwen3.8-27b`
- **بدون نیاز به دیتابیس و رمز عبور**: تاریخچه گفتگوها، پرامپت سیستمی اختصاصی، زبان و تم در `localStorage` مرورگر ذخیره می‌شوند و امکان خروجی/ورودی JSON دارند.

---

## راهنمای انتشار در GitHub و دیپلوی روی Cloudflare Pages

### ۱. قرار دادن کد در گیت‌هاب
```bash
git init
git add .
git commit -m "Initial commit: Urmia AI"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/urmia-ai.git
git push -u origin main
```

### ۲. ساخت پروژه در Cloudflare Pages
1. وارد داشبورد Cloudflare شوید و به بخش **Workers & Pages > Create > Pages > Connect to Git** بروید.
2. مخزن GitHub خود را انتخاب کنید.
3. تنظیمات ساخت (Build Settings) را به شکل زیر وارد کنید:
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. پروژه را Deploy کنید.

### ۳. اتصال به مدل‌های رایگان Workers AI
1. در تنظیمات پروژه Pages به مسیر **Settings > Bindings > Add > Workers AI** بروید.
2. مقدار **Variable name** را دقیقاً برابر `AI` قرار دهید (مطابق `wrangler.toml`).
3. یک بار پروژه را **Retry deployment** کنید تا تابع `functions/api/chat.ts` به شبکه Workers AI متصل شود.

---

## اجرای محلی (Local Development)

برای اجرای محلی در حالت توسعه (با آداپتور سرور `server.ts` و `GEMINI_API_KEY`):

```bash
npm install
cp .env.example .env
# Add your GEMINI_API_KEY in .env
npm run dev
```

سپس مرورگر را روی `http://localhost:3000` باز کنید.

---

## مجوز | License

منتشرشده تحت مجوز [MIT](./LICENSE).
