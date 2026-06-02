# Free Deploy Guide

This project is prepared for a free deployment stack:

- Render Free Web Service for the Node.js app
- MongoDB Atlas Free cluster for the database
- Cloudinary Free plan for uploaded PDF/DOC/DOCX files
- YouTube URLs for videos

## Required Environment Variables

Set these in Render:

```text
NODE_ENV=production
MONGODB_URI=mongodb+srv://...
JWT_SECRET=long_random_secret
ADMIN_EMAIL=admin@iat.uz
ADMIN_PASSWORD=strong_password
CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name
```

## Deploy Steps

1. Create a MongoDB Atlas Free cluster and copy the connection string.
2. Create a Cloudinary Free account and copy `CLOUDINARY_URL`.
3. Push this repository to GitHub.
4. In Render, create a new Web Service from the GitHub repository.
5. Use:
   - Build Command: `npm install`
   - Start Command: `npm start`
6. Add the environment variables above.
7. Deploy.

Render gives a free subdomain like:

```text
https://informatika.onrender.com
```

Do not upload production files to local disk. In production, set `CLOUDINARY_URL` so uploaded files are stored permanently in Cloudinary.
