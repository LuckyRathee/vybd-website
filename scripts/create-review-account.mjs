// Creates (or resets) a ready-to-use shopper account for payment-gateway reviewers.
// The email is confirmed straight away and the account has delivery details saved,
// so a reviewer can sign in and go through checkout without any email code.
//
//   node --env-file=.env.local scripts/create-review-account.mjs review@vybd.shop
//
// The password is typed in privately and never printed or saved.
import { createInterface } from "node:readline";
import { createClient } from "@supabase/supabase-js";

const email = (process.argv[2] ?? "").trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: node --env-file=.env.local scripts/create-review-account.mjs <email>");
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => rl.output.write(s.includes(question) ? s : "");
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const password = await askHidden("Password for the review account (8+ characters): ");
if (password.length < 8) {
  console.error("Use at least 8 characters.");
  process.exit(1);
}
if ((await askHidden("Type it again: ")) !== password) {
  console.error("The two passwords don't match.");
  process.exit(1);
}

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});

const name = "Payment Review";
const phone = "9000000001";
let { data: list } = await db.auth.admin.listUsers({ perPage: 1000 });
let user = list?.users.find((u) => u.email === email);

if (user) {
  const { error } = await db.auth.admin.updateUserById(user.id, { password, email_confirm: true });
  if (error) throw new Error(error.message);
  console.log("Account already existed: password updated.");
} else {
  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name, phone },
  });
  if (error) throw new Error(error.message);
  user = data.user;
  console.log("Account created.");
}

const { error: profileError } = await db.from("customer_profiles").upsert({
  user_id: user.id,
  name,
  phone,
  line1: "Test address, for review only",
  line2: "",
  city: "Mumbai",
  state: "Maharashtra",
  pincode: "400001",
});
if (profileError) throw new Error(profileError.message);

console.log(`Sign in at https://vybd.shop/sign-in with ${email} and the password you typed.`);
