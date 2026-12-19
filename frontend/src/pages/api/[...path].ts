import type { NextApiRequest, NextApiResponse } from "next";
// The whole REST API lives in /backend and is served by this one catch-all route,
// so the website and the API run as a single Next.js app on a single port.
import { app } from "../../../../backend/src/app";

export const config = {
  api: {
    bodyParser: false, // Express parses the body itself
    externalResolver: true, // Express sends the response
    responseLimit: false,
  },
};

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  return app(req, res);
}
