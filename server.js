
const app = require('./src/app');
const { connectDB } = require('./src/db/connect');
const { env } = require('./src/config/env');

(async () => {
  await connectDB();
  require('./src/cron/cron');
  app.listen(env.PORT, () => {
    console.log(`🚀 Server listening on http://localhost:${env.PORT}`);
  });
})();
