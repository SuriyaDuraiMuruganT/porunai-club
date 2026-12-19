import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

/** Rejects a request whose JSON body does not match the schema (400), and replaces req.body
 *  with the cleaned value. Use `.passthrough()` on a schema to keep unknown fields. */
export function validateBody(schema: ZodType) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      res.status(400).json({
        error: "Invalid request.",
        details: result.error.issues.slice(0, 5).map((i) => `${i.path.join(".") || "body"}: ${i.message}`),
      });
      return;
    }
    req.body = result.data;
    next();
  };
}
