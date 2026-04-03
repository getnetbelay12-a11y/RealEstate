const express = require('express');
const path = require('path');

const app = express();
const port = Number(process.env.INTERNAL_PORT || 6003);
const rootDir = path.join(__dirname, '..');
const internalDir = path.join(rootDir, 'apps', 'web');

app.use(express.static(internalDir));

app.get('*', (_req, res) => {
  res.sendFile(path.join(internalDir, 'index.html'));
});

app.listen(port, () => {
  console.log(`Shega internal console running on http://localhost:${port}`);
});
