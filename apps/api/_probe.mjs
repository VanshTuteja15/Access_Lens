import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
// No credential at all — only a public project id.
const app = initializeApp({ projectId: "demo-project-1234" });
try {
  await getAuth(app).verifyIdToken("not.a.real.token");
} catch (e) {
  console.log("ERROR MESSAGE:", e.message.slice(0, 200));
  console.log("CODE:", e.code);
}
