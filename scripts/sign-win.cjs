// Signs the Windows .exe files electron-builder makes (the app, the installer, the uninstaller).
// electron-builder calls it once per file (win.signtoolOptions.sign in package.json).
//
// Nothing set → the file stays unsigned and the build goes on, like before.
// MAKINA_SIGN picks how to sign:
//
//   signtool : the certificate is in the Windows certificate store. That covers a Certum SimplySign cloud
//              certificate (its desktop app shows it as a smart card), a USB token, or any provider whose
//              signing key is reached through Windows (a KSP).
//              MAKINA_CERT_SHA1   the certificate's thumbprint (certmgr.msc → the certificate → Details → Thumbprint)
//              SIGNTOOL           optional path to signtool.exe (default: the copy electron-builder downloads)
//
//   esigner  : SSL.com eSigner, through their CodeSignTool (needs Java).
//              ESIGNER_TOOL       path to CodeSignTool.bat
//              ESIGNER_USERNAME, ESIGNER_PASSWORD, ESIGNER_CREDENTIAL_ID, ESIGNER_TOTP_SECRET
//
// MAKINA_TIMESTAMP optionally replaces the RFC 3161 timestamp server (the signature stays valid after the
// certificate expires because of it).
// Secrets come only from the environment. This file never prints them.

const { execFileSync } = require("child_process");
const path = require("path");

const TIMESTAMP = process.env.MAKINA_TIMESTAMP || "http://timestamp.digicert.com";

async function signtoolPath() {
  if (process.env.SIGNTOOL) return process.env.SIGNTOOL;
  const { getSignToolPath } = require("app-builder-lib/out/toolsets/windows");
  const tool = await getSignToolPath(undefined, true);
  return tool.path;
}

function need(name) {
  const v = process.env[name];
  if (!v) throw new Error(`sign-win: ${name} is not set`);
  return v;
}

function run(file, args, secret = []) {
  try {
    execFileSync(file, args, { stdio: ["ignore", "inherit", "pipe"], windowsHide: true });
  } catch (e) {
    let msg = String((e.stderr && e.stderr.toString()) || e.message || e);
    for (const s of secret) if (s) msg = msg.split(s).join("***");
    throw new Error(`sign-win: signing failed: ${msg.trim().slice(0, 800)}`);
  }
}

exports.default = async function sign(config) {
  const file = config.path;
  const mode = (process.env.MAKINA_SIGN || "").trim().toLowerCase();
  if (!mode) {
    console.log(`  • not signed (MAKINA_SIGN is not set): ${path.basename(file)}`);
    return;
  }
  // Cloud signing services count every signature: SHA-256 only (package.json signingHashAlgorithms).
  if (config.hash && config.hash !== "sha256") return;

  if (mode === "signtool") {
    const sha1 = need("MAKINA_CERT_SHA1").replace(/[\s‎]+/g, "").toUpperCase();
    if (!/^[0-9A-F]{40}$/.test(sha1)) {
      throw new Error("sign-win: MAKINA_CERT_SHA1 must be your certificate's 40-character thumbprint (certmgr.msc → the certificate → Details → Thumbprint). No certificate yet? Run Remove-Item Env:MAKINA_SIGN to build unsigned.");
    }
    const args = ["sign", "/sha1", sha1, "/fd", "sha256", "/tr", TIMESTAMP, "/td", "sha256"];
    if (config.name) args.push("/d", config.name);
    if (config.site) args.push("/du", config.site);
    args.push(file);
    run(await signtoolPath(), args);
  } else if (mode === "esigner") {
    const tool = need("ESIGNER_TOOL");
    const secret = [need("ESIGNER_PASSWORD"), need("ESIGNER_TOTP_SECRET")];
    const args = [
      "sign",
      `-username=${need("ESIGNER_USERNAME")}`,
      `-password=${secret[0]}`,
      `-credential_id=${need("ESIGNER_CREDENTIAL_ID")}`,
      `-totp_secret=${secret[1]}`,
      `-input_file_path=${file}`,
      "-override",
    ];
    // CodeSignTool.bat must run from its own folder (it finds its jar and Java there).
    const cwd = path.dirname(tool);
    const fail = (msg) => {
      for (const s of secret) if (s) msg = msg.split(s).join("***");
      throw new Error(`sign-win: eSigner failed: ${msg.trim().slice(0, 800)}`);
    };
    let out = "";
    try {
      out = execFileSync("cmd.exe", ["/d", "/s", "/c", path.basename(tool), ...args], { cwd, stdio: ["ignore", "pipe", "pipe"], windowsHide: true }).toString();
    } catch (e) {
      fail(`${e.stdout ? e.stdout.toString() : ""}${e.stderr ? e.stderr.toString() : ""}` || String(e.message || e));
    }
    // CodeSignTool can print an error and still exit 0.
    if (/\berror\b/i.test(out) && !/signed successfully/i.test(out)) fail(out);
  } else {
    throw new Error(`sign-win: MAKINA_SIGN="${mode}" is unknown (use signtool or esigner)`);
  }
  console.log(`  • signed (${mode}): ${path.basename(file)}`);
};
