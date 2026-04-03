const express = require('express');
const path = require('path');

const app = express();
const port = Number(process.env.CUSTOMER_PORT || 6002);
const rootDir = path.join(__dirname, '..');
const publicDir = path.join(rootDir, 'apps', 'web', 'public');

app.use(express.static(publicDir));

app.get('*', (_req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.listen(port, () => {
  console.log(`Shega customer site running on http://localhost:${port}`);
});
