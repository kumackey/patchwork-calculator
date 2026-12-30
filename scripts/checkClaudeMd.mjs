// CLAUDE.md の字数 (下のフォルダに置いたものも合わせる) が上限を超えていないか検査する。pnpm lint から呼ぶ。
// どの会話でも読まれるので、足すうちに伸びていかないように頭打ちにする
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import process from "node:process";

const LIMIT = 300;
const PATHS = ["CLAUDE.md", "**/CLAUDE.md"];

const listed = String(execFileSync("git", ["ls-files", ...PATHS]));
const files = listed.split("\n").filter((file) => existsSync(file));
const text = files.map((file) => readFileSync(file, "utf8")).join("");

if (text.length > LIMIT) {
  console.error(
    `CLAUDE.md が ${text.length} 字で、上限の ${LIMIT} 字を ${text.length - LIMIT} 字超えた。残すのは、無いとどの会話でもまちがえる文だけ。ほかはスキルや検査へ移す。上限の数字は上げない`,
  );
  process.exitCode = 1;
}
