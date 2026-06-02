const { MongoMemoryServer } = require('mongodb-memory-server');

async function main() {
  const mongo = await MongoMemoryServer.create({
    instance: { dbName: 'iat_platform_local' }
  });

  process.env.MONGODB_URI = mongo.getUri();
  process.env.NODE_ENV = process.env.NODE_ENV || 'development';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'local_dev_secret';
  process.env.ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@iat.uz';
  process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123456';

  const app = require('../server');
  const port = process.env.PORT || 3000;
  const server = app.listen(port, () => {
    console.log(`Local MongoDB: ${process.env.MONGODB_URI}`);
    console.log(`Server ishga tushdi: http://localhost:${port}`);
    console.log(`Admin: ${process.env.ADMIN_EMAIL} / ${process.env.ADMIN_PASSWORD}`);
  });

  async function shutdown() {
    server.close(async () => {
      await mongo.stop();
      process.exit(0);
    });
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
