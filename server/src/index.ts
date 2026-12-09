import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

app.listen(env.PORT, () => {
  console.info(`House Search BFF server listening on http://localhost:${env.PORT}`);
});
