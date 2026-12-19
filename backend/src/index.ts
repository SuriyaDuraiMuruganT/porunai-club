import "./config";
import { app } from "./app";

const port = Number(process.env.PORT || 4000);

// On Vercel the platform calls the exported app; locally we listen on a port.
if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Porunai backend running on http://localhost:${port}`);
  });
}

export { app };
export default app;
