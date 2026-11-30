// @ts-check
import { appRoot } from "@prisma/composer";
import { variable } from "@prisma/composer-prisma-cloud";
import { postgres } from "@prisma/composer-prisma-cloud/orm";
import { appData } from "./api/src/data.mjs";
import expenseTrackerApiService from "./api/src/service.mjs";

export default appRoot("expense-tracker", ({ provision }) => {
  // Deploy replays the committed migrations/ (found via api/prisma.config.ts)
  // before the service starts.
  const db = provision(
    postgres({ name: "database", contract: appData, config: "./api/prisma.config.ts" }),
  );

  const jwtSecret = provision(variable.secret({ name: "JWT_SECRET" })); // Signs the API's JWT access tokens.

  provision(expenseTrackerApiService, {
    deps: { db },
    input: { jwtSecret },
  });
});
