# IAT Platform — Claude Context

## Loyiha
Informatika va Axborot Texnologiyalari Ta'lim Platformasi (dissertation loyihasi).

## Tech Stack
- Backend: Node.js + Express
- Database: MongoDB + Mongoose
- Auth: JWT (httpOnly cookie, 7 kun, refresh token yo'q)
- File storage: Multer → /public/uploads/materials/
- Frontend: EJS + Vanilla JS
- Styling: Tailwind CSS
- Xavfsizlik: helmet, express-rate-limit, express-validator

## Qarorlar
- Til: faqat O'zbek
- Deploy: local first, keyin server
- Cookie: httpOnly, secure: process.env.NODE_ENV === 'production', sameSite: strict

## Foydalanuvchi rollari
- student: ro'yxatdan o'tish, materiallar/video/test
- admin: .env dan credentials, seeder orqali yaratiladi, alohida adminAuth middleware

## Spec fayli
docs/superpowers/specs/2026-04-09-iat-platform-design.md

## Holat
- [x] Design spec yozildi va tasdiqlandi
- [ ] Implementation plan (writing-plans)
- [ ] Kod yozish
