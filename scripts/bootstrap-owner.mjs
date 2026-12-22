#!/usr/bin/env node
/**
 * Secure one-time owner bootstrap script for Personal Command Center.
 *
 * Usage (do NOT pass passwords on the shell command line in shared environments):
 *   NEXT_PUBLIC_SUPABASE_URL="https://xxx.supabase.co" \
 *   SUPABASE_SERVICE_ROLE_KEY="your-service-role-key" \
 *   OWNER_EMAIL="you@example.com" \
 *   OWNER_FULL_NAME="Your Name" \
 *   node scripts/bootstrap-owner.mjs
 *
 * The script prompts interactively for the owner password if OWNER_PASSWORD is
 * not provided in the environment. No credentials are stored in source code.
 */

import readline from "node:readline";
import { createClient } from "@supabase/supabase-js";

function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    const onData = (char) => {
      const str = String(char);
      if (str === "\n" || str === "\r" || str === "\u0004") {
        process.stdin.removeListener("data", onData);
      } else {
        process.stdout.write("\x1B[2K\x1B[200D" + question + "*".repeat(rl.line.length));
      }
    };
    process.stdin.on("data", onData);
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const ownerFullName = process.env.OWNER_FULL_NAME?.trim() || "Owner";

  if (!supabaseUrl || !serviceRoleKey || !ownerEmail) {
    console.error(
      "Missing required env vars: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OWNER_EMAIL",
    );
    process.exit(1);
  }

  let ownerPassword = process.env.OWNER_PASSWORD;
  if (!ownerPassword) {
    ownerPassword = await promptHidden("Enter a strong owner password (min 12 chars): ");
  }

  if (!ownerPassword || ownerPassword.length < 12) {
    console.error("Password must be at least 12 characters long.");
    process.exit(1);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: existing, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 20 });
  if (listError) {
    console.error("Failed to check existing users:", listError.message);
    process.exit(1);
  }

  if (existing.users.some((u) => u.email?.toLowerCase() === ownerEmail)) {
    console.log(`Owner account (${ownerEmail}) already exists. Skipping creation.`);
    process.exit(0);
  }

  if (existing.users.length > 0) {
    console.error(
      "An account already exists in Supabase Auth. Single-user bootstrap aborted to prevent extra accounts.",
    );
    process.exit(1);
  }

  const { data, error } = await admin.auth.admin.createUser({
    email: ownerEmail,
    password: ownerPassword,
    email_confirm: true,
    user_metadata: { full_name: ownerFullName },
  });

  if (error) {
    console.error("Failed to create owner account:", error.message);
    process.exit(1);
  }

  console.log("Owner account created successfully!");
  console.log(`  User ID: ${data.user.id}`);
  console.log(`  Email:   ${data.user.email}`);
  console.log("\nNext steps:");
  console.log("  1. Set PCC_OWNER_EMAIL=" + ownerEmail + " in your environment variables.");
  console.log("  2. Disable public signups in Supabase Auth -> Sign In / Providers -> Email.");
  console.log("  3. Remove SUPABASE_SERVICE_ROLE_KEY from your local shell/env.");
}

main().catch((err) => {
  console.error("Bootstrap error:", err);
  process.exit(1);
});
