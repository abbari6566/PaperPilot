import type { Request, Response, NextFunction } from "express";
import type { ZodTypeAny } from "zod";

type Source = "body" | "params" | "query";

export function validate(
  schema: ZodTypeAny,
  source: Source = "body"
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    req[source] = schema.parse(req[source]);
    next();
  };
}
