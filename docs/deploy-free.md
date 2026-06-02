# Free Deploy Guide

This project is prepared for a free deployment stack:

- Render Free Web Service for the Node.js app
- MongoDB Atlas Free cluster for the database
- MongoDB GridFS for uploaded PDF/DOC/DOCX files
- YouTube URLs for videos

## Required Environment Variables

Set these in Render:

```text
NODE_ENV=production
MONGODB_URI=mongodb+srv://...
JWT_SECRET=long_random_secret
ADMIN_EMAIL=admin@iat.uz
ADMIN_PASSWORD=strong_password
FILE_STORAGE=gridfs
```

## Deploy Steps

1. Create a MongoDB Atlas Free cluster and copy the connection string.
2. Push this repository to GitHub.
3. In Render, create a new Web Service from the GitHub repository.
4. Use:
   - Build Command: `npm install`
   - Start Command: `npm start`
5. Add the environment variables above.
6. Deploy.

Render gives a free subdomain like:

```text
https://informatika.onrender.com
```

Do not upload production files to local disk. In production, set `FILE_STORAGE=gridfs` so uploaded files are stored permanently in MongoDB Atlas.
