import fs from 'fs';
import path from 'path';

const args = process.argv.slice(2);
const versionFlagIndex = args.findIndex((a) => a === '--version');
const releaseVersion = versionFlagIndex !== -1 ? args[versionFlagIndex + 1] : undefined;

const root = process.cwd();
const requiredFiles = ['README.md', 'LICENSE', 'manifest.json', 'main.js', 'styles.css'];

for (const rel of requiredFiles) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    console.error(`Missing required file: ${rel}`);
    process.exit(1);
  }
}

const manifestPath = path.join(root, 'manifest.json');
const packagePath = path.join(root, 'package.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));

if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) {
  console.error(`manifest.json version must be x.y.z format. Found: ${manifest.version}`);
  process.exit(1);
}

if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) {
  console.error(`package.json version must be x.y.z format. Found: ${pkg.version}`);
  process.exit(1);
}

if (manifest.version !== pkg.version) {
  console.error(`manifest.json version (${manifest.version}) and package.json version (${pkg.version}) must match.`);
  process.exit(1);
}

if (releaseVersion && manifest.version !== releaseVersion) {
  console.error(`Release version (${releaseVersion}) must match manifest/package version (${manifest.version}).`);
  process.exit(1);
}

if (/obsidian/i.test(manifest.id)) {
  console.error(`manifest id must not contain "obsidian". Found: ${manifest.id}`);
  process.exit(1);
}

if (!manifest.author || typeof manifest.author !== 'string') {
  console.error('manifest author is required.');
  process.exit(1);
}

if (!manifest.description || manifest.description.length > 250 || !manifest.description.endsWith('.')) {
  console.error('manifest description is required, must be <= 250 chars, and end with a period.');
  process.exit(1);
}

console.log('Submission validation passed.');
