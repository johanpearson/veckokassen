// npm run -s starter-recipes > supabase/migrations/<time>_starter_recipes.sql
// Always to a new file once the last one is on main, since a migration only runs once.
import { migrationFor } from "./migration-for.ts";
import { starterRecipes } from "./starter-recipes.ts";

process.stdout.write(migrationFor(starterRecipes));
