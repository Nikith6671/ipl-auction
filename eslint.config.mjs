import { dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
void __dirname;

export default [
  {
    ignores: [".next/**", "out/**", "build/**", "next-env.d.ts"],
  },
];
