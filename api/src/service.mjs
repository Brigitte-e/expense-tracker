// @ts-check
import node from "@prisma/composer/node";
import { secretString } from "@prisma/composer/arktype";
import { compute } from "@prisma/composer-prisma-cloud";
import { postgres } from "@prisma/composer-prisma-cloud/orm";
import { type } from "arktype";
import { appData } from "./data.mjs";

export default compute({
  name: "api",
  deps: { db: postgres(appData) },
  input: type({ jwtSecret: secretString() }),
  // `nest build` emits api/dist; this module lives in src/, so the built
  // tree is one level up. composer-main.mjs (copied from src/ as a Nest
  // asset, like this file) reads load()/input() and boots dist/main.js.
  build: node({
    module: import.meta.url,
    dir: "../dist",
    entry: "composer-main.mjs",
    dependencies: "external",
  }),
});
