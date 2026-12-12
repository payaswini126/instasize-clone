import app from './app.js';

const port = Number(process.env.PORT ?? 4617);
app.listen(port, () => console.log(`Fitsy API on http://localhost:${port}`));
