/**
 * Compiles index.ts, and the files in the app's lib/ that it reaches, into dist/.
 *
 * TypeScript leaves the "@/" alias as written, in both the .js and the .d.ts files, so each
 * import is rewritten to a relative path here. Anything that is neither one of our own
 * compiled files nor zod stops the build.
 */
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const here = import.meta.dirname;
const repo = path.resolve(here, "../..");
const dist = path.join(here, "dist");

function stopOn(diagnostics) {
  if (diagnostics.length === 0) return;
  console.error(
    ts.formatDiagnostics(diagnostics, {
      getCanonicalFileName: (f) => f,
      getCurrentDirectory: () => repo,
      getNewLine: () => "\n",
    }),
  );
  process.exit(1);
}

const configPath = path.join(here, "tsconfig.build.json");
const { config, error } = ts.readConfigFile(configPath, ts.sys.readFile);
stopOn(error ? [error] : []);
const { options, fileNames, errors } = ts.parseJsonConfigFileContent(config, ts.sys, here);
stopOn(errors);

const program = ts.createProgram(fileNames, options);
stopOn(ts.getPreEmitDiagnostics(program));

/** dist/lib/rules/apy.js -> rules/apy.js, and dist/packages/rules/index.js -> index.js */
const output = new Map();
program.emit(undefined, (file, text) => {
  const name = path.relative(dist, file).split(path.sep).join("/");
  output.set(name.replace(/^(lib|packages\/rules)\//, ""), text);
});

function resolveImport(from, specifier) {
  if (specifier === "zod") return specifier;
  if (specifier.startsWith("@/lib/")) {
    const target = specifier.slice("@/lib/".length);
    for (const file of [`${target}.js`, `${target}/index.js`]) {
      if (!output.has(file)) continue;
      const relative = path.posix.relative(path.posix.dirname(from), file);
      return relative.startsWith(".") ? relative : `./${relative}`;
    }
  }
  throw new Error(`${from} imports "${specifier}", which the package cannot include.`);
}

fs.rmSync(dist, { recursive: true, force: true });
for (const [name, text] of output) {
  // Replace from the end, so that earlier positions stay correct.
  const imports = ts.preProcessFile(text).importedFiles.reverse();
  const rewritten = imports.reduce(
    // `pos` is the opening quote, and `end` leaves out the closing one.
    (code, { fileName, pos }) =>
      code.slice(0, pos + 1) + resolveImport(name, fileName) + code.slice(pos + 1 + fileName.length),
    text,
  );
  const file = path.join(dist, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, rewritten);
}

fs.copyFileSync(path.join(repo, "LICENSE"), path.join(here, "LICENSE"));
