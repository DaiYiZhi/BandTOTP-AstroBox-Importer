import AstroBox, { type PickFileReturn } from "astrobox-plugin-sdk";
import { parseImportText, type ParseIssue } from "./parser";

const PACKAGE_NAME = "com.lst.bandtotp";

type PickedFile = PickFileReturn & {
  text?: string;
  text_len?: number;
};

let pickedFile: PickedFile | null = null;
let pickedText = "";
let busy = false;

const pickFileCallback = AstroBox.native.regNativeFun(() => pickFile());
const importCallback = AstroBox.native.regNativeFun(() => importKeys());

const ui = [
  {
    node_id: "pickFile",
    visibility: true,
    disabled: false,
    content: {
      type: "Button",
      value: {
        primary: true,
        text: "Pick URI file",
        callback_fun_id: pickFileCallback,
      },
    },
  },
  {
    node_id: "importKeys",
    visibility: true,
    disabled: true,
    content: {
      type: "Button",
      value: {
        primary: true,
        text: "Import to Band",
        callback_fun_id: importCallback,
      },
    },
  },
  {
    node_id: "status",
    visibility: true,
    disabled: false,
    content: {
      type: "Text",
      value: "Pick a UTF-8 txt file. One otpauth://totp/... URI per line.",
    },
  },
];

AstroBox.lifecycle.onLoad(() => {
  console.log("BandTOTP-Importer-JS loaded");
  updateStatus("Pick a URI text file.");
});

try {
  render();
} catch (error) {
  console.error(error);
}

async function pickFile() {
  if (busy) return;

  try {
    pickedFile = await pickTextFile();
    pickedText = await readPickedText(pickedFile);
    ui[1].disabled = false;
    updateStatus(`Selected: ${getFileName(pickedFile.path)} (${formatBytes(pickedFile.size)})`);
  } catch (error: any) {
    pickedFile = null;
    pickedText = "";
    ui[1].disabled = true;
    updateStatus(`Pick failed: ${error?.message ?? error}`);
  }
}

async function importKeys() {
  if (!pickedFile || busy) return;

  busy = true;
  ui[0].disabled = true;
  ui[1].disabled = true;
  updateStatus("Parsing file...");

  try {
    const parsed = parseImportText(pickedText);
    if (parsed.entries.length === 0) {
      updateStatus(`No importable URI found. ${formatIssues(parsed.skipped)}`);
      return;
    }

    updateStatus("Finding BandTOTP app...");
    const appList = await AstroBox.thirdpartyapp.getThirdPartyAppList();
    const app = appList.find((item: any) => item.package_name === PACKAGE_NAME);
    if (!app) {
      updateStatus("BandTOTP was not found. Install the 10 Pro RPK first.");
      return;
    }

    updateStatus("Launching BandTOTP on the band...");
    await AstroBox.thirdpartyapp.launchQA(app, PACKAGE_NAME);
    await sleep(1000);

    const payload = JSON.stringify({ list: parsed.entries });
    updateStatus(`Sending ${parsed.entries.length} key(s)...`);
    await AstroBox.interconnect.sendQAICMessage(PACKAGE_NAME, payload);

    const skipped = parsed.skipped.length ? `, skipped ${parsed.skipped.length} line(s)` : "";
    updateStatus(`Sent ${parsed.entries.length} key(s)${skipped}. Check the band list.`);
  } catch (error: any) {
    console.error(error);
    updateStatus(`Import failed: ${error?.message ?? error}`);
  } finally {
    busy = false;
    ui[0].disabled = false;
    ui[1].disabled = !pickedFile;
    render();
  }
}

async function pickTextFile(): Promise<PickedFile> {
  const filesystem = getNativeFilesystem();
  const raw = await filesystem.pickFile(
    JSON.stringify({
      decode_text: true,
      encoding: "utf-8",
    })
  );
  return JSON.parse(String(raw));
}

async function readPickedText(file: PickedFile): Promise<string> {
  if (typeof file.text === "string") return file.text;

  const filesystem = getNativeFilesystem();
  const len = file.text_len ?? file.size ?? 0;
  const text = await filesystem.readFile(
    file.path,
    JSON.stringify({
      offset: 0,
      len,
      decode_text: true,
    })
  );
  return String(text);
}

function getNativeFilesystem() {
  const filesystem = (globalThis as any).AstroBox?.filesystem;
  if (typeof filesystem?.pickFile !== "function") {
    throw new Error("AstroBox.filesystem.pickFile not available");
  }
  if (typeof filesystem?.readFile !== "function") {
    throw new Error("AstroBox.filesystem.readFile not available");
  }
  return filesystem as {
    pickFile: (options: string) => Promise<string> | string;
    readFile: (path: string, options: string) => Promise<string> | string;
  };
}

function updateStatus(value: string) {
  (ui[2].content as any).value = value;
  render();
}

function render() {
  AstroBox.ui.updatePluginSettingsUI(ui as any);
}

function getFileName(filePath: string): string {
  return (filePath || "").replace(/\\/g, "/").split("/").pop() || "";
}

function formatBytes(bytes = 0): string {
  if (!bytes) return "0 Bytes";
  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

function formatIssues(issues: ParseIssue[]): string {
  if (!issues.length) return "";
  const head = issues
    .slice(0, 3)
    .map((issue) => `line ${issue.line}: ${issue.reason}`)
    .join("; ");
  return issues.length > 3 ? `${head}; ${issues.length - 3} more invalid line(s).` : head;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
