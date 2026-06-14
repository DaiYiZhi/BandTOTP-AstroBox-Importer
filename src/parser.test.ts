import assert from "node:assert/strict";
import test from "node:test";

import { parseImportText, parseTotpUri } from "./parser";

const SECRET = "JBSWY3DPEHPK3PXP";

test("parses a valid TOTP URI with issuer and account", () => {
  assert.deepEqual(
    parseTotpUri(`otpauth://totp/GitHub:alice%40example.com?secret=${SECRET}&issuer=GitHub`),
    {
      name: "GitHub",
      usr: "alice@example.com",
      key: SECRET,
      algorithm: "SHA1",
      digits: 6,
      period: 30,
    }
  );
});

test("ignores blank lines and comments", () => {
  const parsed = parseImportText(`
# exported from authenticator

otpauth://totp/GitHub:alice@example.com?secret=${SECRET}&issuer=GitHub
`);

  assert.equal(parsed.entries.length, 1);
  assert.deepEqual(parsed.skipped, []);
});

test("rejects invalid Base32 secrets", () => {
  assert.throws(
    () => parseTotpUri("otpauth://totp/GitHub:alice@example.com?secret=NOT-BASE32"),
    /secret is not valid Base32/
  );
});

test("rejects HOTP URIs", () => {
  assert.throws(
    () => parseTotpUri(`otpauth://hotp/GitHub:alice@example.com?secret=${SECRET}`),
    /only otpauth:\/\/totp\/\.\.\. is supported/
  );
});

test("rejects non-SHA1 entries for non-Steam accounts", () => {
  assert.throws(
    () => parseTotpUri(`otpauth://totp/GitHub:alice@example.com?secret=${SECRET}&algorithm=SHA256`),
    /only SHA1 is supported/
  );
});

test("rejects non-6-digit entries for non-Steam accounts", () => {
  assert.throws(
    () => parseTotpUri(`otpauth://totp/GitHub:alice@example.com?secret=${SECRET}&digits=8`),
    /only 6 digits are supported/
  );
});

test("rejects non-30-second entries for non-Steam accounts", () => {
  assert.throws(
    () => parseTotpUri(`otpauth://totp/GitHub:alice@example.com?secret=${SECRET}&period=60`),
    /only 30 seconds are supported/
  );
});

test("keeps Steam compatibility while sending the band app payload shape", () => {
  assert.deepEqual(
    parseTotpUri(`otpauth://totp/my-steam-user?secret=${SECRET}&name=Steam&algorithm=SHA256&digits=5&period=60`),
    {
      name: "Steam",
      usr: "my-steam-user",
      key: SECRET,
      algorithm: "SHA1",
      digits: 6,
      period: 30,
    }
  );
});

test("reports mixed valid and invalid lines without dropping valid entries", () => {
  const parsed = parseImportText(
    [
      `otpauth://totp/GitHub:alice@example.com?secret=${SECRET}&issuer=GitHub`,
      "not-a-uri",
      `otpauth://totp/GitLab:bob@example.com?secret=${SECRET}&issuer=GitLab`,
    ].join("\n")
  );

  assert.equal(parsed.entries.length, 2);
  assert.deepEqual(parsed.entries.map((entry) => entry.name), ["GitHub", "GitLab"]);
  assert.deepEqual(parsed.skipped, [{ line: 2, reason: "invalid URI" }]);
});
