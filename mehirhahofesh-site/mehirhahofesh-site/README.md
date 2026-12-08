# מחיר החופש

בלוג חופש כלכלי בעברית, אנונימי. אתר סטטי מוכן לפריסה ללא build step.

## מה בפנים

- **49 קבצים** סטטיים: HTML, CSS, JS
- **12 פוסטים** מלאים
- **11 כלים/מחשבונים**
- **3 מדורים**: חיסכון, השקעות, חופש בחירה
- השוואת בתי השקעות עם נתוני עמלות מנוב׳ 2026
- SEO: sitemap.xml, feed.xml (RSS), meta tags, JSON-LD
- Mobile-first, RTL, מצב כהה/בהיר
- עמודים משפטיים: פרטיות, תנאי שימוש, גילוי נאות

## איך מעלים ל-GitHub + Netlify

1. **GitHub**: צור repository חדש בשם `mehirhahofesh-site`
2. גרור את כל הקבצים מתיקיית `mehirhahofesh-site/` לתיבת "drag your files"
3. לחץ Commit changes
4. **Netlify**: לחץ "Add new site" → "Import an existing project" → GitHub → בחר את ה-repo
5. Build command: השאר ריק. Publish directory: `.` (נקודה)
6. לחץ Deploy. האתר יעלה תוך כדקה בכתובת זמנית `random-name.netlify.app`
7. ב-Netlify תפריט Domain settings → Options → Edit site name, שים `mehirhahofesh`

## קונפיגורציה

לפני עליה לאוויר, החלף בקבצים אלה את הדומיין הסופי:

- `data.js` (בסורס) → `SITE_URL` לכתובת שלך
- `robots.txt` → שורת `Sitemap:`
- `sitemap.xml` → הכתובות
- אחרי החלפה, הרץ מחדש `node build.js`

## עריכת פוסטים

כרגע: ערוך `data.js`, הרץ `node build.js`, העלה מחדש.
אחר כך: אפשר להפוך ל-Astro עם Markdown, לכשתרצה.

## ספק הניוזלטר (MailerLite)

בקובץ `app.js` (מחופש `__nl`) החלף את ה-stub ב-form action של MailerLite אמיתי.

## קישורי שותפים

עריכה: `data.js` → בטבלת `BRK`, הוסף שדה `url: 'https://...'`, ובקובץ `layout.js` עדכן את ה-button handler.

---

נוצר אוטומטית על ידי Claude · דצמבר 2026
